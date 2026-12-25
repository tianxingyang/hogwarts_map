import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LOCATIONS } from '../data/hogwarts_data.js';
import { approaches, secretPlaces, walks } from '../data/walk.js';
import { scenes } from '../data/exploration.js';
import { places } from '../data/story.js';
import { byId, byKey, destinations, findPlaces, regions } from '../js/destinations.js';
import { books, descriptions, episodes, highlights, illustrations } from '../data/landmarks.js';
import { drawings } from '../data/drawings.js';
import { mapLayout } from '../js/map.js';
import { castlePlan } from '../js/castle-plan.js';
import { CASTLE_FLOOR_ORDER } from '../data/castle_spatial.js';
import { campus } from '../js/survey.js';
import { artOf, locationOf, MAP_VERSION, readWalk, visit } from '../js/walk.js';

const all = { ...places, ...secretPlaces, ...scenes };
const files = new Set();
assert.equal(LOCATIONS.length, 103);
assert.equal(byKey.size, LOCATIONS.length);
assert.equal(Object.keys(all).length, LOCATIONS.length + Object.keys(approaches).length);
const mapped = new Set();
const survey = new Map(mapLayout('world').pins.map(pin => [pin.key, pin]));
for (const region of ['world', ...Object.keys(regions)]) {
  const { width, height, pins } = mapLayout(region);
  assert.ok(pins.length);
  assert.equal(new Set(pins.map(pin => pin.key)).size, pins.length);
  for (const { key, x, y } of pins) {
    assert.ok(byKey.has(key) && x > 0 && x < width && y > 0 && y < height, key);
    if (region === 'world') continue;
    assert.equal(byKey.get(key).region, region);
    if (region === 'grounds' || region === 'hogsmeade') {
      const world = survey.get(key);
      assert.deepEqual([x, y], [world.x, world.y]);
    }
    mapped.add(key);
  }
}
assert.deepEqual(mapped, new Set(byKey.keys()));
for (const floor of CASTLE_FLOOR_ORDER) {
  const { drawing, pins } = castlePlan(floor);
  const projected = mapLayout(floor);
  // No room is given to two places.
  assert.equal(new Set(pins.map(pin => pin.x + ' ' + pin.y)).size, pins.length, floor);
  assert.doesNotMatch(drawing, /NaN|undefined|<image/);
  for (const {key, x, y, route} of pins) {
    const mapPoint = projected.pins.find(mark => mark.key === key);
    assert.equal(mapPoint.x, campus.x + x * campus.scale);
    assert.equal(mapPoint.y, campus.y + y * campus.scale);
    assert.equal(route.length % 2, 0);
    assert.ok(route.every(Number.isFinite));
    assert.ok(drawing.includes(`data-room="${key}"`), key);
  }
}
// Every label must lead to a unique painted place. Chapter links identify
// a real event at that place, even after switching languages or reordering.
assert.deepEqual(new Set(Object.keys(drawings)), new Set(byId.keys()));
assert.equal(findPlaces().length, 103);
assert.equal(findPlaces({ landmarks: true }).length, 81);
assert.equal(Object.values(episodes).flat().length, 100);
assert.equal(new Set(highlights).size, highlights.length);
assert.ok(highlights.every(key => byKey.get(key)?.items.length));
assert.ok(Object.keys(episodes).every(key => byKey.has(key)));
assert.deepEqual(new Set(Object.keys(descriptions)), new Set(destinations.filter(d => !d.items.length).map(d => d.key)));
assert.deepEqual(new Set(Object.values(episodes).flat().map(event => event.art).filter(Boolean)),
  new Set(Object.keys(illustrations)));
const chapterCounts = [0, 17, 18, 22, 37, 38, 30, 36];
function checkImage({ src, thumb, alt }) {
  assert.ok(existsSync(src) && alt && !src.includes('undefined'), src);
  assert.ok(readFileSync(thumb).length < 35_000, thumb);
}
for (const key of Object.keys(books)) {
  const matches = findPlaces({ book: key, landmarks: true });
  assert.ok(matches.length && matches.every(({ stop, index }) => stop.items[index].book === +key));
}
for (const [query, key, index] of [
  ['飞车', 'whomping-willow', 0], ['鳃囊草', 'lake', 1], ['黎明时分', 'hall', 2],
  ['守護神', 'event-harry-patronus', 0], ['room of requirement', 'room', 0],
  ['The Sorting Hat', 'hall', 0], ['厨房', 'kitchen', 0], ['黑湖', 'lake', 0],
  ['飛車', 'whomping-willow', 0], ['flying car', 'whomping-willow', 0], ['火焰杯', 'hall', 1],
]) {
  const first = findPlaces({ query })[0];
  assert.equal(first?.stop.key, key, query);
  assert.equal(first.index, index, query);
}
assert.equal(findPlaces({ region: 'film', landmarks: true }).length, 0);
assert.equal(findPlaces({ region: 'film' }).length, 12);
assert.equal(findPlaces({ query: 'nonexistent-123' }).length, 0);
for (const stop of destinations) {
  const { id, key, name, floor, summary, region, items } = stop;
  assert.equal(byId.get(id), stop);
  assert.equal(byKey.get(key), stop);
  checkImage(stop.image());
  const links = new Set();
  for (const event of items) {
    const { book, chapter, title, text, titleEn, textEn } = event;
    assert.ok(books[book] && chapter >= 1 && chapter <= chapterCounts[book], key);
    assert.ok(title && text && titleEn && textEn && !/\p{Script=Han}/u.test(titleEn + textEn), key);
    assert.ok(!links.has(book + '-' + chapter), 'Ambiguous chapter at ' + key);
    links.add(book + '-' + chapter);
    checkImage(stop.image(event));
  }
  assert.ok(walks[key] && all[key] && regions[region], id);
  assert.ok(name && floor && summary, id);
  assert.equal(locationOf(key), key);
  assert.ok(!files.has(artOf(key)), 'Reused painting for ' + id);
  files.add(artOf(key));
}

for (const [key, step] of Object.entries(walks)) {
  const place = all[locationOf(key)];
  assert.ok(place?.name && place.alt && step.text && place.sights.length, key);
  assert.ok(step.paths.length <= 3, key);
  assert.equal(new Set(step.paths.map(edge => edge.to)).size, step.paths.length, key);
  for (const { to, label, pin } of step.paths) {
    assert.ok(walks[to] && label && pin.every(v => v > 0 && v < 100), key + ' -> ' + to);
    assert.notEqual(to, key);
    if (to === 'room') assert.equal(key, 'unveiled');
    if (to === 'kitchen') assert.equal(key, 'handle');
  }
  for (const [label, x, y, text] of place.sights) {
    assert.ok(label && x > 0 && x < 100 && y > 0 && y < 100 && text, key);
  }
}

// Check the legacy data independently. The map never loads or updates it.
const countVisited = visited => destinations.filter(stop => visited.has(stop.key)).length;
function reachable(start) {
  const seen = new Set([start]);
  for (const key of seen) {
    if (key === 'pear') seen.add('handle');
    for (const { to } of walks[key].paths) seen.add(to);
  }
  return seen;
}
const reachableKeys = reachable('lake');
assert.deepEqual(reachableKeys, new Set(Object.keys(walks)));
for (const key of reachableKeys) assert.ok(reachable(key).has('lake'), 'No return route from ' + key);
assert.equal(countVisited(reachableKeys), LOCATIONS.length);
const old = readWalk({ path: ['lake', 'cove', 'doors', 'entrance', 'pear', 'handle'], visited: ['passage', 'missing'] });
assert.equal(countVisited(old.visited), 4);
assert.deepEqual(old.path, []);
assert.deepEqual(readWalk(null).visited, new Set());
assert.deepEqual(readWalk({ path: ['toString'] }, MAP_VERSION).path, []);
const trip = readWalk({ path: ['lake', 'entrance', 'stairs', 'library', 'stairs'] }, MAP_VERSION);
assert.deepEqual(trip.path, ['lake', 'entrance', 'stairs']);
for (const key of ['library', 'tower', 'owlery', 'stairs', 'passage', 'turn', 'again', 'unveiled', 'room']) {
  visit(trip, key);
}
assert.deepEqual(trip.path, ['lake', 'entrance', 'stairs', 'unveiled', 'room']);
for (const key of ['unveiled', 'stairs', 'entrance', 'pear', 'handle', 'kitchen', 'entrance']) visit(trip, key);
assert.deepEqual(trip.path, ['lake', 'entrance']);
assert.equal(countVisited(trip.visited), 8);
const upgraded = readWalk({ ...trip, visited: [...trip.visited] }, '1.0');
assert.deepEqual(upgraded.path, []);
assert.deepEqual(upgraded.visited, trip.visited);

for (const name of Object.keys(all)) {
  const art = `assets/${scenes[name] ? 'walk' : 'story'}/${name}.webp`;
  assert.ok(existsSync(art), art);
  const thumbnail = `assets/thumbnails/${name}.webp`;
  assert.ok(readFileSync(thumbnail).length < 35_000, thumbnail);
}
console.log(`  OK: ${files.size} illustrated map locations, 100 chapter references, artwork and legacy data`);
