import assert from 'node:assert/strict';
import { checks, news, macro } from '../js/intelligence.mjs';
for (const [name, ok] of Object.entries(checks())) { assert(ok, name); console.log('PASS', name) }
const a = { language: 'English', title: 'Gold rises', url: 'https://example.com/article', seendate: '20261129T010000Z' }; assert.equal(news({ articles: [a, a, { ...a, language: 'French' }] }).length, 1); assert.throws(() => macro({})); console.log('PASS duplicate/language filter and invalid macro schema');
const indian = { ...a, title: 'Gold price forecast: can gold fall below ₹1,00,000 per 10 grams?', url: 'https://www.livemint.com/example' };
assert.deepEqual(news({ articles: [indian] })[0].topics, ['Gold', 'India']);
assert.equal(news({ articles: [{ ...a, title: 'XRP and Dogecoin ahead of Fed rate hike' }] }).length, 0);
assert.deepEqual(news({ articles: [{ ...a, title: 'Gold falls as Treasury yields rise' }] })[0].topics, ['Gold', 'Macro']);
console.log('PASS Indian currency, overlapping topics, crypto exclusion');
