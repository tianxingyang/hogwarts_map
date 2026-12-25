// One atlas ID per location. Drawing keys also identify the survey's pins.
import { LOCATIONS, FLOORS } from '../data/hogwarts_data.js';
import { locations as first } from '../data/locales/en-places-a.js';
import { locations as second } from '../data/locales/en-places-b.js';
import { traditional } from '../data/locales/traditional.js';
import { drawings } from '../data/drawings.js';
import { books, descriptions, episodes, highlights, illustrations } from '../data/landmarks.js';
import { locale, t } from './i18n.js';

const english = { ...first, ...second };
const original = new Set(['lake', 'cove', 'doors', 'entrance', 'stairs', 'hall',
  'kitchen', 'library', 'tower', 'owlery', 'room']);
export const regions = {
  grounds: '校园与周边', hogsmeade: '霍格莫德村',
  ...Object.fromEntries(FLOORS.map(floor => [floor.id, floor.name.split(' · ')[0]])),
  film: '电影建筑',
};

export const bilingual = ([zh, en]) => locale === 'en' ? en : t(zh);
export const titleOf = event => locale === 'en' ? event.titleEn : t(event.title);
export const textOf = event => locale === 'en' ? event.textEn : t(event.text);
export const sourceOf = event => t('《{0}》第 {1} 章', bilingual(books[event.book]), event.chapter);

export function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}
function keywords(...values) {
  return [...new Set([...values, ...values.map(traditional)].map(normalize))];
}

const displayOrder = new Map(highlights.map((key, index) => [key, index]));

export const destinations = LOCATIONS.map(place => {
  const { id, floorId } = place;
  const [key, zh, en, alt, altEn] = drawings[id];
  const region = id.startsWith('movie-') ? 'film' : floorId;
  const translated = english[id];
  const items = (episodes[key] ?? []).map(event => ({
    ...event,
    titles: keywords(event.title, event.titleEn),
    aliases: keywords(event.text, event.textEn, ...books[event.book],
      ...(illustrations[event.art] ?? [])),
  }));
  return {
    id, key, region, en, items,
    featured: displayOrder.has(key),
    aliases: keywords(zh, en, id, place.name, place.enName, place.floorLabel,
      translated.name, translated.floorLabel, regions[region]),
    get name() { return locale === 'en' ? en : t(zh); },
    get floor() { return t(regions[region]); },
    get summary() {
      if (descriptions[key]) return bilingual(descriptions[key]);
      return locale === 'en' ? translated.summary : t(place.summary);
    },
    image(event) {
      if (event?.art) return {
        src: 'assets/landmarks/' + event.art + '.webp',
        thumb: 'assets/landmarks/' + event.art + '-thumb.webp',
        alt: bilingual(illustrations[event.art]),
      };
      return {
        src: 'assets/' + (original.has(key) ? 'story' : 'walk') + '/' + key + '.webp',
        thumb: 'assets/thumbnails/' + key + '.webp',
        alt: bilingual([alt, altEn]),
      };
    },
  };
});
export const byKey = new Map(destinations.map(stop => [stop.key, stop]));
export const byId = new Map(destinations.map(stop => [stop.id, stop]));

// A result points to the matching chapter, even when it isn't the first
// incident at that location. Direct place-name matches come first.
export function findPlaces({ query = '', region = '', book = '', landmarks = false } = {}) {
  const term = normalize(query);
  const matches = [];
  const contains = alias => alias.includes(term);
  const inBook = item => !book || item.book === Number(book);
  for (const stop of destinations) {
    if (region && stop.region !== region) continue;
    const exact = !term || stop.aliases.includes(term);
    const named = exact || stop.aliases.some(contains);
    const title = stop.items.findIndex(item => inBook(item) && item.titles.some(contains));
    const index = title >= 0 ? title : stop.items.findIndex(item => inBook(item) && item.aliases.some(contains));
    if (index < 0 && !named) continue;
    const first = exact || index < 0 ? stop.items.findIndex(inBook) : index;
    if (first < 0 && (book || landmarks)) continue;
    const rank = exact ? 0 : named ? 1 : title >= 0 ? 2 : 3;
    const order = landmarks ? displayOrder.get(stop.key) ?? highlights.length : 0;
    matches.push({ stop, index: Math.max(first, 0), rank, order });
  }
  return matches.sort((a, b) => a.rank - b.rank || a.order - b.order);
}
