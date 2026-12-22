import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const article = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    description: z.string(),
    contentType: z.enum(['news', 'app-guide']).optional(),
    appName: z.string().optional(),
    appStoreUrl: z.string().url().optional(),
    category: z.enum([
      'mobile-apps', 'mobile-tips', 'pc-tips', 'technology',
      'cyber-security', 'gadgets', 'internet-digital-services', 'ai-technology',
    ]),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().default('TechBySS Editorial Desk'),
    readingTime: z.number().default(5),
    tags: z.array(z.string()).default([]),
    intro: z.string(),
    keyPoints: z.array(z.string()).default([]),
    steps: z.array(z.object({ title: z.string(), description: z.string() })).optional(),
    sections: z.array(z.object({
      heading: z.string(),
      paragraphs: z.array(z.string()).default([]),
      bullets: z.array(z.string()).optional(),
      note: z.string().optional(),
    })),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
    conclusion: z.string(),
    sources: z.array(z.object({ title: z.string(), publisher: z.string(), url: z.string().url(), publishedAt: z.string().optional() })).default([]),
    visual: z.string().default('network'),
    editorialNote: z.string().optional(),
  }),
});

export const collections = { articles: article };
