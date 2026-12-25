// Guard source-string dictionaries against edits to the book and atlas.
import assert from 'node:assert/strict';
import { resolveLocale } from '../js/i18n.js';
import * as narrative from '../data/story.js';
import * as walk from '../data/walk.js';
import * as sourceData from '../data/hogwarts_data.js';
import * as spatial from '../data/castle_spatial.js';
import { story } from '../data/locales/en-story.js';
import { exploration } from '../data/locales/en-exploration.js';
import { scenes } from '../data/exploration.js';
import { regions } from '../js/destinations.js';
import { arrivals } from '../js/arrival.js';
import { drawings } from '../data/drawings.js';
import { books, descriptions, episodes, illustrations } from '../data/landmarks.js';
import { ui } from '../data/locales/en-ui.js';
import { atlas } from '../data/locales/en-atlas.js';
import { app } from '../data/locales/en-app.js';
import { svg } from '../data/locales/en-svg.js';
import { locations as first } from '../data/locales/en-places-a.js';
import { locations as second } from '../data/locales/en-places-b.js';
import { traditional } from '../data/locales/traditional.js';

const { LOCATIONS, ...catalogue } = sourceData;
const chinese = /[\u3400-\u9fff]/u;
const placeholders = s => (s.match(/\{\d+\}/g) ?? []).sort();

function check(source, english) {
  assert.equal(typeof english, 'string', 'Missing English: ' + source);
  assert.ok(english.trim() && !chinese.test(english), 'Invalid translation: ' + english);
  assert.deepEqual(placeholders(english), placeholders(source), source);
  assert.deepEqual(placeholders(traditional(source)), placeholders(source), source);
}

function visit(value, dictionary) {
  if (typeof value === 'string' && chinese.test(value)) check(value, dictionary[value]);
  if (value && typeof value === 'object') Object.values(value).forEach(item => visit(item, dictionary));
}
function compare(source, translated, path) {
  if (typeof source === 'string' && chinese.test(source)) return check(source, translated);
  if (!source || typeof source !== 'object') return;
  if (Array.isArray(source) && translated) assert.equal(translated.length, source.length, path);
  for (const [key, field] of Object.entries(source)) compare(field, translated?.[key], path + '.' + key);
}

for (const tables of [[app, atlas, svg], [story, exploration, ui]]) {
  const translations = new Map();
  for (const table of tables) {
    for (const [source, english] of Object.entries(table)) {
      check(source, english);
      if (translations.has(source)) assert.equal(translations.get(source), english, source);
      translations.set(source, english);
    }
  }
}
visit({ narrative, walk, scenes }, { ...story, ...exploration });
visit(regions, ui);
for (const stops of Object.values(arrivals)) {
  for (const { title, note } of stops) visit([title, note], ui);
}
for (const collection of [books, descriptions, illustrations]) {
  for (const [zh, en] of Object.values(collection)) check(zh, en);
}
for (const [, name, en, alt, altEn] of Object.values(drawings)) {
  check(name, en);
  check(alt, altEn);
}
for (const event of Object.values(episodes).flat()) {
  check(event.title, event.titleEn);
  check(event.text, event.textEn);
}
visit({ catalogue, spatial }, atlas);
const records = { ...first, ...second };
assert.equal(Object.keys(records).length, LOCATIONS.length);
for (const place of LOCATIONS) compare(place, records[place.id], place.id);

for (const [tag, expected] of Object.entries({
  'zh-Hans': 'zh-CN', 'zh-Hant-TW': 'zh-TW', 'zh-HK': 'zh-TW', 'en-GB': 'en', fr: undefined,
})) assert.equal(resolveLocale(tag), expected);
assert.equal(traditional('头发里有一只猫头鹰'), '頭髮裡有一隻貓頭鷹');
assert.equal(traditional('有求必应屋'), '有求必應屋');
assert.equal(traditional('飞车跃过树梢，鳃囊草，复方汤剂'), '飛車躍過樹梢，鰓囊草，複方湯劑');
console.log('  OK: language resolution, source coverage, place records and text placeholders');
