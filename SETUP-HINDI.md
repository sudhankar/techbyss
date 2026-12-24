# TechBySS: शुरुआती व्यक्ति के लिए पूरा सेटअप (हिंदी)

इस गाइड में एक-एक करके बताया गया है कि Google Gemini, GitHub और Cloudflare को कहाँ जोड़ना है। शुरुआत में कुछ सेटिंग आपको स्वयं करनी होंगी। यह काम पूरा होने के बाद रोज़ पोस्ट लिखने या वेबसाइट अपडेट करने की जरूरत नहीं होनी चाहिए।

> **मुफ्त रखने का नियम:** किसी भी जगह Billing Account, Paid Plan, Pay-as-you-go या Upgrade चालू न करें। Gemini की Free Quota खत्म होने पर सिस्टम रुक जाएगा; वह भुगतान नहीं करेगा।

## पहले क्या-क्या चाहिए?

1. एक Google अकाउंट।
2. एक GitHub अकाउंट।
3. एक Cloudflare अकाउंट।
4. कंप्यूटर और इंटरनेट।
5. इस प्रोजेक्ट की ZIP फाइल को Extract करने की सुविधा।

कोई अलग Domain खरीदना जरूरी नहीं है। Cloudflare Pages का `techbyss.pages.dev` पता मुफ्त में उपयोग किया जा सकता है, बशर्ते वह आपके Cloudflare अकाउंट में उपलब्ध हो।

## चरण 1 — Gemini API Key बनाना

1. ब्राउज़र में यह लिंक खोलें: <https://aistudio.google.com/apikey>
2. अपने Google अकाउंट से Sign in करें।
3. **Create API key** दबाएँ। उपलब्ध Free Tier प्रोजेक्ट चुनें या नया Free Tier प्रोजेक्ट बनाएँ।
4. बनी हुई Key को Copy करें और अपने पास सुरक्षित रखें।
5. Google Cloud Console में Billing Account न जोड़ें। AI Studio में Paid Tier/Upgrade की जरूरत नहीं है।

**ध्यान दें:** Free Tier के मॉडल/सीमाएँ Google बदल सकता है। इस प्रोजेक्ट में स्वचालित queue refill में `gemini-3.8-flash` और fallback `gemini-3.5-flash-lite` configured हैं। Gemini के Free Tier में Google के अनुसार आपके prompts और responses का उपयोग उनके उत्पाद सुधारने में हो सकता है। किसी व्यक्ति का निजी डेटा या गोपनीय जानकारी इस API में न भेजें।

## चरण 2 — ZIP को कंप्यूटर में खोलना

1. TechBySS प्रोजेक्ट ZIP डाउनलोड करें।
2. Windows में ZIP पर Right-click करें।
3. **Extract All…** चुनें।
4. निकले हुए `techbyss-free-project` फोल्डर को ऐसी जगह रखें जहाँ आपको आसानी से मिल जाए, जैसे Desktop या Documents।

ZIP फाइल को GitHub पर जस-का-तस अपलोड नहीं करना है। उसके अंदर की सभी फाइलें और फोल्डर repository में जाने चाहिए।

## चरण 3 — GitHub पर repository बनाना

1. <https://github.com> खोलें और अपने अकाउंट में Login करें।
2. ऊपर `+` बटन दबाएँ और **New repository** चुनें।
3. Repository name में `techbyss` लिखें।
4. **Public** चुनना शुरुआती मुफ्त सेटअप के लिए सरल रहेगा। वेबसाइट का कोड और लेख वैसे भी सार्वजनिक होंगे। API Key फिर भी सुरक्षित Secret में रहेगी।
5. **Add a README file** को अभी unchecked छोड़ें, क्योंकि प्रोजेक्ट में README पहले से है।
6. **Create repository** दबाएँ।
7. अब GitHub Desktop इंस्टॉल करें: <https://desktop.github.com/>।
8. GitHub Desktop खोलें, अपने GitHub अकाउंट में Sign in करें।
9. `File → Clone Repository` चुनें। GitHub.com टैब में अपनी `techbyss` repository चुनें और **Clone** दबाएँ।
10. ZIP से Extract किए गए प्रोजेक्ट फोल्डर के अंदर की सभी फाइलें और फोल्डर कॉपी करें। उन्हें GitHub Desktop द्वारा Clone किए गए `techbyss` फोल्डर में paste करें।
11. Windows में छिपे हुए items देखने के लिए File Explorer में `View → Show → Hidden items` चालू कर लें। `.github` फोल्डर भी कॉपी होना चाहिए—इसी में रोज़ का automation रखा गया है।
12. GitHub Desktop में अब बहुत-सी नई फाइलें दिखाई देंगी। नीचे Summary में `Initial TechBySS project` लिखें और **Commit to main** दबाएँ।
13. ऊपर **Push origin** दबाएँ। इससे पूरा प्रोजेक्ट GitHub पर चला जाएगा।

यह तरीका ब्राउज़र से एक-एक फाइल अपलोड करने से आसान है और hidden `.github` workflow folder को भी सुरक्षित रखता है।

## चरण 4 — Gemini Key को GitHub Secret में रखना

API Key को किसी भी `.js`, `.json`, `.env` या README फाइल में न लिखें।

1. GitHub पर अपनी `techbyss` repository खोलें।
2. **Settings** टैब चुनें।
3. बाईं तरफ **Secrets and variables → Actions** खोलें।
4. **New repository secret** दबाएँ।
5. Name में बिल्कुल यह लिखें: `GEMINI_API_KEY`
6. Secret में Google AI Studio से Copy की हुई Key paste करें।
7. **Add secret** दबाएँ।

अब API Key GitHub Actions को मिलेगी; वेबसाइट पर आने वाले पाठकों को नहीं।

## चरण 5 — Cloudflare Pages पर वेबसाइट लगाना

1. <https://dash.cloudflare.com> खोलें और Login करें।
2. **Workers & Pages** में जाएँ।
3. **Create application** या **Create** दबाएँ, फिर **Pages** चुनें।
4. **Connect to Git** चुनें और GitHub अकाउंट को अनुमति दें।
5. `techbyss` repository चुनें।
6. Build settings इस तरह रखें:
   - Project name: `techbyss` (अगर यह नाम आपके खाते में उपलब्ध है)
   - Framework preset: `Astro`
   - Production branch: `main` (या आपकी repository की default branch)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`
   - Environment variable `NODE_VERSION`: `24` (अगर Cloudflare build settings में उपलब्ध हो)
7. **Save and Deploy** दबाएँ।
8. पहला deployment सफल होने पर Cloudflare एक `*.pages.dev` लिंक देगा।

अगर `techbyss.pages.dev` नाम पहले से किसी दूसरे Cloudflare खाते में इस्तेमाल हो रहा है, तो वह नाम चुनना संभव नहीं होगा। ऐसे में कोई दूसरा मुफ्त `*.pages.dev` नाम चुनना पड़ेगा या पुराने प्रोजेक्ट तक पहुंच चाहिए होगी।

**अगर `techbyss.pages.dev` पर पहले से आपकी वेबसाइट चल रही है:** पुराने प्रोजेक्ट को delete न करें। पहले Cloudflare में Workers & Pages → अपना Pages प्रोजेक्ट → Settings देखें कि Git integration पहले से जुड़ा है या नहीं। अगर वह पहले से इसी repository से जुड़ा है, तो उसी project को इस्तेमाल करें। अगर वह Direct Upload वाला project है और Git से जुड़ नहीं सकता, तो नया Git-connected Pages project बनाना पड़ सकता है; नया project सफलतापूर्वक जाँचने से पहले पुरानी वेबसाइट न हटाएँ।

**महत्वपूर्ण:** Cloudflare के Git integration को production branch से जुड़ा रहने दें। GitHub Actions में नया लेख commit होने पर Cloudflare उसी बदलाव को build और deploy करेगा। Cloudflare में अलग से कोई Gemini Key डालने की जरूरत नहीं है।

## चरण 6 — GitHub Actions चालू करना

1. GitHub repository खोलें।
2. **Actions** टैब खोलें।
3. अगर GitHub workflow चलाने की अनुमति पूछे तो **I understand my workflows, go ahead and enable them** चुनें।
4. बाईं ओर **TechBySS Daily Publisher** चुनें।
5. पहली बार **Run workflow** दबाकर एक बार परीक्षण करें।
6. Run पूरा होने पर हरा tick दिखना चाहिए। Logs खोलकर देखें कि कितने लेख बने।

Workflow रोज़ **सुबह 9:07, दोपहर 3:07 और रात 9:07 (IST)** पर चलता है। हर run पहले queue stock जाँचता है; 60 से कम approved पोस्ट होने पर Gemini Free से एक नई पोस्ट तैयार करने की कोशिश करता है, फिर एक approved पोस्ट publish करता है। GitHub के scheduled workflows कभी-कभी व्यस्तता के कारण देर से शुरू हो सकते हैं।

## चरण 7 — पहली वेबसाइट जाँच

इन पेजों को खोलकर देखें:

- Home: `https://techbyss.pages.dev/`
- Search: `https://techbyss.pages.dev/search/`
- Sitemap: `https://techbyss.pages.dev/sitemap.xml`
- TechBySS का अपना RSS: `https://techbyss.pages.dev/rss.xml`
- किसी Category का उदाहरण: `https://techbyss.pages.dev/ai-technology/`

TechBySS का अपना RSS केवल आपकी साइट के लेखों की सूची देता है। प्रोजेक्ट किसी दूसरी साइट का RSS नहीं पढ़ता या embed नहीं करता। आप चाहें तो भविष्य में अपने feed link को footer से हटा सकते हैं।

## चरण 8 — रोज़ क्या होगा?

- GitHub Actions रोज़ अधिकतम दो तैयार पोस्ट प्रकाशित करेगा।
- queue में 60 से कम approved पोस्ट होने पर workflow नई पोस्ट तैयार करने की कोशिश करेगा।
- दोनों पोस्ट अलग-अलग कैटेगरी से होंगी। कैटेगरी बारी-बारी से बदलेगी।
- केवल निर्धारित आधिकारिक HTML पेज पढ़े जाएँगे। RSS/iframe नहीं।
- स्रोत पेज की robots.txt अनुमति, तारीख और सामग्री जाँची जाएगी।
- Gemini हिंदी लेख तैयार करेगा।
- डुप्लीकेट, लंबाई, सेक्शन और स्रोत-संदर्भ की स्वचालित जाँच होगी।
- लेख पास हुआ तो GitHub में नई JSON फाइल बनेगी।
- Cloudflare Pages अपने-आप वेबसाइट अपडेट करेगा।

दो पोस्ट रोज़ का लक्ष्य है, वादा नहीं। स्रोत न मिलने, वेबसाइट द्वारा bot access रोकने, API quota खत्म होने या गुणवत्ता जाँच विफल होने पर एक या कोई पोस्ट नहीं बन सकती।

## अगर कोई समस्या आए

**1. `GEMINI_API_KEY` missing** — Repository → Settings → Secrets and variables → Actions में Secret का नाम ठीक `GEMINI_API_KEY` होना चाहिए।

**2. Gemini 429 / quota error** — Free Tier की सीमा पूरी हो गई है। Paid Tier चालू न करें। अगली quota अवधि तक ऑटोमेशन रुक सकता है।

**3. कोई पोस्ट नहीं बनी** — Actions logs में `[skip]`, `[reject]` या `[source-skip]` देखें। कई आधिकारिक साइटें robots.txt या anti-bot कारण से सामग्री पढ़ने से रोक सकती हैं।

**4. Cloudflare build failed** — Cloudflare Pages → Deployments → असफल deployment → View build log खोलें। GitHub Actions का build भी पहले validate होता है।

**5. `techbyss.pages.dev` उपलब्ध नहीं** — संभव है नाम पहले से जुड़ा हो। Cloudflare खाते में पहले से बना Pages प्रोजेक्ट देखें; नहीं तो दूसरा मुफ्त subdomain चुनना होगा और `src/config/site.ts` तथा `astro.config.mjs` में URL बदलना होगा।

## बाद में आप क्या बदल सकते हैं?

- वेबसाइट का नाम, विवरण, URL और मेनू: `src/config/site.ts`
- कैटेगरी: `src/config/categories.ts`
- स्रोत वेबसाइटों की सूची: `scripts/sources.mjs`
- विज्ञापन: `src/config/ads.ts` (डिफॉल्ट बंद)

किसी भी Key को सार्वजनिक कोड में कभी न डालें।


## मौजूदा repository में केवल बदली हुई फाइलें अपडेट करना

यदि आपकी `techbyss` repository पहले से मौजूद है, तो पूरी ZIP दोबारा अपलोड न करें। `TechBySS — Final Queue Automation` पैकेज के अंदर `techbyss-main/` के paths को repository में उसी path पर रखें। समान नाम वाली फाइलें replace करें और नई फाइलें add करें; बाकी मौजूदा फाइलें न हटाएँ। इस पैच में मुख्य बदलाव daily workflow, `package.json`, queue scripts, tests और `src/content/queue/approved-articles.json` में 72 शुरुआती पोस्ट हैं। `GEMINI_API_KEY` repository secret पहले से मौजूद है तो उसे बदलने की जरूरत नहीं।
