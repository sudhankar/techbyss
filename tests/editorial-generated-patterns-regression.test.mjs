import test from 'node:test';
import assert from 'node:assert/strict';
import { validateGeneratedEditorialPatterns } from '../scripts/lib/editorial-quality.mjs';

test('generated drafts reject repeated description, intro outlines, and generic step/conclusion filler', () => {
  const description = 'यह एक स्पष्ट विवरण है जो विषय के मुख्य उपयोग और पाठक के काम को समझाता है।';
  const errors = validateGeneratedEditorialPatterns({
    description,
    intro: `${description} इस लेख में पहला कदम और दूसरा कदम पर क्रम से चर्चा है।`,
    steps: [{ title: 'पहला कदम', description: 'काम करें। इस चरण में उपलब्ध विकल्प की पुष्टि करें, चुना हुआ बदलाव दर्ज करें और उसी सुविधा में परिणाम जाँचें।' }],
    conclusion: 'अगला व्यावहारिक कदम है: वही काम फिर करें।',
  });
  assert.ok(errors.some((message) => message.includes('description की वही पंक्ति')));
  assert.ok(errors.some((message) => message.includes('template filler')));
  assert.ok(errors.some((message) => message.includes('Step')));
  assert.ok(errors.some((message) => message.includes('generic template')));
});

test('ordinary subject-specific descriptions and instructions are not rejected as template filler', () => {
  const errors = validateGeneratedEditorialPatterns({
    description: 'Cloud backup रखने से फोन खोने पर फाइलें वापस पाने में मदद मिलती है।',
    intro: 'फोन बदलने से पहले अपनी फोटो और दस्तावेज़ों की अलग कॉपी रखें। इससे एक खाते की समस्या में दूसरी कॉपी उपलब्ध रहती है।',
    steps: [{ title: 'Backup जाँचें', description: 'Settings खोलें, Backup स्थिति देखें और हाल की तारीख की पुष्टि करें। फिर एक छोटी test file restore करके जाँचें।' }],
    conclusion: 'पहले जरूरी फाइलों की दूसरी कॉपी तैयार करें और restore की जाँच के बाद ही पुराने फोन को reset करें।',
  });
  assert.deepEqual(errors, []);
});
