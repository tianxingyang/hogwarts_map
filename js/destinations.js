// The atlas is authoritative for identity, grouping, names and research.
// Walking keys stay stable so existing histories and secret entrances work.
import { LOCATIONS, FLOORS } from '../data/hogwarts_data.js';
import { locations as first } from '../data/locales/en-places-a.js';
import { locations as second } from '../data/locales/en-places-b.js';
import { traditional } from '../data/locales/traditional.js';
import { approaches, atlasKeys } from '../data/walk.js';
import { scenes } from '../data/exploration.js';
import { locale, t } from './i18n.js';

const english = { ...first, ...second };
export const regions = {
  grounds: '校园与周边', hogsmeade: '霍格莫德村',
  ...Object.fromEntries(FLOORS.map(floor => [floor.id, floor.name.split(' · ')[0]])),
  film: '电影建筑',
};

export function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}

export const destinations = LOCATIONS.map(place => {
  const { id, floorId } = place;
  const key = atlasKeys[id] ?? id;
  const region = id.startsWith('movie-') ? 'film' : floorId;
  const en = english[id];
  const aliases = [place.name, place.enName, place.floorLabel, en.name, en.floorLabel,
    scenes[key]?.name, scenes[key]?.en, id, regions[region]].filter(Boolean);
  return {
    id, key, region,
    aliases: [...new Set([...aliases, ...aliases.map(traditional)].map(normalize))],
    get name() { return locale === 'en' ? en.name : t(place.name); },
    get floor() { return locale === 'en' ? en.floorLabel : t(place.floorLabel); },
    get summary() { return locale === 'en' ? en.summary : t(place.summary); },
    get note() {
      const info = locale === 'en' ? en : place;
      return t(info.bookVsFilm || info.orientation || info.details[0]);
    },
  };
});
export const byKey = new Map(destinations.map(stop => [stop.key, stop]));
export const byId = new Map(destinations.map(stop => [stop.id, stop]));

export function arrival(key, visited) {
  return visited.has(key) ? key : approaches[key] ?? key;
}

export function approachHint(target) {
  return t(target === 'pear' ? '在地下走廊挠一挠绿梨' : '在八楼走廊沿墙走三趟');
}

export function countVisited(visited) {
  return destinations.filter(stop => visited.has(stop.key)).length;
}
