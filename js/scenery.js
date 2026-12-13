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
};

const seeds = Array.from({ length: 68 }, () => [Math.random(), Math.random(), Math.random()]);
const tau = Math.PI * 2;

export function sceneLight(canvas, reduce) {
  const ctx = canvas.getContext('2d');
  let view, frame, last = 0;
  let paused = false;
  const fire = document.createElement('canvas');
  fire.width = fire.height = 128;
  const brush = fire.getContext('2d');
  const core = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  core.addColorStop(0, '#fffad3');
  core.addColorStop(.2, '#ffa52698');
  core.addColorStop(1, '#ff970000');
  brush.fillStyle = core;
  brush.fillRect(0, 0, 128, 128);

  function light(time) {
    frame = requestAnimationFrame(light);
    // Subtle environmental effects don't need to run at the display refresh rate.
    if (time - last < 1000 / 25 - 1) return;
    last = time;
    const { name, x, y, width, height, w, h } = view;
    const t = time / 1000;
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(x, y);
    const unit = Math.min(width, height) / 900;
    for (const [cx, cy, size] of flames[name] || []) {
      const pulse = Math.sin(5 * t + cx) + .43 * Math.cos(11 * t + cy) + .21 * Math.sin(t * 19 + cx);
      const r = (50 + pulse * 6) * size * unit;
      ctx.globalAlpha = .42 + pulse * .12;
      ctx.drawImage(fire, cx * width / 100 - r, cy * height / 100 - r, r * 2, r * 2);
    }
    for (const [cx, cy, spread, depth, colour] of highlights[name] || []) {
      ctx.fillStyle = colour;
      for (const [a, b, c] of seeds) {
        const phase = t * (2 + 4 * c) + 33 * a + 5 * b;
        const shine = Math.max(0, Math.sin(phase));
        if (shine < .3) continue;
        const px = (cx + (a - .5) * spread * (.55 + b) + .24 * Math.cos(phase)) * width / 100;
        const py = (cy + b * depth + .14 * Math.sin(phase)) * height / 100;
        ctx.globalAlpha = shine * shine * .54;
        ctx.beginPath();
        ctx.ellipse(px, py, (1 + b * 6) * unit * shine, .75 * unit, 0, 0, tau);
        ctx.fill();
      }
    }
    if (name === 'ivy' || name === 'goblet') {
      const ivy = name === 'ivy';
      const phase = (t % 3.6) / 3.6;
      ctx.strokeStyle = ivy ? '#cbf6ff' : '#ffe6ac';
      for (const d of [phase, phase - .13]) {
        if (d < 0) continue;
        const r = width * (.01 + d * .12);
        ctx.globalAlpha = .42 * (1 - d);
        ctx.beginPath();
        ctx.ellipse(width * (ivy ? .505 : .49), height * (ivy ? .685 : .395), r, r * (ivy ? .13 : .31), 0, 0, tau);
        ctx.stroke();
      }
    }
    const night = ['tower', 'lake', 'lake-tall', 'approach', 'candles'].includes(name);
    ctx.fillStyle = night ? '#fff6db' : '#ffdc92';
    for (const [a, b, c] of seeds) {
      const fx = width * a + (night ? 0 : 10 * Math.sin(.7 * t + a * 10));
      const fy = height * (night ? b * .24 : (b + 1 - (t * (.008 + .012 * c)) % 1) % 1);
      ctx.globalAlpha = (.34 + .3 * Math.sin(1.6 * t + 19 * a + 17 * b)) * Math.sin(Math.PI * b);
      ctx.beginPath();
      ctx.arc(fx, fy, (.45 + c * 1.15) * unit, 0, tau);
      ctx.fill();
    }
  }

  function resume() {
    if (!ctx) return;
    if (!view || reduce.matches || paused || document.hidden) {
      cancelAnimationFrame(frame);
      frame = null;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    } else frame ??= requestAnimationFrame(light);
  }
  document.addEventListener('visibilitychange', resume);
  reduce.addEventListener('change', resume);
  return {
    project(next) {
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
