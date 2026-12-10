import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config/site';
import { CATEGORIES } from '../config/categories';

const staticPaths = [
  '', 'about/', 'contact/', 'disclaimer/', 'privacy-policy/', 'dmca/', 'terms/',
  'editorial-policy/', 'fact-checking-policy/', 'advertise/', 'search/', 'sitemap/',
];
const esc = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export const GET: APIRoute = async () => {
  const articles = await getCollection('articles');
  const urls = [
    ...staticPaths.map((path) => ({ loc: `${SITE.url}/${path}`, lastmod: new Date().toISOString() })),
    ...CATEGORIES.map((cat) => ({ loc: `${SITE.url}/${cat.slug}/`, lastmod: new Date().toISOString() })),
    ...articles.map((article) => ({ loc: `${SITE.url}/${article.data.category}/${article.data.slug}/`, lastmod: (article.data.updatedDate || article.data.pubDate).toISOString() })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${esc(url.loc)}</loc><lastmod>${url.lastmod}</lastmod></url>`).join('')}</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
