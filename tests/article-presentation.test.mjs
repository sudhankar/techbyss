import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  cleanArticleConclusion,
  cleanArticleIntro,
  cleanStepDescription,
  getArticlePresentation,
} from '../src/lib/article-presentation.mjs';

const readArticle = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

for (const [file, label] of [
  ['../src/content/articles/cyber-security/cyber-security-home-i-i-security.json', 'router security'],
  ['../src/content/articles/technology/technology-cloud-storage.json', 'cloud storage'],
  ['../src/content/articles/pc-tips/pc-tips-ask-anager.json', 'Task Manager'],
]) {
  test(`${label}: repeated key-points and step summary are not rendered twice`, async () => {
    const article = await readArticle(file);
    const presentation = getArticlePresentation(article);
    assert.equal(presentation.showSteps, false);
    assert.equal(presentation.showKeyPoints, false);
    assert.ok(presentation.intro.length >= 200);
    assert.notEqual(presentation.intro, article.description);
    assert.ok(presentation.conclusion.length >= 150);
    assert.doesNotMatch(presentation.intro, /इस लेख में.+क्रम से चर्चा है/u);
    assert.doesNotMatch(presentation.conclusion, /अगला व्यावहारिक कदम है|केवल menu में विकल्प दिखना/u);
  });
}

test('article display cleanup removes template filler without deleting real instructions', () => {
  const intro = cleanArticleIntro({
    description: 'पहली पंक्ति विवरण है।',
    intro: 'पहली पंक्ति विवरण है। इस लेख में पहला कदम और दूसरा कदम पर क्रम से चर्चा है। अलग संदर्भ यहाँ है।',
  });
  assert.equal(intro, 'अलग संदर्भ यहाँ है।');

  const conclusion = cleanArticleConclusion('अगला व्यावहारिक कदम है: सेटिंग खोलें। असली उपयोगी निष्कर्ष यहाँ है।');
  assert.equal(conclusion, 'असली उपयोगी निष्कर्ष यहाँ है।');

  const step = cleanStepDescription('पासवर्ड बदलें और नए password से login करें। इस चरण में उपलब्ध विकल्प की पुष्टि करें, चुना हुआ बदलाव दर्ज करें और उसी सुविधा में परिणाम जाँचें।');
  assert.equal(step, 'पासवर्ड बदलें और नए password से login करें।');
});
