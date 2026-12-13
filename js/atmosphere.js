// Ambient effects are drawn in painting coordinates. No photographic layers
// are sampled or distorted. Time is seconds spent looking at this scene.
const TAU = Math.PI * 2;
const smooth = n => n * n * (3 - 2 * n);
const lerp = (a, b, u) => a + (b - a) * u;

// Tileable low-frequency noise, generated once for both banks of lake mist.
// The vertical envelope gives it a diffuse top and a narrow waterline.
function mistTexture() {
  const tile = document.createElement('canvas');
  const w = tile.width = 384;
  const h = tile.height = 96;
  const ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(w, h);
  const density = new Float32Array(w * h);
  for (const period of [64, 32, 16, 8, 4]) {
    const cols = w / period;
    const field = Float32Array.from({ length: cols * (Math.ceil(h / period) + 1) }, () => Math.random() - .5);
    for (let y = 0; y < h; ++y) {
      const row = Math.floor(y / period) * cols;
      const v = smooth((y % period) / period);
      for (let x = 0; x < w; ++x) {
        const col = Math.floor(x / period);
        const a = row + col;
        const b = row + (col + 1) % cols;
        const u = smooth((x % period) / period);
        density[y * w + x] += Math.sqrt(period) *
          lerp(lerp(field[a], field[b], u), lerp(field[a + cols], field[b + cols], u), v);
      }
    }
  }
  for (let i = 0; i < density.length; ++i) {
    const y = Math.floor(i / w) / h;
    const z = (y - .7) / (y > .7 ? .13 : .31);
    pixels.data[4 * i] = 196;
    pixels.data[4 * i + 1] = 213;
    pixels.data[4 * i + 2] = 224;
    pixels.data[4 * i + 3] = (102 + 23 * density[i]) * Math.exp(-z * z);
  }
  ctx.putImageData(pixels, 0, 0);
  return tile;
}

const shores = { lake: .614, approach: .627, 'lake-tall': .445 };
let mist;

function drift(ctx, { width, height, x, w, name }, t) {
  mist ??= mistTexture();
  const portrait = name === 'lake-tall';
  const horizon = height * shores[name];
  const depth = height * (portrait ? .073 : .13);
  ctx.save();
  // Keep haze behind the foreground lantern.
  if (!portrait) {
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.ellipse(width * (name === 'lake' ? .14 : .107), height * .67, width * .05, height * .16, 0, 0, TAU);
    ctx.clip('evenodd');
  }
  for (let layer = 0; layer < 2; ++layer) {
    const span = width * (layer ? .43 : .72);
    const offset = (t * (.011 + .006 * layer) * width + layer * span * .6) % span;
    const size = depth * (layer ? .51 : 1);
    const dy = horizon - size * .7 + (.027 * Math.sin(.65 * t + layer) + layer * .09) * depth;
    ctx.globalAlpha = layer ? .20 : .28;
    for (let dx = offset + span * Math.floor((-x - offset) / span); dx < w - x; dx += span) {
      ctx.drawImage(mist, dx, dy, span + .5, size);
    }
  }
  ctx.restore();
}

// A pair of concentric waves moves out from the impact, with a delayed
// weaker return. Perspective flattens them towards the far end of the cave.
function ripple(ctx, x, y, radius, phase, tilt, alpha) {
  ctx.strokeStyle = '#d2e3eb';
  ctx.lineWidth = .95;
  for (const d of [phase, phase - .145]) {
    if (d <= 0 || d >= 1) continue;
    const r = radius * d;
    ctx.globalAlpha = alpha * Math.min(1, d * 13) * (1 - d) ** 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * tilt, 0, 0, TAU);
    ctx.stroke();
  }
}

// Leaf tip, water level, interval, phase offset.
const drops = {
  ivy: [[.506, .536, .686, 4.6, .87], [.14, .42, .62, 6.2, 3.8]],
  cove: [[.276, .361, .657, 4.7, 1.2], [.455, .213, .69, 6.3, .5], [.713, .255, .664, 5.8, 2.5]],
};

function dripping(ctx, view, t) {
  const { width, height } = view;
  for (const [cx, start, end, interval, offset] of drops[view.name]) {
    const time = (t + interval - offset) % interval;
    const distance = height * (end - start);
    const duration = Math.sqrt((end - start) / 1.08);
    const x = cx * width;
    if (time < duration) {
      const p = time / duration;
      const y = height * start + distance * p * p;
      ctx.fillStyle = '#e0eef2';
      ctx.globalAlpha = .72;
      ctx.beginPath();
      ctx.ellipse(x, y, 1.25, 1.75 + 3.2 * p, 0, 0, TAU);
      ctx.fill();
    } else {
      ripple(ctx, x, end * height, width * .108, (time - duration) / 2.45, .14, .9);
    }
  }
}

// A brief glint on the newly exposed brass, not a repeating prompt.
function glint(ctx, x, y, radius, opacity) {
  ctx.globalAlpha = opacity;
  ctx.fillStyle = '#fff4d9';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = radius * (i % 2 ? .15 : 1);
    ctx.lineTo(x + Math.cos(i * TAU / 8) * r, y + Math.sin(i * TAU / 8) * r);
  }
  ctx.closePath();
  ctx.fill();
}

function reveal(ctx, { name, width, height }, t) {
  const door = name === 'unveiled';
  const x = width * (door ? .676 : .686);
  const y = height * (door ? .571 : .354);
  const size = Math.min(width, height) / 900;
  const p = (t - .22) / 1.85;
  if (p < 0 || p > 1) return;
  for (let i = 0; i < 20; i++) {
    const life = p * 1.35 - (i % 6) * .07;
    if (life < 0 || life > 1) continue;
    const arc = 2.4 * i;
    const reach = size * life * (58 + i * 3.8);
    glint(ctx, x + Math.cos(arc) * reach, y + Math.sin(arc) * reach - size * 76 * life * life,
      size * (1.4 + i % 4), .9 * Math.sin(life * Math.PI));
  }
  glint(ctx, x, y, size * 14 * Math.sin(Math.PI * p), Math.sin(Math.PI * p) ** 3);
}

// The open sky above the lake, clear of the crenellations and telescope.
function meteor(ctx, { width, height }, t) {
  const u = ((t + 24.5) % 27) / 1.22;
  if (u >= 1) return;
  const x = width * (.64 - .23 * u);
  const y = height * (.055 + .155 * u);
  const tail = width * .09 * Math.sin(Math.PI * u);
  const gradient = ctx.createLinearGradient(x, y, x + tail, y - tail * .37);
  gradient.addColorStop(0, '#fffdeb');
  gradient.addColorStop(1, '#d9e5ff00');
  ctx.globalAlpha = .82 * Math.sin(Math.PI * u);
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + tail, y - tail * .37);
  ctx.stroke();
  glint(ctx, x, y, 3, ctx.globalAlpha);
}

// Individual tapers in the gaps between the painted ones. Height is measured
// in a 900-unit field, with the closest candles moving a little further.
const tapers = {
  hall: [[.36, .19, 29], [.441, .073, 46], [.526, .135, 24], [.615, .095, 39], [.797, .235, 38]],
  'hall-tall': [[.378, .132, 38], [.536, .096, 61], [.718, .125, 28]],
  candles: [[.392, .18, 61], [.595, .27, 72], [.672, .218, 38]],
};

// Paint the lit wax once at high resolution. The narrow specular edges and
// translucent base stay attached to the taper while its flame moves separately.
function makeTaper() {
  const sprite = document.createElement('canvas');
  sprite.width = 44;
  sprite.height = 228;
  const ctx = sprite.getContext('2d');
  const side = ctx.createLinearGradient(8, 0, 36, 0);
  side.addColorStop(0, '#fff0c3');
  side.addColorStop(.1, '#d6af76');
  side.addColorStop(.28, '#b48a61');
  side.addColorStop(.63, '#d8b788');
  side.addColorStop(.77, '#ebce97');
  side.addColorStop(1, '#ffe7b0');
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(8, 13);
  ctx.quadraticCurveTo(19, 6, 36, 13);
  ctx.lineTo(35, 209);
  ctx.quadraticCurveTo(21, 215, 9, 209);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  const light = ctx.createLinearGradient(0, 11, 0, 210);
  light.addColorStop(0, '#fffbdc');
  light.addColorStop(.22, '#ffe09e93');
  light.addColorStop(.77, '#64392542');
  light.addColorStop(1, '#e7be8177');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 44, 228);
  ctx.lineCap = 'round';
  for (const [x, y] of [[11, 60], [15, 31], [26, 108], [30, 48], [34, 26]]) {
    ctx.lineWidth = 3.1;
    ctx.strokeStyle = '#fff1bf96';
    ctx.beginPath();
    ctx.moveTo(x, 13);
    ctx.quadraticCurveTo(x - 2, 27, x, y);
    ctx.stroke();
    ctx.fillStyle = '#fff4c68a';
    ctx.beginPath();
    ctx.ellipse(x, y, 2, 4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#eacc98';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(10, 190);
  ctx.lineTo(11, 220);
  ctx.moveTo(35, 116);
  ctx.lineTo(36, 139);
  ctx.stroke();
  ctx.fillStyle = '#a6784b';
  ctx.strokeStyle = '#ffe5b5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(22, 208, 13, 4, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  return sprite;
}

let wax;

function candles(ctx, view, t, halo) {
  const unit = Math.min(view.width, view.height) / 900;
  for (const [cx, cy, height] of tapers[view.name]) {
    const phase = cx * 55;
    const size = height * unit;
    const x = view.width * cx + size * .06 * Math.sin(.67 * t + phase);
    const y = view.height * cy + size * .23 * Math.sin(.93 * t + phase);
    if (x + view.x < -size || x + view.x > view.w + size) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.rotate((.5 - cx) * (view.name === 'candles' ? 1.08 : .08) + .018 * Math.sin(t + phase));
    ctx.globalAlpha = .94;
    wax ??= makeTaper();
    ctx.drawImage(wax, -.11, -.055, .22, 1.14);
    const pulse = Math.sin(7 * t + phase) + .38 * Math.cos(13 * t);
    ctx.globalAlpha = .48 + .1 * pulse;
    ctx.drawImage(halo, -.54, -.64, 1.08, 1.08);
    ctx.globalAlpha = .87;
    ctx.drawImage(halo, -.225, -.335, .45, .45);
    ctx.fillStyle = '#fff7d3';
    ctx.beginPath();
    ctx.moveTo(0, -.018);
    ctx.bezierCurveTo(-.12, -.071, .006, -.17, .023 * pulse, -.26 - .027 * pulse);
    ctx.bezierCurveTo(.04, -.16, .1, -.04, 0, -.018);
    ctx.fill();
    ctx.strokeStyle = '#50392f';
    ctx.lineWidth = .016;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(.005, -.060);
    ctx.stroke();
    ctx.restore();
  }
}

export function atmosphere(ctx, view, t, halo) {
  ctx.save();
  if (shores[view.name]) drift(ctx, view, t);
  if (drops[view.name]) dripping(ctx, view, t);
  if (tapers[view.name]) candles(ctx, view, t, halo);
  if (view.name === 'tower') meteor(ctx, view, t);
  if (view.name === 'handle' || view.name === 'unveiled') reveal(ctx, view, t);
  if (view.name === 'goblet') {
    ripple(ctx, view.width * .49, view.height * .395, view.width * .145, (t % 4.4) / 3, .32, .5);
  }
  ctx.restore();
}
