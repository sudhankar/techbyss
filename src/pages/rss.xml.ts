import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config/site';

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');

export const GET: APIRoute = async () => {
  const articles = (await getCollection('articles')).sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime()).slice(0, 30);
  const items = articles.map(({ data }) => `
    <item>
      <title>${xml(data.title)}</title>
      <link>${SITE.url}/${data.category}/${data.slug}/</link>
      <guid isPermaLink="true">${SITE.url}/${data.category}/${data.slug}/</guid>
      <description>${xml(data.description)}</description>
      <pubDate>${data.pubDate.toUTCString()}</pubDate>
    </item>`).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel><title>${xml(SITE.name)}</title><link>${SITE.url}</link><description>${xml(SITE.description)}</description><language>hi-IN</language>${items}</channel></rss>`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
