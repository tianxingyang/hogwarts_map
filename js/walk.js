import { t } from './i18n.js';
import { walks } from '../data/walk.js';

export const locationOf = key => walks[key].place ?? key;
export const artOf = key => walks[key].art ?? key;

// Bump when the map changes enough to invalidate a return route.
export const MAP_VERSION = '2.2';

export function visit({ path, visited }, key) {
  const place = locationOf(key);
  // Keep the latest puzzle step, but only one stop per physical place.
  const index = path.findIndex(step => locationOf(step) === place);
  if (index >= 0) path.length = index;
  path.push(key);
  visited.add(place);
}

export function readWalk(saved, version) {
  const valid = key => typeof key === 'string' && Object.hasOwn(walks, key);
  const walk = { path: [], visited: new Set() };
  if (Array.isArray(saved?.visited)) {
    for (const key of saved.visited) if (valid(key)) walk.visited.add(locationOf(key));
  }
  if (Array.isArray(saved?.path)) {
    for (const key of saved.path) if (valid(key)) visit(walk, key);
    if (version !== MAP_VERSION || !saved.path.every(valid)) walk.path.length = 0;
  }
  return walk;
}

export function storyLine(key, seen, visited) {
  if (key === 'pear') {
    if (visited.has('kitchen')) return '绿梨又回到了果盘里。你还记得上一次，它是怎么笑起来的。';
    if (visited.has('hall')) return '你想起长桌对面那句话。果盘里，只有那只梨绿得发亮。';
  }
  if (key === 'stairs' && visited.has('room')) return '老先生看见你，冲你眨了眨眼。\n你们谁也没提那扇门。';
  if (key === 'entrance' && visited.has('kitchen')) return '面包香还是从楼下飘上来。\n这一次，你知道是哪一只烤炉了。';
  if (key === 'library' && seen.has('passage0')) return '你翻了好几本书，也没找到一本谈论巨怪舞姿的。\n窗外第一颗星已经升起。';
  if (key === 'passage' && visited.has('room')) return '门又不见了。你还记得自己想要什么。\n一间安静的练习室。';
  return walks[key].text;
}

// The viewer can follow a route from its actual door or staircase. The label
// stays inside the screen even when the destination is outside a narrow crop.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const projectedPin = ([x, y, tx, ty], view) => ({
  x: view.x + (view.tall && tx ? tx : x) * view.width / 100,
  y: view.y + (view.tall && ty ? ty : y) * view.height / 100,
});

export function renderWays(container, key, travel) {
  container.replaceChildren();
  for (const route of walks[key]?.paths ?? []) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'way';
    button.dataset.to = route.to;
    button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 48 48">
      <path class="way-outer" d="M24 2 46 24 24 46 2 24Z"/>
      <path class="way-inner" d="M24 7 41 24 24 41 7 24Z"/>
      <path class="way-point" d="M24 14 32 31 24 26 16 31Z"/>
    </svg><span>${t(route.label)}</span>`;
    button.onclick = event => {
      if (event.detail <= 1) travel(route, button);
    };
    container.append(button);
  }
}

// Reserve a visible object before placing directions around it. A clipped
// hint must never push the only inspectable object out of a small viewport.
export function arrange(container, key, view, anchor) {
  const { w, top, bottom } = view;
  const placed = [];
  function place(x, y, width, height, required) {
    const minY = top + height / 2;
    const maxY = Math.max(minY, bottom - height / 2);
    const left = clamp(x, width / 2 + 6, w - width / 2 - 6);
    let best;
    let score = Infinity;
    // The nearest free spot can be flush with any previously placed edge.
    // This also works when neighbouring labels have different line counts.
    const xs = [left], ys = [y];
    for (const p of placed) {
      const dx = (width + p.width) / 2 + 6;
      const dy = (height + p.height) / 2 + 6;
      xs.push(p.cx - dx, p.cx + dx);
      ys.push(p.cy - dy, p.cy + dy);
    }
    for (const px of xs) {
      for (const py of ys) {
        const cx = clamp(px, width / 2 + 6, w - width / 2 - 6);
        const cy = clamp(py, minY, maxY);
        const distance = Math.hypot(cx - left, cy - clamp(y, minY, maxY));
        if (distance >= score || (!required && distance > 65)) continue;
        if (placed.some(p => Math.abs(p.cx - cx) < (p.width + width) / 2 + 3 &&
            Math.abs(p.cy - cy) < (p.height + height) / 2 + 3)) continue;
        best = { cx, cy, width, height };
        score = distance;
      }
    }
    if (best) placed.push(best);
    return best;
  }
  const reserved = anchor && place(anchor.x, anchor.y, 50, 50, true);
  for (const [index, route] of walks[key].paths.entries()) {
    const button = container.children[index];
    const { x, y } = projectedPin(route.pin, view);
    const edge = x < 20 ? 'left' : x > w - 20 ? 'right' : '';
    button.dataset.edge = edge;
    const point = place(x, y, button.offsetWidth, button.offsetHeight, true);
    // If a very shallow window cannot fit both, keep all paths available.
    if (!point && reserved) return arrange(container, key, view);
    if (point) {
      button.style.left = point.cx + 'px';
      button.style.top = point.cy + 'px';
    }
  }
  return (x, y, index) => index === anchor?.index ? reserved : place(x, y, 50, 50, false);
}

// Also accept a tap on the object itself, beyond the visible marker. Never
// interpret a swipe as a choice, nor a tap near two objects as the farther one.
export function routeAt(key, view, px, py) {
  let nearest, distance = 1;
  for (const route of walks[key].paths) {
    const pin = projectedPin(route.pin, view);
    const d = Math.hypot((pin.x - px) / Math.min(view.width * .078, 108),
      (pin.y - py) / Math.min(view.height * .145, 126));
    if (d < distance) {
      nearest = route;
      distance = d;
    }
  }
  return nearest;
}
