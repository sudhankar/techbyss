const HEADING_ANCHORS = [
  { terms: ['permission', 'permissions', 'परमिशन', 'अनुमति'], body: ['permission', 'permissions', 'परमिशन', 'अनुमति', 'access', 'पहुँच'] },
  { terms: ['developer', 'publisher', 'प्रकाशक', 'डेवलपर', 'निर्माता'], body: ['developer', 'publisher', 'प्रकाशक', 'डेवलपर', 'निर्माता', 'कंपनी'] },
  { terms: ['support', 'सहायता', 'संपर्क', 'customer'], body: ['support', 'सहायता', 'संपर्क', 'customer', 'ईमेल', 'help'] },
  { terms: ['review', 'reviews', 'rating', 'ratings', 'समीक्षा', 'रेटिंग'], body: ['review', 'reviews', 'rating', 'ratings', 'समीक्षा', 'रेटिंग', 'feedback', 'शिकायत'] },
  { terms: ['privacy', 'गोपनीयता'], body: ['privacy', 'गोपनीयता', 'data', 'डेटा', 'जानकारी'] },
  { terms: ['payment', 'भुगतान', 'subscription', 'सदस्यता'], body: ['payment', 'भुगतान', 'subscription', 'सदस्यता', 'auto-renewal', 'खरीद', 'चार्ज'] },
  { terms: ['store', 'listing', 'स्टोर', 'लिस्टिंग'], body: ['store', 'listing', 'स्टोर', 'लिस्टिंग', 'play store', 'app store'] },
  { terms: ['behavior', 'व्यवहार', 'battery', 'बैटरी'], body: ['behavior', 'व्यवहार', 'battery', 'बैटरी', 'data usage', 'notification', 'विज्ञापन', 'ads'] },
  { terms: ['location', 'लोकेशन', 'स्थान'], body: ['location', 'लोकेशन', 'स्थान', 'gps'] },
  { terms: ['camera', 'कैमरा'], body: ['camera', 'कैमरा', 'फोटो', 'तस्वीर', 'video'] },
  { terms: ['microphone', 'माइक्रोफोन'], body: ['microphone', 'माइक्रोफोन', 'आवाज', 'audio'] },
  { terms: ['backup', 'बैकअप', 'restore', 'बहाल'], body: ['backup', 'बैकअप', 'restore', 'बहाल', 'recovery', 'copy', 'प्रतिलिपि', 'versioned', 'external drive'] },
  { terms: ['data', 'डेटा', 'material', 'सामग्री'], body: ['data', 'डेटा', 'document', 'file', 'text', 'सामग्री', 'जानकारी', 'record'] },
  { terms: ['format', 'सीमा', 'limits', 'सीमाएँ'], body: ['format', 'सीमा', 'limit', 'assumption', 'outline', 'चरण', 'output'] },
  { terms: ['source', 'स्रोत', 'search', 'खोजें'], body: ['source', 'स्रोत', 'search', 'खोज', 'official', 'primary', 'document', 'citation', 'reference'] },
  { terms: ['तीन हिस्से', 'three parts', 'पुष्ट तथ्य'], body: ['तीन', 'पुष्ट तथ्य', 'व्याख्या', 'अज्ञात', 'assumption', 'missing information'] },
  { terms: ['final answer', 'महत्वपूर्ण उत्तर'], body: ['final', 'answer', 'source', 'document', 'मिलाएँ', 'जाँच'] },
  { terms: ['photos', 'files', 'photo', 'gallery', 'files access'], body: ['photos', 'files', 'photo', 'gallery', 'file', 'document', 'permission', 'access'] },
  { terms: ['sensor', 'sensors', 'health', 'स्वास्थ्य'], body: ['sensor', 'sensors', 'reading', 'measurement', 'heart rate', 'spo2', 'ecg', 'sleep', 'accuracy'] },
  { terms: ['background sync', 'background data'], body: ['background', 'sync', 'data', 'wifi-only', 'network'] },
  { terms: ['site access', 'website access'], body: ['site', 'website', 'extension', 'permission', 'access'] },
  { terms: ['windows backup'], body: ['windows backup', 'cloud', 'folders', 'settings', 'app data', 'restore'] },
  { terms: ['safety', 'risk', 'guardrails', 'सुरक्षा', 'जोखिम'], body: ['safety', 'risk', 'guardrail', 'सुरक्षा', 'जोखिम', 'सीमा', 'model', 'architecture'] },
  { terms: ['export', 'एक्सपोर्ट', 'import', 'इम्पोर्ट'], body: ['export', 'एक्सपोर्ट', 'import', 'इम्पोर्ट', 'download', 'archive', 'portability', 'आयात'] },
  { terms: ['output', 'आउटपुट'], body: ['output', 'आउटपुट', 'answer', 'response', 'summary', 'जवाब', 'उत्तर'] },
  { terms: ['human review', 'मानवीय समीक्षा'], body: ['human review', 'review', 'source', 'जाँच', 'मिलाएँ', 'सत्यापन'] },
  { terms: ['connected devices', 'जुड़े devices'], body: ['connected', 'devices', 'device', 'router', 'network', 'client', 'डिवाइस', 'नेटवर्क'] },
  { terms: ['startup', 'स्टार्टअप'], body: ['startup', 'boot', 'launch', 'sign-in', 'स्टार्टअप'] },
  { terms: ['battery', 'बैटरी'], body: ['battery', 'बैटरी', 'power', 'energy', 'heat', 'temperature', 'गर्मी'] },
  { terms: ['sim', 'esim', 'सिम'], body: ['sim', 'esim', 'carrier', 'upi', 'wallet', 'banking', 'mobile network'] },
  { terms: ['password', 'पासवर्ड'], body: ['password', 'पासवर्ड', 'credential', 'लॉगिन'] },
  { terms: ['risk', 'गलती की कीमत', 'भरोसा'], body: ['risk', 'जोखिम', 'legal', 'financial', 'medical', 'security incident', 'production code', 'नुकसान', 'hallucination', 'अधूरी जानकारी'] },
  { terms: ['exposure', 'उजागर', 'shared data'], body: ['exposure', 'उजागर', 'shared', 'share', 'secret', 'password', 'api key', 'rotate', 'data'] },
  { terms: ['caller', 'number', 'कॉलर'], body: ['caller', 'number', 'call', 'contact', 'alternate channel', 'फोन'] },
  { terms: ['account', 'storage', 'backup setting'], body: ['account', 'storage', 'backup', 'data', 'folder', 'messages', 'media'] },
  { terms: ['incident report', 'report', 'रिकॉर्ड'], body: ['incident', 'report', 'support', 'official recovery', 'account', 'scam', 'security'] },
  { terms: ['https', 'tls', 'certificate'], body: ['https', 'tls', 'certificate', 'browser', 'domain', 'website', 'lock'] },
  { terms: ['anc', 'transparency', 'noise cancellation'], body: ['anc', 'transparency', 'ambient', 'noise', 'microphone', 'earbuds'] },
  { terms: ['account protection', 'activation lock', 'frp'], body: ['account', 'protection', 'activation lock', 'frp', 'find my', 'apple account', 'google account'] },
  { terms: ['storage', 'network'], body: ['storage', 'network', 'backup', 'icloud', 'space', 'wifi'] },
  { terms: ['retention', 'deletion', 'delete', 'हटाना'], body: ['retention', 'deletion', 'delete', 'हटाना', 'data', 'policy', 'collect', 'privacy'] },
  { terms: ['incident', 'प्रतिक्रिया', 'संक्रमण'], body: ['incident', 'प्रतिक्रिया', 'संक्रमण', 'security team', 'ransom note', 'evidence', 'device'] },
  { terms: ['domain', 'dns', 'outage', 'website outage'], body: ['domain', 'dns', 'outage', 'website', 'registrar', 'nameserver', 'records'] },
  { terms: ['submit', 'receipt', 'जमा', 'रसीद'], body: ['submit', 'receipt', 'रसीद', 'application', 'transaction', 'portal', 'payment'] },
  { terms: ['heat', 'गर्मी', 'तापमान', 'सुरक्षित जगह'], body: ['heat', 'गर्मी', 'तापमान', 'charging', 'sunlight', 'signal', 'temperature', 'phone'] },
  { terms: ['usb', 'pendrive', 'यूएसबी'], body: ['usb', 'pendrive', 'unknown', 'drive', 'malware', 'device'] },
  { terms: ['task manager', 'resource', 'bottleneck'], body: ['task manager', 'cpu', 'memory', 'disk', 'process', 'resource', 'bottleneck'] },
  { terms: ['storage', 'disk health', 'disk'], body: ['storage', 'disk', 'free space', 'ssd', 'hdd', 'capacity'] },
  { terms: ['old accounts', 'accounts', 'account cleanup'], body: ['account', 'accounts', 'delete', 'export', 'billing', 'recovery', 'पुराने'] },
  { terms: ['recovery key', 'key'], body: ['recovery key', 'key', 'encryption', 'recovery code', 'encrypted'] },
  { terms: ['passkey', 'public key', 'private key'], body: ['passkey', 'public key', 'private key', 'phishing', 'credential'] },
  { terms: ['qr', 'code', 'url', 'domain'], body: ['qr', 'code', 'url', 'domain', 'destination', 'address bar', 'link'] },
  { terms: ['authenticator', 'security key', 'passkey'], body: ['authenticator', 'security key', 'passkey', 'recovery', 'setup'] },
  { terms: ['dns', 'resolver', '1.1.1.1'], body: ['dns', 'resolver', '1.1.1.1', 'public dns', 'belgium', 'domain'] },
  { terms: ['screen tint', 'टिंट', 'visual settings'], body: ['screen tint', 'टिंट', 'color overlay', 'brightness', 'display', 'visual'] },
  { terms: ['update', 'अपडेट'], body: ['update', 'अपडेट', 'version', 'संस्करण'] },
];

function norm(value) {
  return String(value || '').normalize('NFKC').toLocaleLowerCase('hi-IN').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function sentenceList(article) {
  const values = [article?.intro, article?.conclusion,
    ...(article?.sections || []).flatMap((section) => section?.paragraphs || []),
    ...(article?.steps || []).map((step) => step?.description),
    ...(article?.faq || []).map((item) => item?.answer ?? item?.a)];
  return values.filter((value) => typeof value === 'string').flatMap((value) =>
    value.split(/[.!?।\n]+/u).map((sentence) => sentence.trim()).filter(Boolean));
}


export function validateNoTemplateFiller(article) {
  const errors = [];
  const intro = String(article?.intro || '');
  if (/इस लेख में.{0,220}(?:क्रम से चर्चा|क्रमवार चर्चा|इन बिंदुओं पर चर्चा)/iu.test(intro)) {
    errors.push('परिचय में लेख के sections की सूची दोहराई गई है; विषय की वास्तविक समस्या और संदर्भ से शुरुआत करें।');
  }
  const stepDescriptions = (article?.steps || []).map((step) => String(step?.description || ''));
  const genericStep = /उपलब्ध विकल्प की पुष्टि करें.{0,120}चुना हुआ बदलाव दर्ज करें.{0,120}परिणाम जाँचें/iu;
  if (stepDescriptions.some((description) => genericStep.test(description))) {
    errors.push('Step में सामान्य filler वाक्य है; उस विषय की अलग वास्तविक कार्रवाई और verification लिखें।');
  }
  return errors;
}

export function validateEditorialCoherence(article) {
  const errors = [];
  const paragraphs = (article?.sections || []).flatMap((section) => section?.paragraphs || []);
  const paragraphSeen = new Set();
  for (const paragraph of paragraphs) {
    const key = norm(paragraph);
    if (key.length >= 80 && paragraphSeen.has(key)) {
      errors.push('एक ही मुख्य पैराग्राफ लेख में दोहराया गया है।');
      break;
    }
    paragraphSeen.add(key);
  }

  const sentenceSeen = new Set();
  for (const sentence of sentenceList(article)) {
    const key = norm(sentence);
    const words = key.split(' ').filter(Boolean);
    if (words.length >= 9 && sentenceSeen.has(key)) {
      errors.push('एक ही पूरा वाक्य intro, sections, steps, FAQ या conclusion में दोहराया गया है।');
      break;
    }
    sentenceSeen.add(key);
  }

  for (const section of article?.sections || []) {
    const heading = norm(section?.heading);
    const body = norm([...(section?.paragraphs || []), ...(section?.bullets || []), section?.note].join(' '));
    const relevantAnchors = HEADING_ANCHORS.filter((anchor) => anchor.terms.some((term) => heading.includes(norm(term))));
    // Headings often contain two related concepts (e.g. privacy + payment). A
    // conservative match accepts the section when at least one core concept is
    // substantively present; this avoids false rejection from Hindi/English synonyms.
    if (relevantAnchors.length && !relevantAnchors.some((anchor) => anchor.body.some((term) => body.includes(norm(term))))) {
      errors.push(`शीर्षक "${section.heading}" के नीचे का पाठ उसी विषय से मेल नहीं खाता।`);
    }
  }
  return [...new Set(errors)];
}

/**
 * Extra editorial checks for newly generated drafts.
 * Kept separate from validateNoTemplateFiller for compatibility with older
 * publisher/test code that still imports that function name.
 */
function normalizeEditorialText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLocaleLowerCase('hi-IN')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function splitEditorialSentences(value) {
  return String(value || '')
    .split(/[.!?।\n]+/u)
    .map(normalizeEditorialText)
    .filter(Boolean);
}

export function validateGeneratedEditorialPatterns(article) {
  const errors = [];
  const description = normalizeEditorialText(article?.description);
  const intro = normalizeEditorialText(article?.intro);

  // Do not repeat the SEO/meta description verbatim as the article opening.
  if (description.length >= 35 && intro.includes(description)) {
    errors.push('परिचय में description की वही पंक्ति दोहराई गई है; विवरण से अलग वास्तविक संदर्भ लिखें।');
  } else {
    const descriptionSentences = splitEditorialSentences(article?.description);
    const introSentences = new Set(splitEditorialSentences(article?.intro));
    if (descriptionSentences.some((sentence) => sentence.split(' ').length >= 7 && introSentences.has(sentence))) {
      errors.push('परिचय में description की वही पंक्ति दोहराई गई है; विवरण से अलग वास्तविक संदर्भ लिखें।');
    }
  }

  if (/इस लेख में.{0,240}(?:क्रम से चर्चा|क्रमवार चर्चा|इन बिंदुओं पर चर्चा|इन चरणों पर चर्चा)|यह लेख.{0,240}(?:क्रम से चर्चा|क्रमवार चर्चा)/u.test(intro)) {
    errors.push('परिचय में template filler है; लेख की सूची सुनाने के बजाय समस्या, संदर्भ और उपयोगिता समझाएँ।');
  }

  const genericStep = /उपलब्ध विकल्प की पुष्टि करें.{0,120}चुना हुआ बदलाव दर्ज करें.{0,120}परिणाम जाँचें/u;
  const stepDescriptions = Array.isArray(article?.steps)
    ? article.steps.map((step) => normalizeEditorialText(step?.description))
    : [];
  if (stepDescriptions.some((descriptionText) => genericStep.test(descriptionText))) {
    errors.push('Step में generic template filler है; उस विषय की वास्तविक कार्रवाई और जाँच का तरीका लिखें।');
  }

  const conclusion = normalizeEditorialText(article?.conclusion);
  if (/अगला व्यावहारिक कदम है वही काम (?:फिर|दोबारा) करें/u.test(conclusion)) {
    errors.push('निष्कर्ष में generic template वाक्य है; विषय के अनुसार ठोस अगला कदम बताएँ।');
  }

  return [...new Set(errors)];
}
