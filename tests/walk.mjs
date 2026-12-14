import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LOCATIONS } from '../data/hogwarts_data.js';
import { approaches, secretPlaces, walks } from '../data/walk.js';
import { scenes } from '../data/exploration.js';
import { places } from '../data/story.js';
import { arrival, byKey, countVisited, destinations, regions } from '../js/destinations.js';
import { artOf, locationOf, readWalk } from '../js/walk.js';

const all = { ...places, ...secretPlaces, ...scenes };
const files = new Set();
assert.equal(LOCATIONS.length, 103);
assert.equal(byKey.size, LOCATIONS.length);
assert.equal(Object.keys(all).length, LOCATIONS.length + Object.keys(approaches).length);
for (const { id, key, name, floor, summary, note, region } of destinations) {
  assert.ok(walks[key] && all[key] && regions[region], id);
  assert.ok(name && floor && summary && note, id);
  assert.equal(locationOf(key), key);
  assert.equal(arrival(key, new Set()), approaches[key] ?? key);
  assert.equal(arrival(key, new Set([key])), key);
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

// Walking from the opening and returning without relying on the map or
// browser history must be possible, including the pear interaction.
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
assert.equal(arrival('kitchen', old.visited), 'pear');
assert.equal(arrival('room', old.visited), 'passage');
assert.deepEqual(readWalk({ path: ['toString'] }).path, ['lake']);

for (const name of Object.keys(all)) {
  const art = `assets/${scenes[name] ? 'walk' : 'story'}/${name}.webp`;
  assert.ok(existsSync(art), art);
  const thumbnail = `assets/thumbnails/${name}.webp`;
  assert.ok(readFileSync(thumbnail).length < 35_000, thumbnail);
}
console.log(`  OK: ${files.size} atlas destinations, ${reachableKeys.size} walk states, returns and previous saves`);
