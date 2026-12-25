# TechBySS: स्वचालित पोस्ट कतार और उसका रखरखाव

## यह व्यवस्था कैसे चलेगी

- `src/content/queue/approved-articles.json` में 72 शुरुआती evergreen पोस्ट हैं: हर श्रेणी में 9। दो पोस्ट प्रतिदिन के हिसाब से यह लगभग 36 दिन का स्टॉक है।
- GitHub Actions दिन में तीन बार चलता है। हर run पहले Gemini Free API से अधिकतम एक नई पोस्ट बनाने की कोशिश करता है—Queue में 60, 70 या 10 पोस्ट हों, generation पर कोई 60-post threshold नहीं है।
- Free usage को नियंत्रित रखने के लिए अधिकतम 2 सफल नई पोस्ट प्रति India-date जोड़ी जाएँगी। यह गिनती सफलतापूर्वक queue में जुड़ी पोस्टों की है, असफल प्रयासों की नहीं। यदि किसी run में Gemini 503/timeout/quota error दे, तो अगली scheduled run फिर कोशिश कर सकती है।
- नई पोस्ट के लिए allowlisted स्रोत खोजे जाते हैं। हर index और article URL पर `robots.txt` की अनुमति जाँची जाती है। Disallowed या unavailable नियमों को bypass नहीं किया जाता।
- Gemini का मसौदा केवल तभी queue में जाता है जब category relevance, आवश्यक sections/paragraphs/FAQ, source indexes, duplicate title और 12-शब्द लगातार verbatim overlap checks पास हों।
- उसके बाद उसी run में अधिकतम एक पहले से approved पोस्ट प्रकाशित होती है। कुल दैनिक सीमा दो पोस्ट है और श्रेणी rotation लागू है। इस तरह सामान्य स्थिति में Gemini प्रतिदिन अधिकतम दो पोस्ट जोड़ता है और publisher अधिकतम दो पोस्ट निकालता है; stock को 60 पर रोककर refill बंद नहीं किया जाता।
- Gemini API quota, network या source समस्या के कारण refill न हो पाए तो पहले से तैयार पोस्टें प्रकाशित होती रहेंगी। अगली scheduled run पुनः प्रयास करेगी। कोई fabricated पोस्ट नहीं बनाई जाएगी।
- Queue में कोई खराब/अधूरी/duplicate पोस्ट मिले तो उसे `rejected` status और कारण के साथ चिह्नित किया जाएगा; publisher अगली approved और valid पोस्ट देखेगा। एक खराब item बाकी queue को block नहीं करेगा।

## एक बार का GitHub setup

1. GitHub repository खोलें → **Settings** → **Secrets and variables** → **Actions**।
2. **New repository secret** चुनें। Name: `GEMINI_API_KEY`; Value: Google AI Studio की Gemini API key।
3. Google AI Studio/Google Cloud में paid billing सक्रिय न करें। इस प्रोजेक्ट में paid fallback नहीं है।
4. **Actions** में `TechBySS Daily Publisher` workflow enable रखें।
5. एक बार **Run workflow** करें। पहली बार एक पोस्ट publish हो सकती है; workflow तीन scheduled समयों पर भी चलेगा।

## संपादकीय सुरक्षा

- कतार की 72 शुरुआती पोस्ट evergreen, सामान्य उपयोग की गाइड हैं; इनमें current pricing, breaking news, benchmark या hands-on test के दावे नहीं हैं।
- भविष्य में generated पोस्ट केवल configured sources से समर्थित तथ्यों पर आधारित होंगी। स्रोत का लेख translate, paragraph-by-paragraph paraphrase या copy नहीं किया जाना चाहिए।
- लंबे verbatim overlap को रोकने की स्वचालित जाँच है; यह plagiarism/copyright का कानूनी प्रमाणपत्र नहीं है और तथ्यात्मक शुद्धता की मानव समीक्षा का विकल्प भी नहीं।
- संदिग्ध, कम-स्रोत, विरोधाभासी या कमजोर मसौदा publish नहीं होगा। इससे किसी दिन 2 से कम पोस्ट आ सकती हैं—यह गलत जानकारी डालने से बेहतर है।
- `queueStatus: "approved"` का अर्थ है कि automated preflight पास हुआ; यह कानूनी मंजूरी या मानव संपादकीय समीक्षा का दावा नहीं है।

## सीमाएँ

Gemini Free API की उपलब्धता/कोटा, GitHub Actions और Cloudflare Pages बाहरी सेवाएँ हैं। इसलिए 365 दिन, हर दिन, ठीक दो पोस्ट और zero downtime की गारंटी संभव नहीं। लेकिन queue में stock होने पर Gemini failure से दैनिक publishing रुकनी नहीं चाहिए।
