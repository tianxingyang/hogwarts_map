import { t, localize, register, installLanguages } from './i18n.js';
import { story as englishStory } from '../data/locales/en-story.js';
import { ui } from '../data/locales/en-ui.js';
import { exploration } from '../data/locales/en-exploration.js';
import { scenes } from '../data/exploration.js';
import { arrival, byId, byKey, countVisited, destinations } from './destinations.js';
import { createMap } from './map.js';
import { openDirectory } from './directory.js';
import { walks, secretPlaces } from '../data/walk.js';
import { arrange, artOf, locationOf, MAP_VERSION, readWalk, renderWays, routeAt, storyLine, visit } from './walk.js';
import { sceneLight } from './scenery.js';
import { places as storyPlaces } from '../data/story.js';
import { createAmbience } from './ambience.js';

const $ = id => document.getElementById(id);
register(englishStory, exploration, ui);
const sourcePlaces = { ...storyPlaces, ...secretPlaces, ...scenes };
let places = localize(sourcePlaces);
const world = $('world');
let view;
const story = $('story');
const stage = $('stage');
const panel = $('panel');
const contents = $('contents');
const ambience = createAmbience();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tall = matchMedia('(max-aspect-ratio: 3/4)');
const saveKey = 'hogwarts.walk.1';
const requestedStop = byId.get(new URL(location.href).searchParams.get('place'));
const icon = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const source = id => `assets/${Object.hasOwn(scenes, id) ? 'walk' : 'story'}/${id}.webp`;
let observation = null;
let focus = 47;
let art = '';
let pending = 0;
let noticeTimer;

let saved;
try {
  saved = JSON.parse(localStorage.getItem(saveKey));
} catch { /* The map still works without browser storage. */ }

const walk = readWalk(saved?.walk, saved?.version);
const seen = new Set(Array.isArray(saved?.seen) ? saved.seen.filter(key => typeof key === 'string') : []);
const notes = {};
if (saved?.notes && typeof saved.notes === 'object') {
  for (const [index, value] of Object.entries(saved.notes)) {
    if (/^\d+$/.test(index) && typeof value === 'string') notes[index] = value;
  }
}
const current = () => walk.path.at(-1);
const scene = () => current() && locationOf(current());

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      version: MAP_VERSION, onMap: !world.hidden, notes, seen: [...seen],
      walk: { path: walk.path, visited: [...walk.visited] },
    }));
    return true;
  } catch { notify(t('浏览器未能保存进度，本次仍可继续漫游')); }
}

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 2400);
}

const closeups = {
  cove0: 'ivy', hall0: 'candles', tower0: 'eyepiece',
};
const descriptions = {
  eyepiece: '黄铜目镜中间，一团蓝白色的星光正在慢慢分开。',
  handle: '绿梨消失了，画里伸出一只绿色门把手。',
  ivy: '一滴水悬在常春藤叶尖，藤帘背后透着月光。',
  candles: '仰头望去，一支漂浮的蜡烛映在星空下，连烛底都看得一清二楚。',
};
const portraits = { lake: 'lake-tall', hall: 'hall-tall', entrance: 'entrance-tall' };
const scenery = sceneLight($('motes'), reduce);
const css = getComputedStyle(story);
const duration = token => parseFloat(css.getPropertyValue('--t-' + token));
let loading, preloadTask, aimingTimer, transition;
const variant = name => tall.matches && portraits[name] || name;
const hasSights = key => !walks[key].hideSights;

function newPicture(name) {
  const picture = document.createElement('picture');
  picture.className = 'painting';
  picture.dataset.art = name;
  if (portraits[name]) {
    const portrait = document.createElement('source');
    portrait.media = tall.media;
    portrait.srcset = source(portraits[name]);
    picture.append(portrait);
  }
  const image = new Image();
  image.alt = '';
  picture.append(image);
  image.src = source(name);
  return picture;
}

// Only warm up the exits from the current scene.
function preload(key) {
  clearTimeout(preloadTask);
  if (document.hidden || navigator.connection?.saveData) return;
  preloadTask = setTimeout(() => {
    const next = walks[key].paths.map(route => artOf(route.to));
    for (const name of next) {
      if (variant(name) === variant(art)) continue;
      const img = new Image();
      img.fetchPriority = 'low';
      img.src = source(variant(name));
    }
  }, duration('nav'));
}

function cancelPending() {
  ++pending;
  clearTimeout(loading);
  story.removeAttribute('aria-busy');
  delete story.dataset.busy;
  world.removeAttribute('aria-busy');
  clearTimeout(noticeTimer);
  $('notice').replaceChildren();
}

function showPicture(picture, animate, step) {
  const last = stage.lastElementChild;
  // Bound the number of large layers during rapid travel.
  transition?.finish();
  for (const child of Array.from(stage.children)) if (child !== last) child.remove();
  stage.append(picture);
  picture.querySelector('img').onload = position;
  if (!last) return;
  last.setAttribute('aria-hidden', 'true');
  if (animate && !reduce.matches) {
    if (step) {
      const amount = step.back ? .92 : 1.16;
      last.style.transformOrigin = '0 0';
      last.animate([
        { transform: last.style.transform },
        { transform: `translate(${step.x * (1 - amount)}px,${step.y * (1 - amount)}px) scale(${amount}) ${last.style.transform}` },
      ], { duration: duration('look'), easing: css.getPropertyValue('--ease-nav'), fill: 'forwards' });
    }
    transition = picture.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: duration('look'), easing: css.getPropertyValue('--ease-nav') });
    transition.onfinish = () => last.remove();
  } else last.remove();
}

function restoreError(key) {
  const box = $('notice');
  const retry = document.createElement('button');
  retry.textContent = t('重新载入');
  retry.onclick = () => go(key, { initial: true });
  const browse = document.createElement('button');
  browse.textContent = t('地图');
  browse.onclick = () => showMap(true);
  box.replaceChildren(t('插画载入失败，已保留进度。'), retry, browse);
  retry.focus();
}

// Only commit a visit once its illustration has decoded. A new choice
// supersedes a pending journey, including one started on the map.
async function go(key, { initial = false, detail = null, step = null } = {}) {
  cancelPending();
  const token = pending;
  const id = locationOf(key);
  const fromMap = !world.hidden;
  const name = closeups[id + detail] ?? artOf(key);
  const changed = name !== art;
  const previous = observation;
  const keyboard = document.activeElement?.matches('button:focus-visible');
  const origin = document.activeElement;
  if (changed) {
    const picture = newPicture(name);
    (fromMap ? world : story).setAttribute('aria-busy', 'true');
    loading = setTimeout(() => {
      story.dataset.busy = '';
      $('notice').textContent = t('正在载入插画…');
    }, duration('nav'));
    try {
      const img = picture.querySelector('img');
      // A rotation can switch <picture> sources and abort a healthy decode.
      // Only retry if the chosen artwork changed while we were waiting.
      const requested = variant(name);
      try {
        await img.decode();
      } catch (error) {
        if (requested === variant(name) || token !== pending) throw error;
        await new Promise(requestAnimationFrame);
        await img.decode();
      }
    } catch {
      if (token !== pending) return;
      cancelPending();
      if (initial) return restoreError(key);
      notify(t('插画未能载入，请再试一次'));
      return;
    }
    if (token !== pending) return;
    cancelPending();
    showPicture(picture, !initial && !fromMap, step);
  }
  const returning = previous !== null && key === current();
  visit(walk, key);
  if (!returning && detail === null && (changed || previous !== null)) {
    focus = walks[key].focus ?? places[id].focus ?? 50;
  }
  observation = detail;
  if (detail !== null) seen.add(id + detail);
  art = name;
  story.hidden = false;
  if (fromMap) hideMap();
  story.dataset.scene = id;
  story.dataset.page = key;
  story.toggleAttribute('data-observing', detail !== null);
  setLocationText();
  ambience.setScene(places[id].ambience ?? id);
  if (!initial) ambience.cue(detail !== null ? 'observe' : returning ? '' : step?.sound ?? key);
  save();
  if (initial && requestedStop) {
    const url = new URL(location.href);
    url.searchParams.delete('place');
    history.replaceState(history.state, '', url);
  }
  read(!initial && !fromMap, keyboard && (fromMap || origin === document.activeElement), !changed && (returning || detail !== null));
  if (detail === null) preload(key);
  if (initial && location.hash === '#map') openSharedMap();
}

// Resolve labels only after the illustration is ready: the reader may have
// selected another language during the journey.
function setLocationText() {
  const place = places[scene()];
  $('place').textContent = place.name;
  const count = countVisited(walk.visited);
  $('map-total').textContent = `${count}/${destinations.length}`;
  $('map').setAttribute('aria-label', t('地图，已到访 {0} / {1}', count, destinations.length));
  $('english').textContent = place.en;
  story.classList.toggle('day', Boolean(place.day));
  document.title = t('霍格沃茨漫游记 · {0}', place.name);
  stage.lastElementChild.querySelector('img').alt =
    t(descriptions[art] ?? walks[current()].alt ?? place.alt);
}

function read(animate, keyboard, moveCamera = false, preserveScope = false) {
  const key = current();
  const id = scene();
  const title = t(walks[key].title ?? '');
  const sights = places[id].sights;
  const detail = sights[observation];
  const back = $('backtrack');
  back.hidden = walk.path.length < 2 || !!detail;
  if (!back.hidden) {
    const previous = places[locationOf(walk.path.at(-2))];
    back.title = back.querySelector('span').textContent = t('返回{0}', previous.name);
  }
  $('caption').textContent = detail ? detail[0] : title;
  $('caption').parentElement.hidden = !detail && !title;
  const inScene = !detail;
  $('ways').hidden = !inScene;
  renderWays($('ways'), inScene ? key : null, travel);
  $('choices').hidden = inScene;
  const copy = detail ? detail[3] : t(storyLine(key, seen, walk.visited));
  $('lines').replaceChildren(...copy.split('\n').map(line => {
    const span = document.createElement('span');
    span.textContent = line;
    return span;
  }));
  const scope = art === 'eyepiece';
  story.toggleAttribute('data-scope', scope);
  $('lens').hidden = $('finder').hidden = !scope;
  if (scope && !preserveScope) {
    aim = { x: .5, y: .46 };
    $('focal').value = 10;
  }
  if (scope) tuneScope();
  story.toggleAttribute('data-pear', key === 'pear');
  $('choices').replaceChildren();
  const actions = detail ? [[t('退后一步'), key]] : [];
  if (id === 'pear' && observation === 0) actions.unshift([t('挠一挠绿梨'), 'handle']);
  for (const [caption, next] of actions) {
    const button = document.createElement('button');
    button.innerHTML = `<span class="trim" aria-hidden="true"></span>${caption}<svg class="icon next" aria-hidden="true"><use href="#i-next"/></svg>`;
    button.onclick = event => {
      if (event.detail > 1) return;
      go(next);
    };
    $('choices').append(button);
  }
  $('sights').replaceChildren();
  if (!detail && hasSights(key)) {
    sights.forEach(([title], index) => {
      const button = document.createElement('button');
      button.className = 'sight' + (seen.has(id + index) ? ' seen' : '');
      button.innerHTML = icon('star') + `<span>${title}</span>`;
      button.setAttribute('aria-label', t('观察{0}', title));
      button.onclick = () => observe(index);
      if (key === 'pear' && index === 0) {
        button.setAttribute('aria-label', t('观察绿梨，或在梨上来回轻挠'));
        button.onpointerdown = beginTickle;
      }
      $('sights').append(button);
    });
  }
  position(moveCamera);
  if (animate && !reduce.matches) {
    $('page').getAnimations().forEach(animation => animation.cancel());
    $('page').animate([{ opacity: .2, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
      { duration: duration('base'), easing: css.getPropertyValue('--ease-out') });
  }
  if (keyboard && scope) $('focal').focus({ preventScroll: true });
  else if (keyboard) ($('choices').firstElementChild ?? $('ways').firstElementChild ??
    $('sights').firstElementChild ?? $('map')).focus({ preventScroll: true });
}

function travel(route, button) {
  const rect = button.getBoundingClientRect();
  go(route.to, { step: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, sound: route.sound } });
}

function backtrack() {
  if (walk.path.length > 1) go(walk.path.at(-2), {
    step: { x: story.clientWidth / 2, y: story.clientHeight / 2, sound: 'walk', back: true },
  });
}

$('backtrack').onclick = backtrack;

function observe(index) {
  go(current(), { detail: index });
}

function coordinates(index) {
  const [, x, y, , verticalX, verticalY] = places[scene()].sights[index];
  if (current() === 'turn') return index ? [34, 45] : [87, 34];
  if (tall.matches) {
    if (verticalX) return [verticalX, verticalY];
    if (art === 'hall') return index ? [52, 13] : [32, 23];
    if (art === 'entrance') return index ? [84, 46] : [40, 54];
  }
  return [x, y];
}

function dimensions() {
  const img = stage.lastElementChild.querySelector('img');
  const ratio = img.naturalWidth / img.naturalHeight || 16 / 9;
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  // Leave space on both sides of the resting frame for a look around.
  const zoom = !tall.matches && !reduce.matches ? 1.08 : 1;
  return { w, h, width: Math.max(w, h * ratio) * zoom, height: Math.max(h, w / ratio) * zoom };
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function position(animate = false) {
  if (!art) return;
  const { w, h, width, height } = dimensions();
  const painting = stage.lastElementChild;
  const top = story.querySelector('header').offsetHeight;
  const bottom = $('reading').offsetTop;
  if (art === 'eyepiece') {
    const size = Math.min(w - 44, Math.max(86, bottom - top - 45));
    const mid = (top + bottom) / 2;
    $('lens').style.top = mid + 'px';
    $('lens').style.width = size + 'px';
    const imageHeight = size * 1.6;
    const imageWidth = imageHeight * width / height;
    const x = w / 2 - aim.x * imageWidth;
    const y = mid - aim.y * imageHeight;
    painting.style.width = imageWidth + 'px';
    painting.style.height = imageHeight + 'px';
    painting.style.transform = `translate3d(${x}px,${y}px,0)`;
    view = { width: imageWidth, height: imageHeight, x, y, w, h };
    scenery.pause(true);
    return;
  }
  scenery.pause(panel.open || !world.hidden);
  const atDetail = observation !== null;
  const looking = atDetail && art === artOf(current());
  const center = atDetail && !looking ? 50 : focus;
  const horizon = portraits[art] ? 4 : 35;
  let x = (w - width) * center / 100;
  let y = (h - height) * horizon / 100;
  const scale = looking ? (w > 760 ? 1.48 : 1.24) : 1;
  if (looking) {
    const [cx, cy] = coordinates(observation);
    x = clamp(w / 2 - width * scale * cx / 100, w - width * scale, 0);
    y = clamp((top + bottom) / 2 - height * scale * cy / 100, h - height * scale, 0);
  }
  const moving = animate === true && !reduce.matches;
  stage.classList.toggle('pannable', !atDetail && width - w > 2);
  painting.classList.toggle('camera', moving || story.hasAttribute('data-aiming'));
  // Pan the full-sized image rather than moving the pixels inside a clipped
  // element. Only the transform changes during a drag or focus transition.
  painting.style.width = width + 'px';
  painting.style.height = height + 'px';
  painting.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
  if (moving) {
    clearTimeout(aimingTimer);
    story.dataset.aiming = '';
    aimingTimer = setTimeout(() => { delete story.dataset.aiming; }, duration('look'));
  }
  scenery.project({ name: variant(art), w, h, x, y,
    width: width * scale, height: height * scale });
  view = { x, y, width, height, w, h, top, bottom, tall: tall.matches };
  const pins = Array.from($('sights').children, (button, index) => {
    const [cx, cy] = coordinates(index);
    const px = x + width * cx / 100;
    const py = y + height * cy / 100;
    const atEdge = px < 25 || px > w - 25;
    return { button, index, x: px, y: py, atEdge };
  });
  const anchor = pins.find(pin => !pin.atEdge);
  const placePin = !atDetail ? arrange($('ways'), current(), view, anchor) : null;
  let previous;
  for (const { index, button, x: px, y: py, atEdge } of pins) {
    button.classList.toggle('offscreen', atEdge);
    button.classList.toggle('right', px > w / 2);
    let left = clamp(px, 25, w - 25);
    let pyVisible = clamp(py, top + 24, bottom - 24);
    if (previous && Math.abs(left - previous.x) < 50 && Math.abs(pyVisible - previous.y) < 50) {
      pyVisible = previous.y + 54 < bottom - 22 ? previous.y + 54 : previous.y - 54;
    }
    if (placePin) {
      const point = placePin(left, pyVisible, index);
      button.hidden = !point;
      if (!point) continue;
      left = point.cx;
      pyVisible = point.cy;
    }
    previous = { x: left, y: pyVisible };
    button.classList.toggle('above', pyVisible > bottom - 58);
    button.querySelector('use').setAttribute('href', atEdge ? '#i-back' : '#i-star');
    button.style.setProperty('--tip-shift', clamp(left, 84, w - 84) - left + 'px');
    button.style.left = left + 'px';
    button.style.top = pyVisible + 'px';
  }
}

// Focus and pointing are independent of the crop we return to on the tower.
let aim;
function tuneScope() {
  const blur = Math.max(0, Math.abs($('focal').valueAsNumber - 55) - 6);
  const caption = blur ? t('转动调焦环，试着分清那团白光。') : t('一团光散成了好几颗星。拖动镜筒，再找找看。');
  if ($('lines').textContent !== caption) $('lines').textContent = caption;
  $('focal').setAttribute('aria-valuetext', blur ? t('尚未对焦') : t('星光清晰'));
  stage.lastElementChild.querySelector('img').style.filter = blur ? `blur(${blur / 9}px) brightness(1.6)` : '';
}
$('focal').oninput = tuneScope;

// Reverse direction on the pear to tickle it. A tap or the keyboard offers
// the same action from the observation, without requiring a precise gesture.
function beginTickle(event) {
  if (!event.isPrimary || event.button !== 0 || current() !== 'pear') return;
  const target = event.currentTarget;
  target.setPointerCapture(event.pointerId);
  const start = event.clientX;
  let furthest = 0;
  function end() {
    target.removeEventListener('pointermove', tickle);
    target.removeEventListener('lostpointercapture', end);
  }
  function tickle(move) {
    if (move.pointerId !== event.pointerId || current() !== 'pear' || panel.open || !world.hidden) return;
    const distance = move.clientX - start;
    if (Math.abs(furthest) >= 12 && Math.sign(furthest) * (furthest - distance) > 12) {
      end();
      dragged = true;
      seen.add('pear0');
      go('handle');
      return;
    }
    if (Math.abs(distance) > Math.abs(furthest)) furthest = distance;
  }
  target.addEventListener('pointermove', tickle);
  target.addEventListener('lostpointercapture', end);
}

let drag, dragged = false;
for (const surface of [stage, $('restore')]) {
  surface.onpointerdown = event => {
    dragged = false;
    if (event.button || !event.isPrimary) return;
    if (art === 'eyepiece') {
      drag = { x: event.clientX, y: event.clientY, aim: { ...aim } };
      surface.setPointerCapture(event.pointerId);
      return;
    }
    if (surface === stage && current() === 'pear' &&
        Math.abs(event.clientX - view.x - view.width * .58) < view.width * .065 &&
        Math.abs(event.clientY - view.y - view.height * .4) < view.height * .15) {
      beginTickle(event);
      return;
    }
    if (observation !== null) return;
    const { width, w } = dimensions();
    if (width - w < 2) return;
    drag = { start: event.clientX, focus, overflow: width - w };
    surface.setPointerCapture(event.pointerId);
  };
  surface.onpointermove = event => {
    if (!drag || !surface.hasPointerCapture(event.pointerId)) return;
    if (drag.aim) {
      if (art !== 'eyepiece') return;
      aim.x = clamp(drag.aim.x - (event.clientX - drag.x) / view.width, .18, .82);
      aim.y = clamp(drag.aim.y - (event.clientY - drag.y) / view.height, .315, .685);
      dragged = Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 4;
      position();
      return;
    }
    const delta = event.clientX - drag.start;
    if (Math.abs(delta) < 4 && !dragged) return;
    if (!dragged) {
      clearTimeout(aimingTimer);
      delete story.dataset.aiming;
    }
    dragged = true;
    focus = clamp(drag.focus - delta * 100 / drag.overflow, 0, 100);
    position();
  };
  surface.onpointercancel = surface.onlostpointercapture = () => { drag = null; };
}
stage.onclick = event => {
  if (observation !== null || dragged || !view || event.detail > 1) return;
  const route = routeAt(current(), view, event.clientX, event.clientY);
  if (route) return travel(route, $('ways').querySelector(`[data-to="${route.to}"]`));
  if (current() === 'pear' && Math.abs(event.clientX - view.x - view.width * .58) < view.width * .065 &&
      Math.abs(event.clientY - view.y - view.height * .4) < view.height * .15) observe(0);
};

const resize = new ResizeObserver(() => position());
resize.observe(story);
resize.observe($('reading'));

function openPanel(type, title, markup) {
  cancelPending();
  $('panel-title').textContent = title;
  contents.innerHTML = markup;
  contents.scrollTop = 0;
  panel.className = type;
  scenery.pause(true);
  story.dataset.paused = '';
  panel.showModal();
}

panel.onclose = () => {
  if (panel.open) return;
  if (world.hidden) delete story.dataset.paused;
  scenery.pause(!world.hidden || art === 'eyepiece');
};

function showDirectory(filter = 'all') {
  openDirectory({ openPanel, contents, icon, places, visited: walk.visited, here: scene(), filter, onMap: !world.hidden });
}
$('lookup').onclick = $('find').onclick = () => showDirectory();
$('footsteps').onclick = () => showDirectory('visited');

const map = createMap({ walk, enter, cancelPending });

function showMap(overview = false) {
  cancelPending();
  clearTimeout(preloadTask);
  scenery.pause(true);
  story.inert = true;
  story.dataset.paused = '';
  $('map-tools').append($('utilities'));
  world.hidden = world.inert = false;
  document.title = t('霍格沃茨地图');
  map.show(places, scene(), overview);
  if (art) ($('map-place').hidden ? $('find') : $('enter')).focus({ preventScroll: true });
  if (save() && saved && saved.version !== MAP_VERSION) {
    notify(t('地图已更新至 v{0}。旧路线已重置，足迹已保留。', MAP_VERSION));
    saved = null;
  }
}

function hideMap() {
  world.inert = world.hidden = true;
  story.querySelector('nav').append($('utilities'));
  story.inert = false;
  delete story.dataset.paused;
}

function enter(key) {
  if (key !== scene()) return go(key);
  if (!art) return go(current());
  cancelPending();
  hideMap();
  setLocationText();
  position();
  save();
  $('map').focus({ preventScroll: true });
}
$('map').onclick = () => showMap();
$('resume').onclick = () => enter(scene());

$('journal').onclick = () => {
  const place = places[scene()];
  const atlas = byKey.get(scene());
  const list = place.sights.map(([title], index) =>
    `<button class="visit ${seen.has(scene() + index) ? 'seen' : ''}" data-observe="${index}">
      ${icon('star')}<span>${title}</span>${seen.has(scene() + index) ? t('重温') : t('观察')}
    </button>`).join('');
  openPanel('journal', t('漫游手记 · {0}', place.name), `
    <h3>${place.chapter ?? atlas.floor}</h3><p>${place.book ?? atlas.summary}</p>
    <h3>${t(place.note ? '画面与原著' : '地点手记')}</h3><p>${place.note ?? atlas.note}</p>
    ${atlas ? `<a class="atlas-stop" href="atlas.html?place=${atlas.id}">${icon('map')}${t('在图谱中查看')}${icon('next')}</a>` : ''}
    ${!hasSights(current()) ? '' : `<h3>${t('此处的细节')}</h3>` + list}
    <small>${t('点击星光细看，拖动画面环顾四周。按 M 打开地图，按数字键选路，按 ← 返回。路标会略过途中的楼层与时间。')}</small>`);
  if (Object.keys(notes).length) {
    const archive = document.createElement('details');
    archive.innerHTML = `<summary>${t('旧版附言')}</summary>`;
    for (const value of Object.values(notes)) {
      const line = document.createElement('p');
      line.textContent = value;
      archive.append(line);
    }
    contents.append(archive);
  }
};

contents.onclick = event => {
  const btn = event.target.closest('button');
  if (!btn) return;
  const { go: key, observe: index, place } = btn.dataset;
  panel.close();
  if (index !== undefined) observe(Number(index));
  else if (!world.hidden && place) map.locate(byId.get(place).key);
  else if (key) enter(key);
};
$('close').onclick = () => panel.close();
function outside(event) {
  const rect = panel.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom;
}
let fromBackdrop;
panel.onpointerdown = event => { fromBackdrop = event.button === 0 && outside(event); };
panel.onpointercancel = () => { fromBackdrop = false; };
panel.onpointerup = event => {
  if (fromBackdrop && outside(event)) panel.close();
  fromBackdrop = false;
};

function toggleUI() {
  cancelPending();
  const quiet = story.classList.toggle('quiet');
  for (const el of story.querySelectorAll('header, footer, #reading, #sights, #ways')) el.inert = quiet;
  $('restore').hidden = !quiet;
  if (quiet) notify(t('轻触画面即可返回'));
  else $('notice').textContent = '';
}
$('hide').onclick = toggleUI;
$('restore').onclick = event => { if (!dragged || event.detail === 0) toggleUI(); };

function control(id, label, symbol) {
  const button = $(id);
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = icon(symbol);
}
$('sound').onclick = async () => {
  const wanted = $('sound').getAttribute('aria-pressed') !== 'true';
  $('sound').disabled = true;
  try {
    const on = await ambience.setEnabled(wanted);
    $('sound').setAttribute('aria-pressed', String(on));
    control('sound', on ? t('关闭环境声') : t('开启环境声'), on ? 'sound' : 'mute');
    if (wanted && !on) notify(t('当前浏览器无法播放环境声'));
  } finally {
    $('sound').disabled = false;
  }
};
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { notify(t('当前窗口无法切换全屏')); }
};
document.onfullscreenchange = () => {
  const full = Boolean(document.fullscreenElement);
  control('full', full ? t('退出全屏') : t('全屏'), full ? 'shrink' : 'full');
};

document.addEventListener('keydown', event => {
  if (panel.open || event.target.matches('select') || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  if (event.target === $('focal') && event.key !== 'Escape') return;
  if (event.repeat) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    return;
  }
  const key = event.key;
  if (key === 'Escape' && document.querySelector('[aria-busy="true"]')) {
    if (!art && world.hidden) return showMap(true);
    return cancelPending();
  }
  if (!world.hidden) {
    if (scene() && (key.toLowerCase() === 'm' || key === 'Escape')) return enter(scene());
    if (key.toLowerCase() === 'm') return $('map-place').hidden ? enter('lake') : $('enter').click();
    return map.keydown(event);
  }
  if (!art) return;
  const hidden = story.classList.contains('quiet');
  if (key.toLowerCase() === 'h' || (hidden && key === 'Escape')) return toggleUI();
  if (hidden) return;
  if (key.toLowerCase() === 'm') return showMap();
  if (observation !== null && (key === 'Escape' || key === 'ArrowLeft')) return go(current());
  if (art === 'eyepiece' && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) {
    event.preventDefault();
    aim.x = clamp(aim.x + (key === 'ArrowRight' ? .05 : key === 'ArrowLeft' ? -.05 : 0), .18, .82);
    aim.y = clamp(aim.y + (key === 'ArrowDown' ? .05 : key === 'ArrowUp' ? -.05 : 0), .315, .685);
    position();
    return;
  }
  if (observation === null) {
    if (key === 'ArrowLeft') return backtrack();
    const routes = $('ways').children;
    if (/^[123]$/.test(key)) routes[Number(key) - 1]?.click();
    if (key === 'ArrowRight' || (key === ' ' && !event.target.closest('button'))) {
      event.preventDefault();
      if (routes.length === 1) routes[0].click();
      else (routes[0] ?? $('sights').firstElementChild)?.focus();
    }
    return;
  }
  const actions = $('choices').children;
  if (key === '1' || key === '2') actions[Number(key) - 1]?.click();
  if ((key === ' ' && !event.target.closest('button')) || key === 'ArrowRight') {
    event.preventDefault();
    if (actions.length === 1) actions[0].click();
    else actions[0].focus();
  }
});

reduce.addEventListener('change', () => {
  if (reduce.matches) {
    transition?.finish();
    $('page').getAnimations().forEach(animation => animation.cancel());
    clearTimeout(aimingTimer);
    delete story.dataset.aiming;
  }
  position();
});
installLanguages(() => {
  places = localize(sourcePlaces);
  $('notice').textContent = story.hasAttribute('data-busy') ? t('正在载入插画…') : '';
  const on = $('sound').getAttribute('aria-pressed') === 'true';
  control('sound', t(on ? '关闭环境声' : '开启环境声'), on ? 'sound' : 'mute');
  document.onfullscreenchange();
  if (art) {
    setLocationText();
    read(false, false, false, true);
  }
  if (!world.hidden) {
    document.title = t('霍格沃茨地图');
    map.translate(places);
  }
});

function openSharedMap() {
  if (location.hash !== '#map') return;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (panel.open) panel.close();
  if (story.classList.contains('quiet')) toggleUI();
  showMap(true);
}
window.addEventListener('hashchange', openSharedMap);
if (requestedStop) go(arrival(requestedStop.key, walk.visited), { initial: true });
else if (location.hash === '#map') openSharedMap();
else if (current() && !saved?.onMap) go(current(), { initial: true });
else showMap(!current());
