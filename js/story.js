import { t, localize, register, installLanguages } from './i18n.js';
import { story as englishStory } from '../data/locales/en-story.js';
import { ui } from '../data/locales/en-ui.js';
import { exploration } from '../data/locales/en-exploration.js';
import { scenes } from '../data/exploration.js';
import { arrival, byId, byKey, countVisited, destinations } from './destinations.js';
import { openDirectory } from './directory.js';
import { walks, secretPlaces } from '../data/walk.js';
import { arrange, artOf, locationOf, readWalk, renderWays, routeAt, storyLine } from './walk.js';
import { sceneLight } from './scenery.js';
import { entries, pages as sourcePages, places as storyPlaces } from '../data/story.js';
import { createAmbience } from './ambience.js';

const $ = id => document.getElementById(id);
register(englishStory, exploration, ui);
const sourcePlaces = { ...storyPlaces, ...secretPlaces, ...scenes };
let places = localize(sourcePlaces);
let pages = localize(sourcePages);
let walking = true;
let walk;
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
let trail = ['lake'];
let future = [];
let notes = {};
const drafts = new Map();
const validPage = id => typeof id === 'string' && Object.hasOwn(pages, id);
const sentAlready = () => trail.lastIndexOf('sent') > trail.lastIndexOf('lake');
const seen = new Set();
let observation = null;
let focus = 47;
let art = '';
let pending = 0;
let noticeTimer;

try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (Array.isArray(saved?.trail) && saved.trail.length &&
      saved.trail.every(validPage)) {
    trail = saved.trail;
    if (saved.walk) walk = readWalk(saved.walk);
    walking = saved.walking !== false;
    if (Array.isArray(saved.future) && saved.future.every(validPage)) future = saved.future;
    for (const [index, value] of Object.entries(saved.notes ?? {})) {
      if (/^\d+$/.test(index) && typeof value === 'string') notes[index] = value.slice(0, 80);
    }
    if (Array.isArray(saved.seen)) saved.seen.forEach(key => seen.add(key));
  }
} catch { /* Reading remains available if the browser blocks storage. */ }

// Entering from the atlas for the first time shouldn't create a visit to
// the lake, nor a back button pointing at a scene the reader never saw.
walk ??= readWalk(requestedStop ? { path: [arrival(requestedStop.key, new Set())] } : null);

const current = () => walking ? walk.path.at(-1) : trail.at(-1);
const scene = () => walking ? locationOf(current()) : pages[current()][0];
const visited = id => trail.some(key => pages[key][0] === id);

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      trail, future, notes, seen: [...seen], walking,
      walk: { path: walk.path, visited: [...walk.visited] },
    }));
  } catch { notify(t('浏览器未能保存进度，本次仍可继续阅读')); }
}

function notify(message) {
  clearTimeout(noticeTimer);
  $('notice').textContent = message;
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 2400);
}

function letter(history) {
  if (history.at(-1) === 'keepsake') history = history.slice(0, history.lastIndexOf('sent'));
  const note = notes[history.length - 1];
  const sinceLake = history.slice(Math.max(0, history.lastIndexOf('lake')));
  const first = sinceLake.includes('light') ? '“城堡里亮着那么多灯，从很远的地方就看得见。'
    : sinceLake.includes('water') ? '“那晚，船头把湖里的城堡劈成两半，它又自己合上了。'
    : '“你们好！我在霍格沃茨已经认得好几条路了。';
  const last = sinceLake.findLast(id => ['kitchen', 'ink', 'stairs', 'sky', 'tower', 'hall'].includes(id));
  const visit = sinceLake.findLast(id => id === 'ink' || id === 'kitchen') ?? last;
  const detail = {
    kitchen: '这里有一只怕痒的梨。你们猜，它笑起来会变成什么？',
    ink: '这里的楼梯比我们镇上的街还多。幸好迷路也挺好玩。',
    stairs: '挂在墙上的画会给你指路，有时还会跟你问路。',
    sky: '吃晚饭的时候，连杯子里都盛着星星。',
    hall: '抬头就能望见星星，哪怕坐在屋里吃晚饭。',
    tower: '昨晚我们在最高的塔上看星星。风差点把星图卷走了。',
  };
  const ending = sinceLake.includes('lakeAbove')
    ? '昨晚从塔顶看，来时的湖只有我一根手指那么宽。”'
    : '我很好。等我回家，再慢慢讲给你们听。”';
  const body = [first, detail[visit], ending].filter(Boolean).map(line => t(line)).join('\n');
  return note ? body.slice(0, -1) + '\n' + note + '”' : body;
}

const closeups = {
  cove0: 'ivy', hall0: 'candles', tower0: 'eyepiece',
};
const specialArt = {
  approach: 'approach', light: 'approach', water: 'reflection', sky: 'goblet',
  handle: 'handle', sent: 'sent', perch: 'sent', keepsake: 'sent',
};
const descriptions = {
  eyepiece: '黄铜目镜中间，一团蓝白色的星光正在慢慢分开。',
  handle: '绿梨消失了，画里伸出一只绿色门把手。',
  sent: '栖木空了，送信的猫头鹰已经飞到窗外的晨光里。',
  reflection: '船边倒映着一座颠倒的城堡，波纹将灯火揉成碎金。',
  goblet: '金色高脚杯中倒映着浮烛和整片星空。',
  ivy: '一滴水悬在常春藤叶尖，藤帘背后透着月光。',
  candles: '仰头望去，一支漂浮的蜡烛映在星空下，连烛底都看得一清二楚。',
};
const portraits = { lake: 'lake-tall', approach: 'lake-tall', hall: 'hall-tall', entrance: 'entrance-tall' };
const scenery = sceneLight($('motes'), reduce);
const css = getComputedStyle(story);
const duration = token => parseFloat(css.getPropertyValue('--t-' + token));
let loading, preloadTask, aimingTimer, transition;
const pictureFor = (key, free = walking) => free ? artOf(key) : specialArt[key] ?? pages[key][0];
const variant = name => tall.matches && portraits[name] || name;
const hasSights = key => walking ? !walks[key].hideSights : !['sent','perch','keepsake','letter','handle','water','sky'].includes(key);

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

// Only warm up the next decision, never the entire book.
function preload(key) {
  clearTimeout(preloadTask);
  if (document.hidden || navigator.connection?.saveData) return;
  preloadTask = setTimeout(() => {
    const next = new Set(walking ? walks[key].paths.map(route => artOf(route.to))
      : pages[key].slice(3).map(([, to]) => to).filter(validPage).map(to => pictureFor(to, false)));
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
  if (!art) return;
  clearTimeout(noticeTimer);
  $('notice').replaceChildren();
}

function showPicture(picture, animate, step) {
  const last = stage.lastElementChild;
  // Bound the number of large layers even when the user flips pages rapidly.
  transition?.finish();
  for (const child of Array.from(stage.children)) if (child !== last) child.remove();
  stage.append(picture);
  picture.querySelector('img').onload = position;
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

function restoreError(key, free) {
  const box = $('notice');
  const retry = document.createElement('button');
  retry.textContent = t('重新载入');
  retry.onclick = () => go(key, { initial: true, retry: true, free });
  box.replaceChildren(t('插画载入失败，已保留进度。'), retry);
  retry.focus();
}

// Page, illustration, sound and saved position commit together after decode.
// Opening a notebook, changing direction or selecting another sight supersedes
// an in-flight request. A detail never creates a new entry in the reading log.
async function go(key, { rewind, initial = false, detail = null, resume = false, retry = false, free = walking, step = null } = {}) {
  if (key === 'write') return writeNote();
  cancelPending();
  const token = pending;
  const id = free ? locationOf(key) : pages[key][0];
  const name = closeups[id + detail] ?? pictureFor(key, free);
  const changed = name !== art;
  const previous = observation;
  const keyboard = document.activeElement?.matches('button:focus-visible');
  const origin = document.activeElement;
  if (initial) {
    story.dataset.boot = '';
    $('notice').textContent = '';
  }
  if (changed) {
    const picture = initial && !retry && name === 'lake' ? stage.lastElementChild : newPicture(name);
    story.setAttribute('aria-busy', 'true');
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
      if (initial) return restoreError(key, free);
      notify(t('插画未能载入，请再试一次'));
      return;
    }
    if (token !== pending) return;
    clearTimeout(loading);
    delete story.dataset.busy;
    $('notice').replaceChildren();
    story.removeAttribute('aria-busy');
    if (picture !== stage.lastElementChild) showPicture(picture, !initial, step);
    else picture.querySelector('img').onload = position;
  }
  const switching = free !== walking;
  const returning = !switching && previous !== null && key === current();
  walking = free;
  if (walking) {
    if (step?.back && walk.path.length > 1) walk.path.pop();
    else if (walk.path.at(-1) !== key) walk.path.push(key);
    walk.visited.add(id);
  } else if (resume) {
    trail = trail.concat(future);
    future = [];
  } else if (rewind !== undefined) {
    future = trail.slice(rewind + 1).concat(future);
    trail.length = rewind + 1;
  } else if (!initial && current() !== key) {
    if (future[0] === key) future.shift();
    else {
      future = [];
      drafts.clear();
      for (const index of Object.keys(notes)) if (+index >= trail.length) delete notes[index];
    }
    trail.push(key);
  }
  if (!returning && detail === null && (changed || previous !== null || switching)) {
    focus = name === 'sent' ? 62 : (walking ? walks[key].focus : null) ?? places[id].focus ?? 50;
  }
  observation = detail;
  if (detail !== null) seen.add(id + detail);
  art = name;
  delete story.dataset.boot;
  story.toggleAttribute('data-walking', walking);
  story.dataset.scene = id;
  story.dataset.page = key;
  story.toggleAttribute('data-observing', detail !== null);
  setLocationText();
  ambience.setScene(places[id].ambience ?? id);
  if (!initial) ambience.cue(detail !== null ? 'observe' : returning || rewind !== undefined || switching ? '' : step?.sound ?? key);
  save();
  if (initial && requestedStop) {
    const url = new URL(location.href);
    url.searchParams.delete('place');
    history.replaceState(history.state, '', url);
  }
  read(!initial, keyboard && origin === document.activeElement, !changed && (returning || detail !== null));
  if (detail === null) preload(key);
  if (initial) openSharedMap();
}

// Resolve labels only after the illustration is ready: the reader may have
// selected another language during the journey.
function setLocationText() {
  const place = places[scene()];
  $('place').textContent = place.name;
  const count = countVisited(walk.visited);
  $('map-total').textContent = `${count}/${destinations.length}`;
  $('map').setAttribute('aria-label', walking ? t('地图，已到访 {0} / {1}', count, destinations.length) : t('地图'));
  $('english').textContent = place.en;
  story.classList.toggle('day', Boolean(place.day));
  document.title = t('霍格沃茨漫游记 · {0}', place.name);
  stage.lastElementChild.querySelector('img').alt =
    t(descriptions[art] ?? (walking && walks[current()].alt || place.alt));
}

function read(animate, keyboard, moveCamera = false, preserveScope = false) {
  const key = current();
  const id = scene();
  const [title, text, ...choices] = walking
    ? [t(walks[key].title ?? ''), t(storyLine(key, seen, walk.visited))]
    : pages[key].slice(1);
  const sights = places[id].sights;
  const detail = sights[observation];
  const isLetter = key === 'letter' || key === 'keepsake';
  $('log').hidden = walking;
  $('backtrack').hidden = !walking || walk.path.length < 2 || !!detail;
  $('mode').hidden = false;
  const mode = t(walking ? '家书故事' : '自由探索');
  $('mode').setAttribute('aria-label', mode);
  $('mode').innerHTML = icon(walking ? 'book' : 'compass') + `<span>${mode}</span>`;
  $('caption').textContent = detail ? detail[0] : title;
  $('caption').parentElement.hidden = !detail && !title;
  const inScene = walking && !detail;
  $('ways').hidden = !inScene;
  renderWays($('ways'), inScene ? key : null, travel);
  $('choices').hidden = inScene;
  $('page').classList.toggle('letter', isLetter);
  const copy = detail ? detail[3] : isLetter ? letter(trail) : text;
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
  story.toggleAttribute('data-pear', walking && key === 'pear');
  $('choices').replaceChildren();
  const detailActions = [[walking ? t('退后一步') : t('回到故事'), key]];
  if (id === 'pear' && observation === 0) detailActions.unshift([t('挠一挠绿梨'), 'handle']);
  for (const [label, next] of detail ? detailActions : choices) {
    const button = document.createElement('button');
    const revisit = !walking && next === 'owlery' && sentAlready();
    const caption = revisit ? t('去西塔楼') : label;
    button.innerHTML = `<span class="trim" aria-hidden="true"></span>${caption}<svg class="icon next" aria-hidden="true"><use href="#i-next"/></svg>`;
    button.onclick = event => {
      if (event.detail > 1) return;
      go(revisit ? 'perch' : next);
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
      if (walking && key === 'pear' && index === 0) {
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
    $('sights').firstElementChild ?? $('mode')).focus({ preventScroll: true });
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

$('mode').onclick = () => go(walking ? trail.at(-1) : walk.path.at(-1), { free: !walking });
$('backtrack').onclick = backtrack;

function observe(index) {
  go(current(), { detail: index });
}

function coordinates(index) {
  const [, x, y, , verticalX, verticalY] = places[scene()].sights[index];
  if (walking && current() === 'turn') return index ? [34, 45] : [87, 34];
  if (tall.matches) {
    if (verticalX) return [verticalX, verticalY];
    if (art === 'hall') return index ? [52, 13] : [32, 23];
    if (art === 'entrance') return index ? [84, 46] : [40, 54];
  }
  if (art === 'approach') return index === 0 ? [34, 61] : [78, 35];
  return [x, y];
}

function dimensions() {
  const img = stage.lastElementChild.querySelector('img');
  const ratio = img.naturalWidth / img.naturalHeight || 16 / 9;
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  // Leave space on both sides of the resting frame for a look around.
  const zoom = walking && !tall.matches && !reduce.matches ? 1.08 : 1;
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
  scenery.pause(panel.open);
  const atDetail = observation !== null;
  const looking = atDetail && art === pictureFor(current());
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
  const placePin = walking && !atDetail ? arrange($('ways'), current(), view, anchor) : null;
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
  if (!event.isPrimary || event.button !== 0 || !walking || current() !== 'pear') return;
  const target = event.currentTarget;
  target.setPointerCapture(event.pointerId);
  const start = event.clientX;
  let furthest = 0;
  function end() {
    target.removeEventListener('pointermove', tickle);
    target.removeEventListener('lostpointercapture', end);
  }
  function tickle(move) {
    if (move.pointerId !== event.pointerId || current() !== 'pear' || !walking || panel.open) return;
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
    if (surface === stage && walking && current() === 'pear' &&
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
  if (!walking || observation !== null || dragged || !view || event.detail > 1) return;
  const route = routeAt(current(), view, event.clientX, event.clientY);
  if (route) return travel(route, $('ways').querySelector(`[data-to="${route.to}"]`));
  if (current() === 'pear' && Math.abs(event.clientX - view.x - view.width * .58) < view.width * .065 &&
      Math.abs(event.clientY - view.y - view.height * .4) < view.height * .15) observe(0);
};

const resize = new ResizeObserver(() => position());
resize.observe(story);
resize.observe($('reading'));

function writeNote() {
  const index = trail.length - 1;
  openPanel('note', t('再添几笔'), `<form id="letter-form">
    <label for="postscript"><small>${t('写在家书末尾，只保存在这台设备的浏览器中。')}</small></label>
    <textarea id="postscript" rows="3" maxlength="80" placeholder="${t('还有一件事想告诉你们……')}"></textarea>
    <div class="sign"><span id="remaining"></span><button id="write-note">${t('写进信里')}${icon('next')}</button></div>
  </form>`);
  const field = $('postscript');
  field.value = drafts.get(index) ?? notes[index] ?? '';
  const update = () => {
    drafts.set(index, field.value);
    $('remaining').textContent = field.value.length + ' / ' + field.maxLength;
  };
  field.oninput = update;
  update();
  field.focus();
  $('letter-form').onsubmit = event => {
    event.preventDefault();
    const value = field.value.trim().replace(/\s+/g, ' ');
    if (value) notes[index] = value;
    else delete notes[index];
    drafts.delete(index);
    save();
    panel.close();
    read(true, false);
    $('lines').scrollTop = $('lines').scrollHeight;
    ambience.cue('letter');
  };
}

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
  delete story.dataset.paused;
  scenery.pause(art === 'eyepiece');
};
function showDirectory() {
  openDirectory({
    openPanel, contents, icon, places, visited: walk.visited, here: scene(), fromStory: !walking,
  });
}

$('map').onclick = () => {
  if (walking) return showDirectory();
  const locations = Object.entries(entries).map(([id, key]) => {
    const here = scene() === id;
    if (id === 'owlery' && sentAlready()) key = 'perch';
    if (id === 'entrance' && trail.lastIndexOf('hall') > trail.lastIndexOf('lake')) key = 'explore';
    return `<button data-go="${key}" ${here ? 'aria-current="location"' : ''}>
      ${places[id].name}
      ${here ? icon('star') : visited(id) ? icon('log') : ''}
    </button>`;
  }).join('');
  openPanel('map', t('漫游地图'), `<div class="map-spread">
    <a class="atlas" href="atlas.html"><img src="assets/overview-world-atlas.png" alt="">
      <span>${icon('map')}${t('展开全境图谱')}</span></a>
    <div class="chapters">${locations}
      <button data-go="lake">${t('重读序章')}${icon('back')}</button>
    </div></div>
    <button class="map-all" data-directory>${icon('compass')}${t('自由探索 · 全部地点')}${icon('next')}</button>
    <small>${t('选择地点可直接跳读。全境图谱另收录楼层、路线与书影对照，部分方位为读者推测。')}</small>`);
};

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
    <small>${t('沿途的对白、家书与见闻为原创。点击画面中的星光可细看。画面超出屏幕时，可以左右拖动。')}</small>
    <small>${walking ? t('沿着菱形路标走，也可按数字键选路，← 沿原路返回。路标会略过途中的楼层与时间，不表示两地直接相邻。') : t('空格或 → 翻到下一页，← 返回上页，H 隐藏界面。遇到岔路时，按 1 或 2 选择。')}</small>`);
};

$('log').onclick = () => {
  const resume = future.length ? `<button class="visit" data-resume>${t('回到上次读到的地方')}${icon('next')}</button>` : '';
  openPanel('history', t('旅途回顾'), resume + `<small>${t('选择一段回到当时。做出不同选择后，故事将沿着新路线继续。')}</small>`);
  for (let index = trail.length - 1; index >= 0; index--) {
    const [id, title, text] = pages[trail[index]];
    const row = document.createElement('button');
    row.dataset.rewind = index;
    row.className = 'previous';
    row.innerHTML = `<strong>${places[id].name} · ${title}</strong><span></span>`;
    // The letter may contain the reader's own writing. Treat it purely as text.
    row.lastChild.textContent = text || letter(trail.slice(0, index + 1));
    contents.append(row);
  }
};

contents.onclick = event => {
  const btn = event.target.closest('button');
  if (!btn || btn.form) return;
  if (btn.hasAttribute('data-directory')) return showDirectory();
  const { go: key, observe: index, rewind } = btn.dataset;
  panel.close();
  if (btn.hasAttribute('aria-current')) return;
  if (btn.hasAttribute('data-resume')) go(future.at(-1), { resume: true });
  else if (index !== undefined) observe(Number(index));
  else if (key) go(key, { free: walking || panel.classList.contains('directory') });
  else if (rewind !== undefined) go(trail[rewind], { rewind: Number(rewind) });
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
  if (panel.open || event.target.matches('select') || !art || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  if (event.target === $('focal') && event.key !== 'Escape') return;
  if (event.repeat) {
    if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
    return;
  }
  const key = event.key;
  if (key === 'Escape' && story.hasAttribute('aria-busy')) return cancelPending();
  const hidden = story.classList.contains('quiet');
  if (key.toLowerCase() === 'h' || (hidden && key === 'Escape')) return toggleUI();
  if (hidden) return;
  if (observation !== null && (key === 'Escape' || key === 'ArrowLeft')) return go(current());
  if (art === 'eyepiece' && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)) {
    event.preventDefault();
    aim.x = clamp(aim.x + (key === 'ArrowRight' ? .05 : key === 'ArrowLeft' ? -.05 : 0), .18, .82);
    aim.y = clamp(aim.y + (key === 'ArrowDown' ? .05 : key === 'ArrowUp' ? -.05 : 0), .315, .685);
    position();
    return;
  }
  if (walking && observation === null) {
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
  if (key === 'ArrowLeft' && trail.length > 1) return go(trail.at(-2), { rewind: trail.length - 2 });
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
  pages = localize(sourcePages);
  if (!art) return;
  setLocationText();
  $('notice').textContent = story.hasAttribute('data-busy') ? t('正在载入插画…') : '';
  const on = $('sound').getAttribute('aria-pressed') === 'true';
  control('sound', t(on ? '关闭环境声' : '开启环境声'), on ? 'sound' : 'mute');
  document.onfullscreenchange();
  read(false, false, false, true);
});
function openSharedMap() {
  if (!art || location.hash !== '#map') return;
  history.replaceState(history.state, '', location.pathname + location.search);
  if (story.classList.contains('quiet')) toggleUI();
  showDirectory();
}
window.addEventListener('hashchange', openSharedMap);
if (requestedStop) go(arrival(requestedStop.key, walk.visited), { initial: true, free: true });
else go(current(), { initial: true });
