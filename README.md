# TechBySS — Automated Hindi Technology Magazine

TechBySS is a static Hindi technology magazine built with Astro. It is designed for GitHub + Cloudflare Pages and a free-tier-first Gemini content workflow.

## Included

- Premium dark/glass-inspired responsive layout.
- Eight category landing pages and reusable article layout.
- CSS-generated topic artwork: no downloaded article images.
- Article search, sitemap.xml, TechBySS's own rss.xml, and robots.txt.
- SEO metadata, canonical URLs, breadcrumbs, Article JSON-LD and Organization JSON-LD.
- Centralized site, category and advertisement configuration. Advertisements are off by default.
- Daily GitHub Actions workflow: publishes up to two prepared posts per India date, from different categories.
- A separate queue-refill job tries to create one new article per run when the approved stock falls below 60.
- Official HTML source-page discovery; no third-party RSS ingestion and no iframe embeds.
- Source links appear as references at the end of each generated article.

## Important limitations

1. Two posts per day is a maximum target, not a guarantee. The workflow publishes fewer when suitable recent sources are unavailable, source pages disallow crawling, the model rejects a draft, or the API free quota is exhausted.
2. The workflow does not use Google Search Grounding. The currently documented Gemini 3.5 Flash-Lite Free Tier supports text input/output, but Google Search Grounding is not included in the Free Tier for that model. The project therefore checks a small allowlist of public HTML pages, respects `robots.txt` conservatively, and skips inaccessible or undated pages.
3. Automated checks cannot guarantee factual accuracy. The prompt tells the model to stay within provided source text, and the pipeline validates dates, sources, structure, duplicates and minimum content length. It does not claim independent human fact-checking.
4. Gemini API free-tier models and quotas can change. Keep billing disabled. If the API rejects requests because the free quota is exhausted, queue refilling pauses; already approved articles can still publish. The project has no paid fallback.
5. Google states that free-tier prompts and responses may be used to improve its products. Do not submit private or confidential information.
6. No paid domain, paid hosting, paid API, paid image provider or database is required. The default public address is `https://techbyss.pages.dev`.

## Local development

Requirements: Node.js 22.23.4 or newer (Node.js 24 LTS भी चलेगा) and npm.

```bash
npm install
npm run dev
```

Build and test:

```bash
npm test
npm run build
npm run preview
```

## Configuration

- `src/config/site.ts` — site identity, navigation, description and footer links.
- `src/config/categories.ts` — the eight categories and CSS visual themes.
- `src/config/ads.ts` — centralized ad settings; disabled by default.
- `scripts/sources.mjs` — official HTML index pages used for discovery.
- `src/content/articles/` — published article data (JSON files).
- `src/data/publishing-state.json` — duplicate guard and category rotation state.

## Gemini model and API key

The scheduled queue-refill workflow currently requests `gemini-3.8-flash` and falls back to `gemini-3.5-flash-lite`; both are configured through environment variables and depend on Google AI Studio free-tier availability. Create a key in Google AI Studio and add it to GitHub Actions as a repository secret named `GEMINI_API_KEY`. Never place the key in a source file or a public variable.

Do not link a billing account, enable paid usage, or upgrade the project. There is no paid-model fallback.

## Cloudflare Pages

Connect the GitHub repository to Cloudflare Pages with:

- Framework preset: Astro (or `None` if Astro is not listed)
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/` (repository root)

Every commit to the connected production branch triggers a Pages build. The daily workflow commits only generated article JSON files and the publishing state file. The Cloudflare Pages Git integration deploys the new static site after that push. If `techbyss.pages.dev` already hosts a live site, do not delete it during setup; check whether its existing Pages project can be connected to Git before creating a replacement.

See [SETUP-HINDI.md](./SETUP-HINDI.md) for click-by-click setup instructions.

## Manual one-time test

After adding `GEMINI_API_KEY` to GitHub repository Secrets, open **Actions → TechBySS Daily Publisher → Run workflow**. This test can try to refill the queue and publish at most one prepared article in that run. Avoid repeated manual runs; scheduled runs share the daily two-post limit.

## License and source use

This project code is provided for your own TechBySS deployment. The content automation visits only the configured public HTML pages, uses an identifiable user agent, checks `robots.txt`, and avoids third-party RSS feeds. Site owners may change their page layout or crawling rules; inaccessible sources are skipped. Source links are published for attribution and further reading.

## Verification status

The bundled Node.js tests and JavaScript syntax checks pass. A production Astro build was not run in the packaging environment because npm registry access was unavailable, so the first GitHub Actions build is the required final verification step. See [PROJECT-STATUS.md](./PROJECT-STATUS.md).

## Pre-approved queue publishing (Gemini-independent)

The publisher step consumes only JSON articles stored in `src/content/queue/approved-articles.json` with `queueStatus: "approved"`. That publishing step itself does not call Gemini; queue refilling is a separate best-effort step. This keeps a Gemini outage or free-tier quota limit from stopping already-prepared content. Each run publishes at most one article, and the shared India-date limit remains two articles. The publisher rotates across the eight configured categories, validates required fields and section/FAQ structure, blocks duplicate slugs, and leaves an article unpublished if checks fail.

Queue entries should be original evergreen explainers or carefully verified guides. Do not add copied articles, direct translations, invented news, unsupported product specifications, or claims without evidence. Add sources only when they were actually consulted and support the claims. `queueStatus: "approved"` is an editorial decision, not a guarantee of legal clearance or factual perfection. The initial queue contains 72 original general-purpose evergreen guides (nine per category); at two posts per day this is about 36 days of stock. The refill job is part of the scheduled workflow and runs before the publisher. It checks stock and, only when fewer than 60 approved items remain, discovers permitted category sources, asks Gemini Free to draft one original Hindi article, validates its structure, source references and long verbatim overlap, then stores it as approved. It never bypasses `robots.txt`; if no suitable source or a valid draft is available, it does not invent a post. Each scheduled run makes at most two Gemini attempts and generates at most one item. The daily workflow runs three times, so stock can recover gradually. The first-run queue in this package contains 72 evergreen guides (nine per category), about 36 days at two posts per day. These are general-purpose informational guides, not claims of human legal review or guaranteed factual perfection.
