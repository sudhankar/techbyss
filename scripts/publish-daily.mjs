import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_SOURCES, MAX_POSTS_PER_DAY, MAX_POSTS_PER_RUN, MAX_AI_ATTEMPTS_PER_DAY, MAX_AI_ATTEMPTS_PER_RUN, MAX_AI_ATTEMPTS_PER_CATEGORY, SOURCE_ROTATION_STEP, APP_GUIDE_ROTATION_STEP } from './sources.mjs';
import { discoverSourcesForCategory, discoverAppGuideSources } from './lib/source-reader.mjs';
import { generateArticle, DEFAULT_GEMINI_FALLBACK_MODEL, DEFAULT_GEMINI_MODEL } from './lib/gemini.mjs';
import { indiaDate, makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle } from './lib/validation.mjs';
import { getDailyPublishingBudget, getNextCategoryCursor, getNextPacificMidnight, prioritizeCategoriesByPublicationAge } from './lib/publishing-rotation.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function loadLocalEnv() {
  try {
    const raw = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const split = trimmed.indexOf('=');
      if (split < 1) continue;
      const key = trimmed.slice(0, split).trim();
      let value = trimmed.slice(split + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      if (!process.env[key]) process.env[key] = value;
    }
  } catch { /* GitHub Actions Secret is used when no local .env exists. */ }
}
await loadLocalEnv();
const CONTENT_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
const apiKey = process.env.GEMINI_API_KEY;
const primaryGeminiModel = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
const fallbackGeminiModel = process.env.GEMINI_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL;
const MAX_SOURCE_SCAN_BUDGET_MS = 12 * 60 * 1000;
const now = new Date();
const today = indiaDate(now);

async function readState() {
  try { return JSON.parse(await fs.readFile(STATE_FILE, 'utf8')); }
  catch {
    return {
      publishedSourceUrls: [], publishedTitleKeys: [], lastPublishedAt: null,
      lastRunDate: null, categoryCursor: 0, sourceCursors: {}, dailyStats: null,
    };
  }
}

async function fileExists(file) {
  try { await fs.access(file); return true; } catch { return false; }
}

async function readArticleHistory() {
  const lastPublishedByCategory = {};
  const publishedToday = [];

  for (const category of CATEGORY_SOURCES) {
    const directory = path.join(CONTENT_DIR, category.slug);
    let files = [];
    try { files = await fs.readdir(directory); } catch { continue; }

    for (const name of files.filter((item) => item.endsWith('.json'))) {
      try {
        const article = JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
        const timestamp = Date.parse(article.pubDate || article.publishedAt || '');
        if (!Number.isFinite(timestamp)) continue;
        const date = new Date(timestamp);
        const currentLatest = Date.parse(lastPublishedByCategory[category.slug] || '') || 0;
        if (timestamp > currentLatest) lastPublishedByCategory[category.slug] = date.toISOString();
        if (indiaDate(date) === today) publishedToday.push({ category: article.category || category.slug, pubDate: date.toISOString() });
      } catch (error) {
        console.warn(`[history-skip] ${category.slug}/${name}: ${error.message}`);
      }
    }
  }
  return { lastPublishedByCategory, publishedToday };
}

function printDailyReport(results, categories, publishedCount, attempts) {
  console.log('\n========== TechBySS दैनिक प्रकाशन रिपोर्ट ==========');
  for (const category of categories) {
    const result = results[category.slug];
    if (!result) {
      console.log(`[daily-report] ${category.title}: इस तारीख को अभी जाँची नहीं गई।`);
      continue;
    }
    const extra = result.title ? ` | ${result.title}` : result.reason ? ` | ${result.reason}` : '';
    console.log(`[daily-report] ${category.title}: ${result.status} | स्रोत ${result.sourcesFound ?? 0}${extra}`);
  }
  console.log(`[daily-report] कुल प्रकाशित: ${publishedCount}/${MAX_POSTS_PER_DAY}; Gemini प्रयास: ${attempts}/${MAX_AI_ATTEMPTS_PER_DAY}`);
  console.log('=====================================================\n');
}

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function main() {
  const state = await readState();
  if (!apiKey || apiKey.length < 10) throw new Error('GEMINI_API_KEY नहीं मिली। README में दिए GitHub Secret सेटअप की जाँच करें।');

  const history = await readArticleHistory();
  const budget = getDailyPublishingBudget({
    today,
    dailyStats: state.dailyStats,
    publishedToday: history.publishedToday,
    maxPosts: MAX_POSTS_PER_DAY,
    maxAttempts: MAX_AI_ATTEMPTS_PER_DAY,
    now,
  });

  if (budget.remainingPosts === 0) {
    console.log(`[skip] ${today}: आज की ${MAX_POSTS_PER_DAY} पोस्ट की सीमा पूरी हो चुकी है।`);
    printDailyReport(budget.results, CATEGORY_SOURCES, budget.publishedCount, budget.aiAttempts);
    return;
  }
  if (budget.quotaBlocked) {
    console.log(`[skip] ${today}: Gemini API quota/access रोक अभी लागू है; अगली Pacific-midnight quota reset तक paid billing सक्रिय नहीं की जाएगी।`);
    printDailyReport(budget.results, CATEGORY_SOURCES, budget.publishedCount, budget.aiAttempts);
    return;
  }
  if (budget.remainingAttempts === 0) {
    console.log(`[skip] ${today}: आज के ${MAX_AI_ATTEMPTS_PER_DAY} Gemini प्रयास पूरे हो चुके हैं।`);
    printDailyReport(budget.results, CATEGORY_SOURCES, budget.publishedCount, budget.aiAttempts);
    return;
  }

  const maxPostsThisRun = Math.min(MAX_POSTS_PER_RUN, budget.remainingPosts);
  const maxAttemptsThisRun = Math.min(MAX_AI_ATTEMPTS_PER_RUN, budget.remainingAttempts);
  const startingCategoryCursor = Number.isInteger(state.categoryCursor) ? state.categoryCursor : 0;
  // पहले कभी पोस्ट न हुई और सबसे पुरानी category पहले आएगी; बराबरी पर saved cursor क्रम तय करेगा।
  const categories = prioritizeCategoriesByPublicationAge(
    CATEGORY_SOURCES,
    history.lastPublishedByCategory,
    startingCategoryCursor,
  );
  const sourceCursors = state.sourceCursors && typeof state.sourceCursors === 'object' && !Array.isArray(state.sourceCursors)
    ? { ...state.sourceCursors }
    : {};
  const sourceUrls = new Set(Array.isArray(state.publishedSourceUrls) ? state.publishedSourceUrls : []);
  const dailyAttemptedSourceUrls = new Set(budget.attemptedSourceUrls);
  const titleKeys = new Set(Array.isArray(state.publishedTitleKeys) ? state.publishedTitleKeys : []);
  const publishedCategories = new Set(budget.publishedCategories);
  const results = { ...budget.results };
  const created = [];
  let attemptsToday = budget.aiAttempts;
  let attemptsThisRun = 0;
  let lastCheckedCategory = null;
  let quotaBlocked = false;
  let quotaBlockReason = '';
  let quotaBlockResetAt = null;

  const persistProgress = async () => {
    state.publishedSourceUrls = [...sourceUrls].slice(-2000);
    state.sourceCursors = sourceCursors;
    state.publishedTitleKeys = [...titleKeys].slice(-2000);
    state.lastRunDate = today;
    if (created.length) state.lastPublishedAt = now.toISOString();
    state.categoryCursor = getNextCategoryCursor(CATEGORY_SOURCES, startingCategoryCursor, lastCheckedCategory);
    state.dailyStats = {
      date: today,
      publishedCount: budget.publishedCount + created.length,
      publishedCategories: [...publishedCategories],
      aiAttempts: attemptsToday,
      attemptedSourceUrls: [...dailyAttemptedSourceUrls].slice(-100),
      quotaBlocked,
      ...(quotaBlockReason ? { quotaBlockReason: quotaBlockReason.slice(0, 300) } : {}),
      ...(quotaBlockResetAt ? { quotaBlockResetAt } : {}),
      results,
      updatedAt: new Date().toISOString(),
    };
    await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  };

  const scanStartedAt = Date.now();
  console.log(`[start] ${today}: पहले से ${budget.publishedCount} पोस्ट; आज ${budget.remainingPosts} पोस्ट और ${budget.remainingAttempts} Gemini प्रयास शेष।`);
  console.log(`[run-budget] इस run में अधिकतम ${maxPostsThisRun} पोस्ट और ${maxAttemptsThisRun} Gemini प्रयास; कुल दैनिक सीमा ${MAX_POSTS_PER_DAY} पोस्ट/${MAX_AI_ATTEMPTS_PER_DAY} प्रयास।`);
  console.log(`[category-priority] क्रम: ${categories.map((item) => item.slug).join(' → ')}`);

  for (const category of categories) {
    if (created.length >= maxPostsThisRun || attemptsThisRun >= maxAttemptsThisRun || attemptsToday >= MAX_AI_ATTEMPTS_PER_DAY) break;
    if (Date.now() - scanStartedAt >= MAX_SOURCE_SCAN_BUDGET_MS) {
      console.log('[scan-limit] स्रोत जाँच का 12 मिनट का run-budget पूरा हुआ; अगली scheduled run saved cursor से आगे बढ़ेगी।');
      break;
    }

    lastCheckedCategory = category.slug;
    if (publishedCategories.has(category.slug)) {
      results[category.slug] = {
        ...(results[category.slug] || {}),
        status: 'आज इस कैटेगरी की पोस्ट पहले से प्रकाशित',
        sourcesFound: results[category.slug]?.sourcesFound || 0,
      };
      await persistProgress();
      continue;
    }

    console.log(`[category] ${category.title} (${category.slug}): नए आधिकारिक स्रोत खोज रहे हैं...`);
    const savedSourceCursor = Number.isInteger(sourceCursors[category.slug]) ? sourceCursors[category.slug] : 0;
    const sourceStartIndex = category.sources.length
      ? ((savedSourceCursor % category.sources.length) + category.sources.length) % category.sources.length
      : 0;
    const sourcesToSkip = new Set([...sourceUrls, ...dailyAttemptedSourceUrls]);
    let sources = await discoverSourcesForCategory(category, [...sourcesToSkip], now, sourceStartIndex);
    let contentMode = 'news';
    if (category.sources.length) {
      sourceCursors[category.slug] = (sourceStartIndex + SOURCE_ROTATION_STEP) % category.sources.length;
    }

    const guideCursorKey = `${category.slug}-app-guides`;
    const guideListLength = Array.isArray(category.appGuides) ? category.appGuides.length : 0;
    const guideStartIndex = Number.isInteger(sourceCursors[guideCursorKey]) ? sourceCursors[guideCursorKey] : 0;
    const tryAppGuideFallback = async () => {
      if (category.slug !== 'mobile-apps' || !guideListLength) return [];
      const guideSources = await discoverAppGuideSources(category, [...sourceUrls, ...dailyAttemptedSourceUrls], now, guideStartIndex);
      sourceCursors[guideCursorKey] = (guideStartIndex + APP_GUIDE_ROTATION_STEP) % guideListLength;
      return guideSources;
    };

    if (!sources.length && category.slug === 'mobile-apps') {
      const guideSources = await tryAppGuideFallback();
      if (guideSources.length) {
        sources = guideSources;
        contentMode = 'app-guide';
        console.log('[app-guide-fallback] मोबाइल ऐप्स: ताज़ा खबर न मिलने पर आधिकारिक help source से evergreen गाइड बनेगी।');
      }
    }

    if (!sources.length) {
      results[category.slug] = {
        status: 'कोई योग्य नया स्रोत नहीं मिला',
        sourcesFound: 0,
        checkedAt: now.toISOString(),
      };
      console.log(`[skip] ${category.slug}: robots.txt/तारीख/सामग्री/डुप्लीकेट जाँच में कोई उपयुक्त लेख नहीं मिला।`);
      await persistProgress();
      continue;
    }

    let generated = null;
    let generationFailed = false;
    let qualityErrors = [];
    let qualityRetryCount = 0;
    let categoryAttempts = 0;
    let categoryRejected = false;
    while (!generated && categoryAttempts < MAX_AI_ATTEMPTS_PER_CATEGORY && attemptsThisRun < maxAttemptsThisRun && attemptsToday < MAX_AI_ATTEMPTS_PER_DAY) {
      attemptsToday += 1;
      attemptsThisRun += 1;
      categoryAttempts += 1;
      results[category.slug] = {
        status: 'Gemini लेख तैयार कर रहा है',
        sourcesFound: sources.length,
        checkedAt: now.toISOString(),
        attempt: attemptsToday,
        runAttempt: attemptsThisRun,
      };

      // API request भेजने से पहले reservation persist करें; हर HTTP attempt daily budget में गिना जाएगा।
      await persistProgress();
      try {
        const modelForAttempt = categoryAttempts === 1 ? primaryGeminiModel : fallbackGeminiModel;
        console.log(`[gemini-model] ${category.slug}: ${modelForAttempt} (${contentMode})`);
        const draft = normalizeKnownBrandNames(await generateArticle({ apiKey, category, sources, now, qualityFeedback: qualityErrors, model: modelForAttempt }));
        // 200 response मिलने पर स्रोत इस दिन दोबारा किसी दूसरी category में reuse नहीं होंगे।
        for (const source of sources) dailyAttemptedSourceUrls.add(source.url);

        // Gemini's explicit publishable:false is an editorial rejection, not a structure
        // repair request. Skip this category immediately and preserve the remaining run budget.
        if (draft?.publishable === false) {
          const reason = String(draft.reason || 'उपलब्ध स्रोत इस श्रेणी के लिए उपयुक्त नहीं हैं।').slice(0, 500);
          if (category.slug === 'mobile-apps' && categoryAttempts < MAX_AI_ATTEMPTS_PER_CATEGORY && attemptsThisRun < maxAttemptsThisRun) {
            const guideSources = await tryAppGuideFallback();
            if (guideSources.length) {
              sources = guideSources;
              contentMode = 'app-guide';
              qualityErrors = [];
              results[category.slug] = { status: 'अगली आधिकारिक app-guide सामग्री का प्रयास', sourcesFound: sources.length, reason, checkedAt: now.toISOString() };
              console.log(`[app-guide-fallback] mobile-apps: पिछला स्रोत अनुपयुक्त; ${sources[0].appName} की आधिकारिक help सामग्री से गाइड का प्रयास होगा।`);
              await persistProgress();
              continue;
            }
          }
          categoryRejected = true;
          results[category.slug] = {
            status: 'स्रोत/विषय इस श्रेणी के लिए अनुपयुक्त',
            sourcesFound: sources.length,
            reason,
            checkedAt: now.toISOString(),
          };
          console.warn(`[category-reject] ${category.slug}: ${reason}; अगली श्रेणी जाँची जाएगी।`);
          await persistProgress();
          break;
        }

        generated = draft;
        const currentErrors = validateGeneratedArticle(generated, { category, sources, publishedTitleKeys: [...titleKeys], contentMode });
        if (currentErrors.length) {
          qualityErrors = currentErrors;
          generated = null;
          qualityRetryCount += 1;
          console.warn(`[quality-retry] ${category.slug}: ${currentErrors.join(' | ')}; गुणवत्ता सुधार के लिए नया प्रयास होगा।`);
          results[category.slug] = { status: 'गुणवत्ता सुधार का प्रयास', sourcesFound: sources.length, reason: currentErrors.join(' | ').slice(0, 500), checkedAt: now.toISOString(), qualityRetryCount };
          await persistProgress();
          continue;
        }
      } catch (error) {
        if (error.sourceConsumed) {
          for (const source of sources) dailyAttemptedSourceUrls.add(source.url);
        }

        if (error.quotaBlocked) {
          quotaBlocked = true;
          quotaBlockReason = error.message;
          quotaBlockResetAt = getNextPacificMidnight(new Date()).toISOString();
          results[category.slug] = {
            status: 'Gemini Free Tier quota/access रोक',
            sourcesFound: sources.length,
            reason: error.message.slice(0, 500),
            checkedAt: now.toISOString(),
          };
          console.warn(`[quota-stop] ${category.slug}: ${error.message}; अगला quota reset ${quotaBlockResetAt} (Pacific midnight) पर है।`);
          await persistProgress();
          generationFailed = true;
          break;
        }

        if (error.retryable && categoryAttempts < MAX_AI_ATTEMPTS_PER_CATEGORY && attemptsThisRun < maxAttemptsThisRun && attemptsToday < MAX_AI_ATTEMPTS_PER_DAY) {
          const delay = attemptsThisRun === 1 ? 15_000 : 45_000;
          results[category.slug] = {
            status: 'Gemini की अस्थायी समस्या; इसी स्रोत पर retry होगा',
            sourcesFound: sources.length,
            reason: error.message.slice(0, 400),
            checkedAt: now.toISOString(),
            attempt: attemptsToday,
            retryInSeconds: delay / 1000,
          };
          console.warn(`[retry] ${category.slug}: ${error.message}; ${delay / 1000}s बाद फिर प्रयास होगा।`);
          await persistProgress();
          await sleep(delay);
          continue;
        }

        results[category.slug] = {
          status: 'Gemini/प्रकाशन त्रुटि',
          sourcesFound: sources.length,
          reason: error.message.slice(0, 500),
          checkedAt: now.toISOString(),
          attempt: attemptsToday,
        };
        console.warn(`[generation-skip] ${category.slug}: ${error.message}`);
        await persistProgress();
        generationFailed = true;
        break;
      }
    }

    if (quotaBlocked) break;
    if (!generated) {
      // गुणवत्ता सुधार सहित सभी नियंत्रित प्रयास समाप्त हुए; अगली scheduled run फिर मौका पाएगी।
      if (qualityErrors.length) {
        results[category.slug] = { status: 'गुणवत्ता जाँच में अस्वीकृत', sourcesFound: sources.length, reason: qualityErrors.join(' | ').slice(0, 500), checkedAt: now.toISOString(), qualityRetryCount };
        console.warn(`[reject] ${category.slug}: ${qualityErrors.join(' | ')}`);
        await persistProgress();
      }
      if (generationFailed && attemptsThisRun >= maxAttemptsThisRun) break;
      if ((categoryRejected || categoryAttempts >= MAX_AI_ATTEMPTS_PER_CATEGORY) && attemptsThisRun < maxAttemptsThisRun) {
        console.log(`[category-fallback] ${category.slug}: ${categoryRejected ? 'स्रोत/विषय अनुपयुक्त' : `${categoryAttempts} प्रयास पूरे`}; बचे हुए run-budget के साथ अगली श्रेणी जाँची जाएगी।`);
      }
      continue;
    }

    const selectedSources = [...new Set(generated.sourceIndexes)].map((index) => sources[index - 1]).filter(Boolean);
    if (!selectedSources.length) {
      results[category.slug] = {
        status: 'स्रोत संदर्भ अमान्य',
        sourcesFound: sources.length,
        reason: 'Gemini ने कोई वैध स्रोत नहीं चुना।',
        checkedAt: now.toISOString(),
      };
      console.warn(`[reject] ${category.slug}: कोई वैध source नहीं चुना गया।`);
      await persistProgress();
      continue;
    }

    try {
      const slug = makeSlug(generated.slug);
      const directory = path.join(CONTENT_DIR, category.slug);
      await fs.mkdir(directory, { recursive: true });
      let finalSlug = slug;
      let suffix = 2;
      let destination = path.join(directory, `${finalSlug}.json`);
      while (await fileExists(destination)) {
        finalSlug = `${slug}-${suffix++}`;
        destination = path.join(directory, `${finalSlug}.json`);
      }

      const pubDate = now.toISOString();
      const paragraphs = [generated.intro, ...generated.sections.flatMap((section) => section.paragraphs || []), generated.conclusion];
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const record = {
        title: generated.title.trim(),
        slug: finalSlug,
        description: generated.description.trim(),
        category: category.slug,
        ...(contentMode === 'app-guide' && sources[0]?.appName ? {
          contentType: 'app-guide',
          appName: sources[0].appName,
          appStoreUrl: sources[0].appStoreUrl,
        } : {}),
        pubDate,
        author: 'TechBySS Editorial Desk',
        readingTime: Math.max(4, Math.ceil(wordCount / 180)),
        tags: generated.tags.slice(0, 8),
        intro: generated.intro.trim(),
        keyPoints: Array.isArray(generated.keyPoints) ? generated.keyPoints.slice(0, 8) : [],
        ...(Array.isArray(generated.steps) && generated.steps.length >= 2 ? { steps: generated.steps.slice(0, 8).map((step) => ({ title: String(step.title).trim(), description: String(step.description).trim() })) } : {}),
        sections: generated.sections.slice(0, 10).map((section) => ({
          heading: String(section.heading).trim(),
          paragraphs: section.paragraphs.slice(0, 4).map((paragraph) => String(paragraph).trim()),
          ...(Array.isArray(section.bullets) && section.bullets.length ? { bullets: section.bullets.slice(0, 8) } : {}),
          ...(section.note ? { note: String(section.note).trim() } : {}),
        })),
        faq: generated.faq.slice(0, 8),
        conclusion: generated.conclusion.trim(),
        sources: selectedSources.map((source) => ({
          title: source.title, publisher: source.publisher, url: source.url, publishedAt: source.publishedAt,
        })),
        visual: category.visual,
        editorialNote: 'यह लेख AI की सहायता से तैयार किया गया है। स्रोतों और स्वचालित गुणवत्ता जाँच के आधार पर प्रकाशित हुआ है; स्वतंत्र मानवीय तथ्य-जाँच का दावा नहीं किया जाता।',
      };

      await fs.writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
      created.push({ category: category.slug, title: record.title, file: path.relative(ROOT, destination) });
      publishedCategories.add(category.slug);
      titleKeys.add(normalizeTitle(record.title));
      for (const source of selectedSources) sourceUrls.add(source.url);
      results[category.slug] = {
        status: 'प्रकाशित',
        sourcesFound: sources.length,
        title: record.title,
        file: path.relative(ROOT, destination),
        checkedAt: now.toISOString(),
      };
      console.log(`[published-file] ${record.title} (${category.slug})`);
      await persistProgress();
    } catch (error) {
      results[category.slug] = {
        status: 'लेख फ़ाइल/प्रकाशन त्रुटि',
        sourcesFound: sources.length,
        reason: error.message.slice(0, 500),
        checkedAt: now.toISOString(),
      };
      console.warn(`[publish-error] ${category.slug}: ${error.message}`);
      await persistProgress();
    }
  }

  const finalPublishedCount = budget.publishedCount + created.length;
  await persistProgress();

  for (const item of created) console.log(`[today-published] ${item.title} [${item.category}] -> ${item.file}`);
  console.log(`आज इस run में प्रकाशित लेख: ${created.length}/${maxPostsThisRun}; पूरे दिन का कुल: ${finalPublishedCount}/${MAX_POSTS_PER_DAY}`);
  if (finalPublishedCount < MAX_POSTS_PER_DAY && !quotaBlocked) {
    console.log(`अगली scheduled run में ${MAX_POSTS_PER_DAY - finalPublishedCount} पोस्ट तक का अवसर बचा है।`);
  }
  printDailyReport(results, CATEGORY_SOURCES, finalPublishedCount, attemptsToday);
}

main().catch((error) => {
  console.error(`[fatal] ${error.message}`);
  process.exitCode = 1;
});
