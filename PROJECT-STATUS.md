# प्रोजेक्ट स्थिति और जाँच

## शामिल चीजें

- Astro 7 static site, dark glass-style responsive design.
- होमपेज, आठ श्रेणियाँ, लेख पेज, श्रेणी pagination, live search.
- लेखों में शीर्षक/विषय के अनुसार अलग CSS-only visuals; article JPG/PNG/WebP assets नहीं.
- साझा layout/header/footer, mobile navigation, SEO metadata, Article/Organization/WebSite structured data.
- sitemap.xml, TechBySS का अपना rss.xml, robots.txt.
- about/contact/privacy/disclaimer/DMCA/terms/editorial/fact-check/advertising/sitemap/404 pages.
- Ads centralized config में हैं और डिफॉल्ट बंद हैं.
- GitHub Actions: रोज़ 9 AM IST के आसपास अधिकतम 2 लेख; दो अलग-अलग श्रेणियाँ. यदि शून्य लेख बनें तो उसी दिन manual retry संभव.
- स्रोत खोज: allowlisted public HTML pages, RSS/iframe नहीं, robots.txt और date checks.
- Gemini Free Tier text generation, आधिकारिक brand-name spelling normalization, optional step-by-step flowcharts, source references, duplicate checks, minimum-structure checks और long verbatim phrase overlap check.

## इस पैकेज में किए गए परीक्षण

- Node.js JavaScript syntax checks: passed.
- Node built-in tests: 12/12 passed.
- GitHub Actions YAML parsing: passed.
- Article JSON and package JSON parsing: passed.
- External iframe / RSS-ingestion code audit: no matching code found.
- Raster article-image audit (PNG/JPG/JPEG/WebP/GIF): कोई फाइल नहीं मिली.
- Final package audit: iframe tags 0, external RSS-import patterns 0, actual `.env` secret files 0; पाँच JSON files valid.

## अभी इस रनटाइम में नहीं हो पाया

Astro की वास्तविक production build (`npm run build`) यहाँ नहीं चला सका, क्योंकि इस कंटेनर में npm registry से Astro पैकेज डाउनलोड नहीं हो पाया। इसलिए इस ZIP को अभी deploy-ready verified build कहना सही नहीं होगा। GitHub repository में अपलोड करने पर `Build Check` workflow dependencies install करके पहली build जाँचेगा; Cloudflare Pages deployment भी तभी सफल होगा जब build पास होगा।

इस समय Gemini API Key और Cloudflare/GitHub अकाउंट से लाइव API या deployment टेस्ट भी नहीं किया गया है। ये आपके एक बार के setup के बाद संभव होंगे।
