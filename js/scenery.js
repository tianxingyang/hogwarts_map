import { atmosphere } from './atmosphere.js';
import { drawFlight } from './flight.js';

// Light sources in percentage coordinates of the painted negative. Use the
// same projection as the hotspots so that lights stay on their subjects.
const flames = {
  lake: [[14.5, 67, 1.4]],
  approach: [[12.5, 66, 1.6]],
  'lake-tall': [[15.8, 62, 1.4]],
  cove: [[89.5, 22, .75]],
  doors: [[43.4, 41, 1], [81.5, 36, 1]],
  entrance: [[13, 31, 1.2], [65.5, 40, 1.1], [97.5, 29, 1.2]],
  'entrance-tall': [[6, 36, 1.1], [67, 46, .8], [96, 42, 1]],
  hall: [[15, 2, .58], [32, 4, .58], [69, 16, .46], [73.6, 8.5, .55], [89, 9, .55]],
  'hall-tall': [[21, 5.4, .44], [32, 9, .4], [66, 16.8, .4], [79.4, 8.3, .46]],
  candles: [[49.8, 21, 1.65], [15, 51, 1], [81, 41, 1.2], [19, 11, .7]],
  library: [[9.7, 55.5, 1.1]],
  stairs: [[19, 47, 1.2]],
  pear: [[26, 20, 1.2]],
  handle: [[26, 20, 1.2]],
  kitchen: [[56, 48, 1.8]],
  passage: [[86, 15, 1.2], [38, 47, .7]],
  turn: [[13, 16, 1.2], [55, 42, .7]],
  unveiled: [[86, 15, 1.2], [38, 47, .7]],
  room: [[13, 8, 1.2], [90, 10, 1.2], [27, 32, .8], [67, 36, .8]],
  'hogsmeade-station': [[51, 21, 1.05], [18.6, 42, .55]],
  'black-lake-landing': [[73.5, 61, .74], [28, 58, .53]],
  'carriage-road': [[34.6, 38, .74], [55, 36, .83]],
  'hagrids-hut': [[47, 60, 1.3]],
  'gatehouse-img02': [[41, 46, .64], [67, 49, .72]],
  'event-harry-patronus': [[7.9, 55, .73]],
  'hogsmeade-village': [[24.5, 47, .6], [79, 46, .6]],
  'three-broomsticks': [[45, 42, 1.1]],
  'hogs-head': [[27, 63, .49]],
  'filchs-office': [[72, 48, .72]],
  staffroom: [[97, 66, .9]],
  'waiting-chamber': [[96, 38, .6]],
  'petrified-corridor': [[74, 25, .86]],
  'forbidden-corridor-4f': [[80, 22, .98]],
  'one-eyed-witch': [[27, 23, .7]],
  'tapestry-shortcut-5f': [[87, 19, .76]],
  'collapsed-hogsmeade-passage': [[74, 29, .62]],
  'gryffindor-shortcut-5f': [[72, 30, .63]],
  'gryffindor-common-room': [[50, 54, 1.15]],
  'flitwick-office': [[96, 72, .59]],
  'potions-classroom': [[47, 68, .73]],
  'slytherin-common-room': [[50, 60, .74]],
  'hufflepuff-common-room': [[54, 48, .75]],
  'movie-dark-tower': [[15, 20, .61]],
};

// Ripple fields below the moon and the windows. Offset, waterline, extent,
// and the colour reflected by this patch of water.
const highlights = {
  lake: [[26, 63, 8, 10, '#fff1ca'], [59, 63, 10, 27, '#ffc572'], [73, 63, 9, 25, '#ffb950']],
  approach: [[27, 65, 7, 7, '#fff1ca'], [59, 65, 8, 19, '#ffc572'], [82, 65, 7, 23, '#ffb950']],
  'lake-tall': [[20, 46, 16, 17, '#ffedcc'], [51, 46, 15, 23, '#ffbb66'], [75, 46, 11, 19, '#ffba65']],
  cove: [[11, 54, 8, 12, '#aedaff'], [42, 66, 9, 14, '#96ebe6']],
  reflection: [[10, 10, 8, 49, '#ffedcc'], [55, 14, 33, 30, '#ffbf64']],
  ivy: [[25, 54, 5, 19, '#b1e5ff']],
  tower: [[56, 46, 3, 7, '#cfe6ff']],
  'black-lake-landing': [[50, 41, 6, 14, '#cfe6ff'], [77, 68, 6, 21, '#ffbd68']],
  'durmstrang-ship': [[50, 73, 18, 19, '#e5b683'], [87, 71, 12, 26, '#efbe9d']],
  'event-harry-patronus': [[54, 49, 22, 13, '#b2e5ff']],
  'petrified-corridor': [[53, 58, 4, 24, '#ffcb86']],
  'prefects-bathroom': [[55, 56, 27, 16, '#befff7']],
  'gregory-corridor': [[65, 56, 15, 28, '#e1f5e3']],
  'chamber-of-secrets': [[38, 74, 26, 24, '#7af3ca']],
};

const openFire = new Set(['doors', 'stairs', 'entrance', 'entrance-tall', 'pear', 'handle',
  'passage', 'turn', 'unveiled', 'kitchen', 'room', 'hagrids-hut', 'forbidden-corridor-4f',
  'gryffindor-common-room', 'slytherin-common-room', 'hufflepuff-common-room']);
const sky = new Set(['tower', 'lake', 'lake-tall', 'approach', 'candles']);
const seeds = Array.from({ length: 68 }, () => [Math.random(), Math.random(), Math.random()]);
const tau = Math.PI * 2;

export function sceneLight(canvas, reduce) {
  const ctx = canvas.getContext('2d');
  let view, frame, last = null, elapsed = 0;
  let paused = false;
  if (!ctx) return { project() {}, pause() {} };
  const fire = document.createElement('canvas');
  fire.width = fire.height = 128;
  const brush = fire.getContext('2d');
  const core = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  core.addColorStop(0, '#fffad3');
  core.addColorStop(.2, '#ffcb8998');
  core.addColorStop(1, '#ffb87200');
  brush.fillStyle = core;
  brush.fillRect(0, 0, 128, 128);

  function light(time) {
    frame = requestAnimationFrame(light);
    // A local clock lets a wingbeat or a drop resume where the reader left it.
    // Cap the effects at 30 Hz, without forcing layout work on animation frames.
    if (last !== null) {
      if (time - last < 1000 / 30 - 1) return;
      elapsed += Math.min(time - last, 100) / 1000;
    }
    last = time;
    const { name, x, y, width, height, w, h } = view;
    const t = elapsed;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(x, y);
    const unit = Math.min(width, height) / 900;
    atmosphere(ctx, view, t, fire);
    drawFlight(ctx, view, t);
    for (const [cx, cy, size] of flames[name] || []) {
      const pulse = Math.sin(5 * t + cx) + .43 * Math.cos(11 * t + cy) + .21 * Math.sin(t * 19 + cx);
      const r = (50 + pulse * 6) * size * unit;
      const fx = cx * width / 100;
      const fy = cy * height / 100;
      if (fx + x < -r || fx + x > w + r) continue;
      ctx.globalAlpha = .36 + pulse * .105;
      ctx.drawImage(fire, fx - r, fy - r, r * 2, r * 2);
      if (!openFire.has(name)) continue;
      // Sparks rise in the updraught and cool well before reaching the ceiling.
      for (let i = 0; i < 9; ++i) {
        const [a, b, c] = seeds[i];
        const age = (a + t * (.33 + .34 * b) + cx) % 1;
        const px = fx + r * ((b - .5) * .49 + .23 * age * Math.sin(t * 3 + i));
        const py = fy - r * (.16 + age * (1.12 + c));
        ctx.globalAlpha = .86 * Math.sin(Math.PI * age) * (1 - age);
        ctx.fillStyle = '#ffe3ad';
        ctx.beginPath();
        ctx.ellipse(px, py, unit * (.55 + c), unit * (1 + 1.55 * c), .31 * Math.cos(t + i), 0, tau);
        ctx.fill();
      }
    }
    for (const [cx, cy, spread, depth, colour] of highlights[name] || []) {
      ctx.fillStyle = colour;
      for (const [a, b, c] of seeds) {
        const phase = t * (2 + 4 * c) + 33 * a + 5 * b;
        const shine = Math.max(0, Math.sin(phase));
        if (shine < .3) continue;
        const px = (cx + (a - .5) * spread * (.55 + b) + .24 * Math.cos(phase)) * width / 100;
        const py = (cy + b * depth + .14 * Math.sin(phase)) * height / 100;
        ctx.globalAlpha = shine * shine * .47;
        ctx.beginPath();
        ctx.ellipse(px, py, (1 + b * 6) * unit * shine, .75 * unit, 0, 0, tau);
        ctx.fill();
      }
    }
    const night = sky.has(name);
    const snow = name === 'hogsmeade-village' || name === 'shrieking-shack';
    ctx.fillStyle = night ? '#fff6e1' : '#ffe5bd';
    for (const [a, b, c] of seeds) {
      const fx = width * a + (night ? 0 : 16 * Math.sin(.7 * t + a * 10));
      const phase = snow ? (b + t * (.05 + .079 * c)) % 1 : (b + 1 - (t * (.012 + .023 * c)) % 1) % 1;
      const fy = height * (night ? b * .24 : phase);
      if (fx + x < 0 || fx + x > w || fy + y < 0 || fy + y > h) continue;
      const fade = night ? 1 : Math.sin(Math.PI * phase);
      const light = name === 'library' || name === 'stairs' ? .9 : .63;
      ctx.globalAlpha = light * (.6 + .4 * Math.sin(1.6 * t + 19 * a + b * 17)) * fade;
      ctx.beginPath();
      ctx.arc(fx, fy, (.45 + c * 1.25) * unit, 0, tau);
      ctx.fill();
    }
  }

  function resume() {
    if (!view || reduce.matches || paused || document.hidden) {
      if (frame == null) return;
      cancelAnimationFrame(frame);
      frame = last = null;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else frame ??= requestAnimationFrame(light);
  }
  document.addEventListener('visibilitychange', resume);
  reduce.addEventListener('change', resume);
  return {
    project(next) {
      if (view?.name !== next.name) {
        elapsed = 0;
        last = null;
      }
      view = next;
      const scale = Math.min(1, 1440 / next.w, 1080 / next.h);
      const width = Math.round(next.w * scale);
      const height = Math.round(next.h * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      resume();
    },
    pause(value) { paused = value; resume(); },
  };
}
