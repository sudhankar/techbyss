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



const REDUNDANCY_STOP_WORDS = new Set([
  'और', 'या', 'है', 'हैं', 'था', 'थी', 'थे', 'को', 'से', 'में', 'पर', 'का', 'की', 'के',
  'यह', 'वह', 'इस', 'उस', 'एक', 'भी', 'तो', 'लेकिन', 'यदि', 'जब', 'जहाँ', 'जो', 'तक',
  'लिए', 'ही', 'नहीं', 'सकते', 'सकता', 'सकती', 'करें', 'करना', 'करने', 'हो', 'होता', 'होती',
  'the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'for', 'with', 'by', 'is', 'are',
  'be', 'this', 'that', 'your', 'you', 'it', 'as', 'at', 'from', 'then', 'when', 'if',
]);

function meaningfulTokens(value) {
  return norm(value).split(' ').filter((word) => word.length > 1 && !REDUNDANCY_STOP_WORDS.has(word));
}

function sentenceFragments(value) {
  return String(value || '').split(/(?<=[.!?।;])\s+|\n+/u).map((part) => part.trim()).filter(Boolean);
}

function bigrams(tokens) {
  const result = new Set();
  for (let index = 0; index < tokens.length - 1; index += 1) {
    result.add(`${tokens[index]} ${tokens[index + 1]}`);
  }
  return result;
}

/**
 * Conservative cross-block repetition detector. It looks for the same
 * substantive sentence/phrase even when one block adds a short qualifier.
 * Topic-only overlap is not enough to trigger it.
 */
export function areTextsSubstantiallyRepeated(left, right) {
  const leftFragments = sentenceFragments(left);
  const rightFragments = sentenceFragments(right);
  for (const leftFragment of leftFragments) {
    const leftTokens = meaningfulTokens(leftFragment);
    if (leftTokens.length < 8) continue;
    const leftSet = new Set(leftTokens);
    const leftPairs = bigrams(leftTokens);
    for (const rightFragment of rightFragments) {
      const rightTokens = meaningfulTokens(rightFragment);
      if (rightTokens.length < 8) continue;
      const rightSet = new Set(rightTokens);
      const shared = [...leftSet].filter((token) => rightSet.has(token)).length;
      const smallerSize = Math.min(leftSet.size, rightSet.size);
      const tokenCoverage = smallerSize ? shared / smallerSize : 0;
      if (shared >= 8 && tokenCoverage >= 0.78) return true;

      const rightPairs = bigrams(rightTokens);
      const smallerPairs = Math.min(leftPairs.size, rightPairs.size);
      const sharedPairs = [...leftPairs].filter((pair) => rightPairs.has(pair)).length;
      if (smallerPairs >= 6 && sharedPairs >= 5 && sharedPairs / smallerPairs >= 0.72) return true;
    }
  }
  return false;
}

/**
 * New AI drafts must give each editorial block a separate job. The summary
 * bullets, action steps and explanatory body must not repeat the same guidance.
 */
export function validateCrossBlockDistinctness(article) {
  const errors = [];
  const keyPoints = Array.isArray(article?.keyPoints) ? article.keyPoints : [];
  const steps = Array.isArray(article?.steps) ? article.steps : [];
  const sections = Array.isArray(article?.sections) ? article.sections : [];
  const sectionParagraphs = sections.flatMap((section, sectionIndex) => [
    ...(section?.paragraphs || []).map((text) => ({ text, sectionIndex })),
    ...(section?.bullets || []).map((text) => ({ text, sectionIndex })),
    ...(section?.note ? [{ text: section.note, sectionIndex }] : []),
  ]).filter((item) => typeof item.text === 'string' && item.text.trim());

  const keyPointRepeats = keyPoints.some((point) =>
    steps.some((step) => areTextsSubstantiallyRepeated(point, `${step?.title || ''}. ${step?.description || ''}`))
    || sectionParagraphs.some(({ text }) => areTextsSubstantiallyRepeated(point, text)));
  if (keyPointRepeats) {
    errors.push('मुख्य बातें में ऐसी जानकारी दोहराई गई है जो steps या मुख्य लेख में पहले से मौजूद है; summary bullets हटाएँ या उन्हें अलग उपयोगी निष्कर्ष बनाएँ।');
  }

  const stepRepeats = steps.find((step) => sectionParagraphs.some(({ text }) =>
    areTextsSubstantiallyRepeated(step?.description, text)));
  if (stepRepeats) {
    errors.push(`Step "${String(stepRepeats?.title || '').slice(0, 80)}" की कार्रवाई मुख्य लेख के paragraph में दोहराई गई है; step को अलग जाँच/कार्रवाई दें या मुख्य लेख से वह दोहराव हटाएँ।`);
  }

  const intro = article?.intro;
  if (intro && sectionParagraphs.some(({ text }) => areTextsSubstantiallyRepeated(intro, text))) {
    errors.push('परिचय में वही विस्तृत जानकारी दोहराई गई है जो मुख्य sections में मौजूद है; परिचय को केवल समस्या और संदर्भ तक सीमित करें।');
  }

  let repeatedSection = false;
  for (let left = 0; left < sectionParagraphs.length && !repeatedSection; left += 1) {
    for (let right = left + 1; right < sectionParagraphs.length; right += 1) {
      if (sectionParagraphs[left].sectionIndex !== sectionParagraphs[right].sectionIndex
        && areTextsSubstantiallyRepeated(sectionParagraphs[left].text, sectionParagraphs[right].text)) {
        repeatedSection = true;
        break;
      }
    }
  }
  if (repeatedSection) errors.push('दो अलग मुख्य sections में लगभग वही जानकारी दोहराई गई है; हर section को अलग सवाल और अलग जानकारी दें।');

  const faqAnswers = (article?.faq || []).map((item) => item?.answer ?? item?.a).filter((text) => typeof text === 'string' && text.trim());
  if (faqAnswers.some((answer) => sectionParagraphs.some(({ text }) => areTextsSubstantiallyRepeated(answer, text)))) {
    errors.push('FAQ का उत्तर मुख्य लेख में पहले से दी गई जानकारी दोहरा रहा है; FAQ में केवल नया अपवाद या पाठक का अलग संदेह रखें।');
  }

  if (article?.conclusion && sectionParagraphs.some(({ text }) => areTextsSubstantiallyRepeated(article.conclusion, text))) {
    errors.push('निष्कर्ष मुख्य section की जानकारी दोहरा रहा है; निष्कर्ष में केवल निर्णय, सावधानी या अगला कदम दें।');
  }

  return [...new Set(errors)];
}

/**
 * Legacy articles may contain redundant summary bullets and steps. The public
 * page no longer renders keyPoints; a step sequence is shown only when the
 * complete sequence adds information not already explained in the article.
 */
export function getDistinctStepsForDisplay(article) {
  const steps = Array.isArray(article?.steps) ? article.steps : [];
  if (steps.length < 2) return [];
  const body = [
    article?.intro,
    ...(article?.sections || []).flatMap((section) => [
      ...(section?.paragraphs || []), ...(section?.bullets || []), section?.note,
    ]),
    ...(article?.faq || []).map((item) => item?.answer ?? item?.a),
    article?.conclusion,
  ].filter((value) => typeof value === 'string' && value.trim());

  // Do not show a partial numbered procedure: if one step repeats the body,
  // readers would otherwise see an incomplete sequence with missing actions.
  const hasRepeatedStep = steps.some((step) => body.some((paragraph) =>
    areTextsSubstantiallyRepeated(step?.description, paragraph)));
  return hasRepeatedStep ? [] : steps;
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


function removeRepeatedSentencesForDisplay(value, seen) {
  if (typeof value !== 'string' || !value.trim()) return '';
  const clauses = value.split(/(?<=[.!?।;])\s+|\n+/u).filter(Boolean);
  const kept = [];
  for (const clause of clauses) {
    const sentence = clause.trim();
    if (!sentence) continue;
    if (/इस विषय पर अगला कदम उठाते समय अपने device, app या सेवा के version के अनुसार परिणाम जाँचें|बदलाव के बाद वास्तविक काम करके देखें|केवल menu पर निर्भर न रहें/i.test(sentence)) continue;
    if (seen.some((previous) => areTextsSubstantiallyRepeated(sentence, previous))) continue;
    kept.push(sentence);
    if (meaningfulTokens(sentence).length >= 8) seen.push(sentence);
  }
  return kept.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Returns clean display fields for legacy stock and published articles. It
 * keeps the first useful explanation and removes repeated sentences from
 * later sections, FAQ answers and conclusion instead of printing the same
 * guidance in several places.
 */
export function getArticleContentForDisplay(article) {
  const seen = [];
  const intro = removeRepeatedSentencesForDisplay(article?.intro, seen);
  let steps = getDistinctStepsForDisplay(article);
  if (steps.some((step) => areTextsSubstantiallyRepeated(step?.description, intro))) steps = [];
  if (steps.length) {
    for (const step of steps) {
      if (meaningfulTokens(step?.description).length >= 8) seen.push(step.description);
    }
  }

  const sections = (article?.sections || []).map((section, index) => {
    const paragraphs = (section?.paragraphs || [])
      .map((paragraph) => removeRepeatedSentencesForDisplay(paragraph, seen))
      .filter(Boolean);
    const bullets = (section?.bullets || [])
      .map((bullet) => removeRepeatedSentencesForDisplay(bullet, seen))
      .filter(Boolean);
    const note = removeRepeatedSentencesForDisplay(section?.note, seen);
    return {
      ...section,
      paragraphs,
      bullets,
      note,
      anchorId: `section-${index + 1}`,
      hasContent: paragraphs.length > 0 || bullets.length > 0 || Boolean(note),
    };
  }).filter((section) => section.hasContent);

  const faq = (article?.faq || []).map((item) => ({
    ...item,
    answer: removeRepeatedSentencesForDisplay(item?.answer ?? item?.a, seen),
  })).filter((item) => item.answer.length >= 25);

  const conclusion = removeRepeatedSentencesForDisplay(article?.conclusion, seen);
  return { intro, steps, sections, faq, conclusion };
}
