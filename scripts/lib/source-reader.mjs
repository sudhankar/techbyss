const USER_AGENT = 'TechByssBot (+https://techbyss.pages.dev/editorial-policy/)';
const FETCH_TIMEOUT_MS = 12_000;
const MAX_INDEX_HTML = 1_500_000;
const MAX_ARTICLE_HTML = 1_800_000;
const MAX_CANDIDATES_PER_INDEX = 5;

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
    const patterns = [
      new RegExp(`<meta[^>]+(?:name|property)=["']${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i'),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`, 'i'),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return decodeHtml(match[1]).trim();
    }
  }
  return '';
}

export function extractPublishedDate(html = '') {
  const jsonLdBlocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, raw] of jsonLdBlocks) {
    try {
      const parsed = JSON.parse(raw.trim());
      const queue = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length) {
        const item = queue.shift();
        if (!item || typeof item !== 'object') continue;
        if (item.datePublished) {
          const date = new Date(item.datePublished);
          if (!Number.isNaN(date.getTime())) return date;
        }
        if (Array.isArray(item['@graph'])) queue.push(...item['@graph']);
        if (item.mainEntity && typeof item.mainEntity === 'object') queue.push(item.mainEntity);
      }
    } catch { /* खराब JSON-LD को छोड़ें */ }
  }
  const metaDate = getMeta(html, ['article:published_time', 'datepublished', 'date', 'pubdate', 'parsely-pub-date']);
  if (metaDate) {
    const date = new Date(metaDate);
    if (!Number.isNaN(date.getTime())) return date;
  }
  const time = html.match(/<time[^>]+datetime=["']([^"']+)["']/i)?.[1];
  if (time) {
    const date = new Date(time);
    if (!Number.isNaN(date.getTime())) return date;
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

function allowedByRobots(robotsText, pathname, userAgent = '*') {
  const lines = robotsText.split(/\r?\n/).map((line) => line.split('#')[0].trim()).filter(Boolean);
  let active = false;
  const rules = [];
  for (const line of lines) {
    const split = line.indexOf(':');
    if (split < 0) continue;
    const key = line.slice(0, split).trim().toLowerCase();
    const value = line.slice(split + 1).trim();
    if (key === 'user-agent') {
      active = value === '*' || userAgent.toLowerCase().includes(value.toLowerCase());
    } else if (active && (key === 'allow' || key === 'disallow') && value) {
      rules.push({ allow: key === 'allow', path: value });
    }
  }
  const matched = rules
    .filter((rule) => pathname.startsWith(rule.path.replace(/\*.*$/, '')))
    .sort((a, b) => b.path.length - a.path.length)[0];
  return !matched || matched.allow;
}

async function fetchText(url, maxBytes) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml;q=0.9' },
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
    throw new Error(`HTML पेज नहीं मिला: ${url}`);
  }
  const length = Number(response.headers.get('content-length') || 0);
  if (length > maxBytes) throw new Error(`स्रोत पेज बहुत बड़ा है: ${url}`);
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) throw new Error(`स्रोत पेज सीमा से बड़ा है: ${url}`);
  return { html: text, finalUrl: response.url || url };
}

const robotsCache = new Map();
async function isAllowed(url) {
  const parsed = new URL(url);
  const robotsUrl = `${parsed.origin}/robots.txt`;
  if (!robotsCache.has(robotsUrl)) {
    try {
      const response = await fetch(robotsUrl, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/plain' },
        signal: AbortSignal.timeout(8_000),
      });
      if (response.status === 404 || response.status === 410) robotsCache.set(robotsUrl, '');
      else if (!response.ok) robotsCache.set(robotsUrl, '__BLOCK__');
      else robotsCache.set(robotsUrl, await response.text());
    } catch { robotsCache.set(robotsUrl, '__BLOCK__'); }
  }
  const text = robotsCache.get(robotsUrl);
  if (text === '__BLOCK__') return false;
  return allowedByRobots(text, parsed.pathname);
}

function collectLinks(html, baseUrl, allowedHosts) {
  const links = [];
  const seen = new Set();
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
    if (url.pathname === '/' || /\.(?:pdf|png|jpe?g|webp|gif|svg|zip|mp4|xml)$/i.test(url.pathname)) continue;
    if (/\/(?:tag|category|author|search|page|feed|privacy|terms|contact)(?:\/|$)/i.test(url.pathname)) continue;
    const normalized = url.href.replace(/\/$/, '');
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    links.push({ url: normalized, anchorText });
    if (links.length >= 60) break;
  }
  return links;
}

export async function discoverSourcesForCategory(categoryConfig, publishedSourceUrls = [], now = new Date()) {
  const published = new Set(publishedSourceUrls);
  const found = [];
  const cutoff = now.getTime() - 45 * 24 * 60 * 60 * 1000;

  for (const source of categoryConfig.sources) {
    try {
      if (!(await isAllowed(source.indexUrl))) continue;
      const { html: indexHtml, finalUrl } = await fetchText(source.indexUrl, MAX_INDEX_HTML);
      const base = new URL(finalUrl);
      if (!source.allowHosts.includes(base.hostname)) continue;
      const candidateLinks = collectLinks(indexHtml, base.href, source.allowHosts).slice(0, MAX_CANDIDATES_PER_INDEX);
      for (const candidate of candidateLinks) {
        if (published.has(candidate.url) || !(await isAllowed(candidate.url))) continue;
        try {
          const { html, finalUrl: articleUrl } = await fetchText(candidate.url, MAX_ARTICLE_HTML);
          const articleHost = new URL(articleUrl).hostname;
          if (!source.allowHosts.includes(articleHost) || !(await isAllowed(articleUrl))) continue;
          const date = extractPublishedDate(html);
          if (!date || date.getTime() > now.getTime() + 24 * 60 * 60 * 1000 || date.getTime() < cutoff) continue;
          const text = extractArticleText(html);
          if (text.length < 700) continue;
          const title = extractTitle(html, candidate.anchorText);
          if (!title || title.length < 12 || title.length > 220) continue;
          const canonical = new URL(articleUrl);
          canonical.hash = '';
          const item = {
            publisher: source.publisher,
            title: title.slice(0, 220),
            url: canonical.href.replace(/\/$/, ''),
            publishedAt: date.toISOString(),
            text,
          };
          if (!published.has(item.url) && !found.some((x) => x.url === item.url)) found.push(item);
        } catch (error) {
          console.warn(`[source-skip] ${candidate.url}: ${error.message}`);
        }
        if (found.length >= 3) break;
      }
    } catch (error) {
      console.warn(`[index-skip] ${source.indexUrl}: ${error.message}`);
    }
    if (found.length >= 3) break;
  }
  return found;
}
