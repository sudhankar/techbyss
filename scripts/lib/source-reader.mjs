import { MAX_SOURCE_ARTICLES_PER_GEMINI, MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY, MAX_APP_GUIDE_PUBLISHERS_TO_SCAN } from '../sources.mjs';
const USER_AGENT = 'TechBySSBot (+https://techbyss.pages.dev/editorial-policy/)';
const BOT_NAME = 'TechBySSBot';
const FETCH_TIMEOUT_MS = 8_000;
const MAX_INDEX_HTML = 1_500_000;
const MAX_ARTICLE_HTML = 1_800_000;
const MAX_CANDIDATES_PER_INDEX = 6;

export function decodeHtml(input = '') {
  return input
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16) || 32));
}

export function stripHtml(input = '') {
  return decodeHtml(input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[\t\r\n ]+/g, ' ').trim();
}

function getMeta(html, names) {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(`<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i'),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${escaped}["'][^>]*>`, 'i'),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return decodeHtml(match[1]).trim();
    }
  }
  return '';
}

function validDate(value) {
  if (!value) return null;
  const date = new Date(String(value).trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

function findJsonLdPublishedDate(html) {
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, raw] of blocks) {
    try {
      const parsed = JSON.parse(raw.trim());
      const queue = Array.isArray(parsed) ? [...parsed] : [parsed];
      const visited = new Set();
      while (queue.length) {
        const item = queue.shift();
        if (!item || typeof item !== 'object' || visited.has(item)) continue;
        visited.add(item);
        if (item.datePublished) {
          const date = validDate(item.datePublished);
          if (date) return date;
        }
        for (const [key, value] of Object.entries(item)) {
          if (key === '@context') continue;
          if (Array.isArray(value)) queue.push(...value.filter((entry) => entry && typeof entry === 'object'));
          else if (value && typeof value === 'object') queue.push(value);
        }
      }
    } catch { /* खराब JSON-LD को छोड़ें */ }
  }
  return null;
}

export function extractPublishedDate(html = '') {
  const jsonLdDate = findJsonLdPublishedDate(html);
  if (jsonLdDate) return jsonLdDate;

  const metaDate = getMeta(html, [
    'article:published_time', 'datepublished', 'date', 'pubdate',
    'parsely-pub-date', 'publishdate', 'dc.date', 'dcterms.date',
  ]);
  const parsedMetaDate = validDate(metaDate);
  if (parsedMetaDate) return parsedMetaDate;

  const contentBlock = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0]
    || html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]
    || html.slice(0, 24_000);

  const timeElement = contentBlock.match(/<time\b([^>]*)>([\s\S]*?)<\/time>/i);
  if (timeElement) {
    const datetime = timeElement[1].match(/datetime=["']([^"']+)["']/i)?.[1];
    const parsedTime = validDate(datetime) || validDate(stripHtml(timeElement[2]));
    if (parsedTime) return parsedTime;
  }

  // Some official editorial pages print a human-readable date without a datetime attribute.
  // Search only near the article body start to avoid unrelated dates in the footer/archive.
  const visibleText = stripHtml(contentBlock).slice(0, 6_000);
  const datePatterns = [
    /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/i,
    /\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}\b/i,
    /\b\d{4}-\d{2}-\d{2}\b/,
  ];
  for (const pattern of datePatterns) {
    const match = visibleText.match(pattern);
    const date = validDate(match?.[0]);
    if (date) return date;
  }
  return null;
}

function extractTitle(html, fallback = '') {
  return getMeta(html, ['og:title', 'twitter:title']) ||
    stripHtml(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '') ||
    stripHtml(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '') || fallback;
}

function extractArticleText(html) {
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const content = articleMatch?.[1] || mainMatch?.[1] || html;
  return stripHtml(content).slice(0, 18_000);
}

export function allowedByRobots(robotsText, pathname, userAgent = BOT_NAME) {
  const lines = String(robotsText || '').split(/\r?\n/).map((line) => line.split('#')[0].trim()).filter(Boolean);
  const groups = [];
  let currentGroup = null;

  for (const line of lines) {
    const split = line.indexOf(':');
    if (split < 0) continue;
    const key = line.slice(0, split).trim().toLowerCase();
    const value = line.slice(split + 1).trim();

    if (key === 'user-agent') {
      // Consecutive User-agent lines belong to the same group until a rule appears.
      if (!currentGroup || currentGroup.rules.length) {
        currentGroup = { agents: [], rules: [] };
        groups.push(currentGroup);
      }
      currentGroup.agents.push(value.toLowerCase());
    } else if (currentGroup && (key === 'allow' || key === 'disallow')) {
      // An empty Disallow means no restriction under the Robots Exclusion Protocol.
      if (value) currentGroup.rules.push({ allow: key === 'allow', path: value });
    }
  }

  const agentToken = String(userAgent).toLowerCase();
  const matchingAgents = groups.flatMap((group) => group.agents
    .filter((agent) => agent !== '*' && agentToken.includes(agent)));
  const mostSpecificAgentLength = matchingAgents.reduce((longest, agent) => Math.max(longest, agent.length), 0);
  const selectedGroups = mostSpecificAgentLength
    ? groups.filter((group) => group.agents.some((agent) => agent !== '*' && agentToken.includes(agent) && agent.length === mostSpecificAgentLength))
    : groups.filter((group) => group.agents.includes('*'));
  const rules = selectedGroups.flatMap((group) => group.rules);
  const matchingRules = rules.filter((rule) => {
    const endAnchored = rule.path.endsWith('$');
    const rawPattern = endAnchored ? rule.path.slice(0, -1) : rule.path;
    const escaped = rawPattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    try { return new RegExp(`^${escaped}${endAnchored ? '$' : ''}`).test(pathname); }
    catch { return pathname.startsWith(rawPattern.replace(/\*.*$/, '')); }
  });

  // Longest matching path wins; Allow wins when specificity is equal.
  const matched = matchingRules.sort((a, b) => {
    const aLength = a.path.replace(/[\*$]/g, '').length;
    const bLength = b.path.replace(/[\*$]/g, '').length;
    return bLength - aLength || Number(b.allow) - Number(a.allow);
  })[0];
  return !matched || matched.allow;
}

const CATEGORY_RELEVANCE = {
  'mobile-apps': {
    // Match the user-facing app/product in the headline. Generic mentions of Android
    // buried in an article body must not turn developer news into consumer app content.
    include: /\b(?:whatsapp|telegram|signal|messenger|instagram|facebook|threads|snapchat|gmail|google messages|google photos|google maps|chrome|firefox|outlook|google drive|files by google|app update|app feature|messaging app|mobile app|video call|chat app)\b/i,
    publisherAllow: /^(?:telegram blog|signal blog)$/i,
    excludeTitle: /\b(?:developer|developers|developer tools|sdk|api|app store connect|play console|for developers|group purchases api|developer conference|enterprise developer|developer account)\b/i,
  },
  'mobile-tips': {
    include: /\b(?:android|iphone|ios|smartphone|mobile|phone|battery|storage|permission|privacy|settings?|notification|browser|chrome|firefox|backup|screen time|accessibility|wi-?fi|bluetooth|camera|keyboard|data usage|app cache)\b/i,
    excludeTitle: /\b(?:board of directors|appointed to the board|joins? the board|funding round|quarterly earnings|investor relations)\b/i,
  },
  'pc-tips': {
    include: /\b(?:windows|pc|computer|laptop|thunderbird|firefox|browser|file explorer|microsoft 365|outlook|settings?|troubleshoot(?:ing)?|how to|keyboard shortcut|taskbar|start menu|accessibility|backup|driver|printer|disk|storage|wifi|wi-?fi|productivity)\b/i,
    excludeTitle: /\b(?:board|director|appointed|appointment|leadership|chief executive|ceo|executive|funding|quarterly earnings|investor relations)\b/i,
  },
  'technology': {
    include: /\b(?:technology|cloud|internet|network|networking|data center|datacenter|semiconductor|chip|processor|gpu|computing|infrastructure|robotics|telecom|5g|quantum|open source|software platform|google|microsoft|amazon|nvidia|apple|cloudflare|github)\b/i,
  },
  'cyber-security': {
    include: /\b(?:security|cyber|phishing|scam|malware|ransomware|vulnerability|zero.day|exploit|patch|breach|password|account protection|privacy|threat intelligence|attack|fraud|authentication|two.factor|2fa)\b/i,
  },
  gadgets: {
    include: /\b(?:laptop|notebook|smartphone|phone|tablet|monitor|headphone|earbuds?|smartwatch|watch|gpu|cpu|processor|chipset|ssd|memory|camera|speaker|display|battery|device|console|router|graphics card|gaming|lenovo|thinkpad|legion|galaxy|pixel|iphone|ipad|snapdragon|mediatek)\b/i,
    excludeTitle: /\b(?:how to|tutorial|step by step|settings guide|troubleshooting)\b/i,
  },
  'internet-digital-services': {
    include: /\b(?:internet|website|web service|online service|cloud|hosting|domain|dns|cdn|github|cloudflare|google|microsoft|aws|digital service|platform|account|subscription|streaming|broadband|email service|storage service)\b/i,
  },
  'ai-technology': {
    include: /\b(?:artificial intelligence|\bai\b|machine learning|llm|large language model|generative|genai|gemini|chatgpt|openai|anthropic|deepmind|hugging face|neural network|model training|ai model|ai assistant)\b/i,
  },
};

/** Rejects obvious cross-category and corporate-announcement candidates before spending a Gemini call. */
export function isSourceRelevantToCategory(categorySlug, { publisher = '', title = '', text = '' } = {}) {
  const rules = CATEGORY_RELEVANCE[categorySlug];
  if (!rules) return true;
  if (rules.excludeTitle?.test(title)) return false;
  if (categorySlug === 'mobile-apps') {
    if (rules.publisherAllow?.test(publisher)) return true;
    if (!rules.include.test(title)) return false;
    return rules.include.test(`${title}\n${String(text).slice(0, 3_000)}`);
  }
  if (rules.publisherAllow?.test(publisher)) return true;
  const searchable = `${title}\n${String(text).slice(0, 3_000)}`;
  return rules.include.test(searchable);
}

async function fetchText(url, maxBytes, { allowXml = false } = {}) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/atom+xml,application/rss+xml,application/xml,text/xml,text/html,application/xhtml+xml;q=0.9' },
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    const retryAfter = response.headers.get('retry-after');
    throw new Error(`HTTP ${response.status}${retryAfter ? ` (Retry-After: ${retryAfter})` : ''} for ${url}`);
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const isHtml = contentType.includes('text/html') || contentType.includes('application/xhtml+xml');
  const isXml = /(?:application\/(?:rss|atom)\+xml|application\/xml|text\/xml)/i.test(contentType);
  if (!isHtml && !(allowXml && isXml)) {
    throw new Error(`${allowXml ? 'HTML/RSS/Atom स्रोत' : 'HTML पेज'} नहीं मिला: ${url} (${contentType || 'unknown content-type'})`);
  }
  const length = Number(response.headers.get('content-length') || 0);
  if (length > maxBytes) throw new Error(`स्रोत पेज बहुत बड़ा है: ${url}`);
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new Error(`स्रोत पेज सीमा से बड़ा है: ${url}`);
  return { html: text, finalUrl: response.url || url };
}

const robotsCache = new Map();
async function robotsPermission(url) {
  const parsed = new URL(url);
  const robotsUrl = `${parsed.origin}/robots.txt`;
  if (!robotsCache.has(robotsUrl)) {
    try {
      const response = await fetch(robotsUrl, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain' },
        signal: AbortSignal.timeout(8_000),
      });
      if (response.status === 404 || response.status === 410) robotsCache.set(robotsUrl, '');
      else if (!response.ok) robotsCache.set(robotsUrl, '__UNAVAILABLE__');
      else robotsCache.set(robotsUrl, await response.text());
    } catch { robotsCache.set(robotsUrl, '__UNAVAILABLE__'); }
  }
  const text = robotsCache.get(robotsUrl);
  if (text === '__UNAVAILABLE__') return 'unavailable';
  return allowedByRobots(text, parsed.pathname, BOT_NAME) ? 'allowed' : 'disallowed';
}

function collectLinks(html, baseUrl, allowedHosts) {
  const links = [];
  const seen = new Set();
  const base = new URL(baseUrl);
  const genericLabels = /^(?:home|about|contact|blog|news|latest|read more|learn more|view all|view all posts|search|menu|privacy|terms|help|support|sign in|subscribe|feed|rss)$/i;
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const rawHref = decodeHtml(match[1]).trim();
    const anchorText = stripHtml(match[2]);
    if (!rawHref || rawHref.startsWith('#') || /^(?:javascript:|mailto:|tel:)/i.test(rawHref)) continue;
    let url;
    try { url = new URL(rawHref, baseUrl); } catch { continue; }
    url.hash = '';
    if (url.protocol !== 'https:' || !allowedHosts.includes(url.hostname)) continue;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.*|hl|ref|source|fbclid|gclid|ocid|authuser)$/i.test(key)) url.searchParams.delete(key);
    }
    if (url.search) continue;
    if (url.pathname === '/' || url.pathname.replace(/\/$/, '') === base.pathname.replace(/\/$/, '')) continue;
    if (/\.(?:pdf|png|jpe?g|webp|gif|svg|zip|mp4|xml)$/i.test(url.pathname)) continue;
    if (/\/(?:tag|category|author|search|page|feed|privacy|terms|contact|about|careers|jobs|events)(?:\/|$)/i.test(url.pathname)) continue;
    const normalized = url.href.replace(/\/$/, '');
    if (seen.has(normalized)) continue;
    if (genericLabels.test(anchorText.trim())) continue;
    const pathParts = url.pathname.split('/').filter(Boolean);
    const finalSegment = pathParts.at(-1) || '';
    const slugWords = finalSegment.split(/[-_]/).filter((word) => word.length > 1).length;
    const labelLength = anchorText.trim().length;
    if (labelLength < 16 && pathParts.length < 2 && slugWords < 4) continue;
    if (labelLength < 10 && slugWords < 4) continue;

    let score = 0;
    if (labelLength >= 30) score += 5;
    else if (labelLength >= 16) score += 3;
    if (pathParts.length >= 3) score += 4;
    else if (pathParts.length === 2) score += 2;
    if (/\b20\d{2}\b/.test(url.pathname)) score += 2;
    if (slugWords >= 4) score += 2;
    links.push({ url: normalized, anchorText, score });
    seen.add(normalized);
  }
  return links.sort((a, b) => b.score - a.score).slice(0, 60).map(({ url, anchorText }) => ({ url, anchorText }));
}

function readXmlTag(block, tagName) {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`<(?:[\\w.-]+:)?${escaped}\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${escaped}\\s*>`, 'i'));
  if (!match?.[1]) return '';
  const raw = match[1].trim().replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1');
  return decodeHtml(raw).trim();
}

function readFeedLink(block) {
  const linkTags = [...block.matchAll(/<link\b([^>]*?)(?:\/>|>([\s\S]*?)<\/link\s*>)/gi)];
  for (const match of linkTags) {
    const attributes = match[1] || '';
    const href = attributes.match(/\bhref=["']([^"']+)["']/i)?.[1];
    const rel = attributes.match(/\brel=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const text = (match[2] || '').trim();
    if (href && (!rel || rel === 'alternate')) return decodeHtml(href).trim();
    if (text && /^https:\/\//i.test(decodeHtml(text))) return decodeHtml(text).trim();
  }
  return '';
}

/** Parse RSS 2.0 and Atom entries into safe, allow-listed article candidates. */
export function parseFeedItems(xml = '', baseUrl, allowedHosts = []) {
  const blocks = [
    ...[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item\s*>/gi)].map((match) => match[1]),
    ...[...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry\s*>/gi)].map((match) => match[1]),
  ];
  const candidates = [];
  const seen = new Set();

  for (const block of blocks) {
    const rawUrl = readFeedLink(block);
    if (!rawUrl) continue;
    let url;
    try { url = new URL(rawUrl, baseUrl); } catch { continue; }
    if (url.protocol !== 'https:' || !allowedHosts.includes(url.hostname)) continue;
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.*|hl|ref|source|fbclid|gclid|ocid|authuser)$/i.test(key)) url.searchParams.delete(key);
    }
    const normalized = url.href.replace(/\/$/, '');
    if (seen.has(normalized)) continue;

    const title = stripHtml(readXmlTag(block, 'title'));
    const publishedAt = readXmlTag(block, 'pubDate') || readXmlTag(block, 'published') ||
      readXmlTag(block, 'updated') || readXmlTag(block, 'date');
    if (!title || title.length < 12 || title.length > 220) continue;
    candidates.push({ url: normalized, anchorText: title, publishedAt });
    seen.add(normalized);
    if (candidates.length >= MAX_CANDIDATES_PER_INDEX) break;
  }
  return candidates;
}

export function rotateSourceList(sources = [], startIndex = 0) {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const start = Number.isInteger(startIndex) ? ((startIndex % sources.length) + sources.length) % sources.length : 0;
  return [...sources.slice(start), ...sources.slice(0, start)];
}

export async function discoverSourcesForCategory(categoryConfig, publishedSourceUrls = [], now = new Date(), sourceStartIndex = 0) {
  const published = new Set(publishedSourceUrls);
  const found = [];
  const rotatedSources = rotateSourceList(categoryConfig.sources, sourceStartIndex)
    .slice(0, MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY);
  // 60 days gives official publishers a little more room when their cadence is low,
  // while still keeping generated articles reasonably current.
  const cutoff = now.getTime() - 60 * 24 * 60 * 60 * 1000;

  for (const source of rotatedSources) {
    try {
      const indexPermission = await robotsPermission(source.indexUrl);
      if (indexPermission !== 'allowed') {
        const reason = indexPermission === 'disallowed' ? 'robots.txt में TechBySSBot के लिए Disallow नियम है' : 'robots.txt उपलब्ध नहीं हुआ; सुरक्षा के लिए स्रोत छोड़ा गया';
        console.log(`[robots-skip] ${source.publisher}: ${reason}।`);
        continue;
      }
      const { html: indexHtml, finalUrl } = await fetchText(source.indexUrl, MAX_INDEX_HTML, { allowXml: source.type === 'feed' });
      const base = new URL(finalUrl);
      if (!source.allowHosts.includes(base.hostname)) continue;
      const feedCandidates = source.type === 'feed' ? parseFeedItems(indexHtml, base.href, source.allowHosts) : [];
      const candidateLinks = feedCandidates.length
        ? feedCandidates
        : collectLinks(indexHtml, base.href, source.allowHosts).slice(0, MAX_CANDIDATES_PER_INDEX);
      console.log(`[index] ${source.publisher}: ${candidateLinks.length} संभावित लेख लिंक मिले${source.type === 'feed' ? ' (RSS/Atom)' : ''}।`);

      // एक publisher से एक ही article लें; बाकी जगहों को भी उसी run में अवसर मिले।
      for (const candidate of candidateLinks) {
        if (published.has(candidate.url) || (await robotsPermission(candidate.url)) !== 'allowed') continue;
        try {
          const { html, finalUrl: articleUrl } = await fetchText(candidate.url, MAX_ARTICLE_HTML);
          const articleHost = new URL(articleUrl).hostname;
          if (!source.allowHosts.includes(articleHost) || (await robotsPermission(articleUrl)) !== 'allowed') continue;
          // Prefer the article page's own publication date; use its feed entry date only
          // when the article page omits structured or visible date metadata.
          const date = extractPublishedDate(html) || validDate(candidate.publishedAt);
          if (!date || date.getTime() > now.getTime() + 24 * 60 * 60 * 1000 || date.getTime() < cutoff) continue;
          const text = extractArticleText(html);
          if (text.length < 700) continue;
          const title = extractTitle(html, candidate.anchorText);
          if (!title || title.length < 12 || title.length > 220) continue;
          if (!isSourceRelevantToCategory(categoryConfig.slug, { publisher: source.publisher, title, text })) {
            console.log(`[topic-skip] ${categoryConfig.slug}: ${source.publisher} का लेख इस श्रेणी से मेल नहीं खाता — ${title.slice(0, 120)}।`);
            continue;
          }
          const canonical = new URL(articleUrl);
          canonical.hash = '';
          const item = {
            publisher: source.publisher,
            title: title.slice(0, 220),
            url: canonical.href.replace(/\/$/, ''),
            publishedAt: date.toISOString(),
            text,
          };
          if (!published.has(item.url) && !found.some((entry) => entry.url === item.url)) {
            found.push(item);
            break;
          }
        } catch (error) {
          console.warn(`[source-skip] ${candidate.url}: ${error.message}`);
        }
      }
    } catch (error) {
      console.warn(`[index-skip] ${source.indexUrl}: ${error.message}`);
    }
    if (found.length >= MAX_SOURCE_ARTICLES_PER_GEMINI) break;
  }
  return found;
}

/**
 * Discover one evergreen app guide from an official app/help publisher.
 * Unlike news articles, these pages need not have a publication date. Robots rules,
 * allowed-host checks, published-URL dedupe, and minimum source text still apply.
 */
export async function discoverAppGuideSources(categoryConfig, publishedSourceUrls = [], now = new Date(), sourceStartIndex = 0) {
  const guides = Array.isArray(categoryConfig?.appGuides) ? categoryConfig.appGuides : [];
  if (categoryConfig?.slug !== 'mobile-apps' || !guides.length) return [];
  const published = new Set(publishedSourceUrls);
  const rotatedGuides = rotateSourceList(guides, sourceStartIndex).slice(0, MAX_APP_GUIDE_PUBLISHERS_TO_SCAN);

  for (const guide of rotatedGuides) {
    try {
      const indexPermission = await robotsPermission(guide.indexUrl);
      if (indexPermission !== 'allowed') {
        const reason = indexPermission === 'disallowed'
          ? 'robots.txt में TechBySSBot के लिए Disallow नियम है'
          : 'robots.txt उपलब्ध नहीं हुआ; सुरक्षा के लिए स्रोत छोड़ा गया';
        console.log(`[app-guide-robots-skip] ${guide.publisher}: ${reason}।`);
        continue;
      }
      const { html: indexHtml, finalUrl } = await fetchText(guide.indexUrl, MAX_INDEX_HTML);
      const base = new URL(finalUrl);
      if (!guide.allowHosts.includes(base.hostname)) continue;
      let candidates = collectLinks(indexHtml, base.href, guide.allowHosts).slice(0, MAX_CANDIDATES_PER_INDEX);
      // Some help centers render as a single long FAQ document instead of a link index.
      if (!candidates.length) candidates = [{ url: base.href.replace(/\/$/, ''), anchorText: `${guide.appName} आधिकारिक मदद और उपयोग गाइड` }];

      for (const candidate of candidates) {
        if (published.has(candidate.url)) continue;
        if ((await robotsPermission(candidate.url)) !== 'allowed') continue;
        try {
          const { html, finalUrl: articleUrl } = candidate.url === base.href.replace(/\/$/, '')
            ? { html: indexHtml, finalUrl }
            : await fetchText(candidate.url, MAX_ARTICLE_HTML);
          const articleHost = new URL(articleUrl).hostname;
          if (!guide.allowHosts.includes(articleHost) || (await robotsPermission(articleUrl)) !== 'allowed') continue;
          const text = extractArticleText(html);
          if (text.length < 700) continue;
          const title = extractTitle(html, candidate.anchorText);
          if (!title || title.length < 10 || title.length > 220) continue;
          const canonical = new URL(articleUrl);
          canonical.hash = '';
          const url = canonical.href.replace(/\/$/, '');
          if (published.has(url)) continue;
          console.log(`[app-guide-source] ${guide.appName}: आधिकारिक help सामग्री मिली — ${title.slice(0, 110)}।`);
          return [{
            publisher: guide.publisher,
            title: title.slice(0, 220),
            url,
            publishedAt: null,
            text,
            contentMode: 'app-guide',
            appName: guide.appName,
            packageName: guide.packageName,
            appStoreUrl: `https://play.google.com/store/apps/details?id=${encodeURIComponent(guide.packageName)}`,
          }];
        } catch (error) {
          console.warn(`[app-guide-source-skip] ${candidate.url}: ${error.message}`);
        }
      }
    } catch (error) {
      console.warn(`[app-guide-index-skip] ${guide.indexUrl}: ${error.message}`);
    }
  }
  return [];
}

