import * as source from '../data/hogwarts_data.js';
import * as spatial from '../data/castle_spatial.js';
import { atlas } from '../data/locales/en-atlas.js';
import { app } from '../data/locales/en-app.js';
import { svg } from '../data/locales/en-svg.js';
import { locations as first } from '../data/locales/en-places-a.js';
import { locations as second } from '../data/locales/en-places-b.js';
import { traditional } from '../data/locales/traditional.js';
import { locale, localize, register, t } from './i18n.js';

register(atlas, app, svg);
const placeText = { ...first, ...second };
function localizeRecord(item) {
  const english = placeText[item.id] ?? {
    name: atlas[item.name], summary: atlas[item.summary],
  };
  const searchAliases = new Set();
  for (const field of ['name', 'floorLabel', 'summary']) {
    if (item[field]) {
      searchAliases.add(item[field]);
      searchAliases.add(traditional(item[field]));
    }
    if (english[field]) searchAliases.add(english[field]);
  }
  const translated = locale === 'en' && placeText[item.id]
    ? { ...item, ...english } : localize(item);
  return { ...translated, searchAliases: [...searchAliases] };
}

export const LOCATIONS = source.LOCATIONS.map(localizeRecord);
export const ROUTES = source.ROUTES.map(localizeRecord);
export const META = localize(source.META);
export const CATEGORIES = localize(source.CATEGORIES);
export const FLOORS = localize(source.FLOORS);
export const BOOK_VS_FILM = localize(source.BOOK_VS_FILM);
export const TOUR_STOPS = localize(source.TOUR_STOPS);
export const CASTLE_FLOOR_META = localize(spatial.CASTLE_FLOOR_META);
export { CASTLE_FLOOR_ORDER, STREAMLINED_HOST_MAP, getCastleRoomsForFloor, getAdjacentFloors } from '../data/castle_spatial.js';
export function getStaircasesForFloor(id) {
  const result = spatial.getStaircasesForFloor(id);
  for (const group of Object.values(result)) {
    for (const step of group) step.label = t(step.label);
  }
  return result;
}
