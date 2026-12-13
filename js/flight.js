// Moon centres in the three paintings, then the length of the clear flight
// path before the first spire. Keep the flight in image space as the eye pans.
const sky = {
  lake: [.257, .221, .32],
  'lake-tall': [.187, .141, .49],
  approach: [.268, .235, .20],
};

// Viewed obliquely from below. The elbow leads the wrist, and the long
// primaries trail the wrist through the change of direction on each beat.
function wing(ctx, side, beat, power) {
  const arm = power * Math.cos(beat);
  const hand = power * Math.cos(beat - .63);
  const spread = side * (1 - .17 * arm * arm);
  const wrist = -.09 * side - .16 - .52 * arm;
  const tip = wrist - .12 * side - .14 - .46 * hand;
  ctx.beginPath();
  ctx.moveTo(0, -.085);
  ctx.quadraticCurveTo(.43 * spread, wrist * .78 - .2, .77 * spread, wrist - .14);
  ctx.bezierCurveTo(1.12 * spread, wrist - .13, 1.54 * spread, tip - .19, 1.51 * spread, tip - .06);
  ctx.lineTo(1.39 * spread, tip + .01);
  ctx.lineTo(1.51 * spread, tip);
  ctx.lineTo(1.34 * spread, tip + .11);
  ctx.lineTo(1.44 * spread, tip + .09);
  ctx.bezierCurveTo(1.15 * spread, tip + .31, .92 * spread, wrist + .25, .67 * spread, wrist + .19);
  ctx.quadraticCurveTo(.36 * spread, wrist * .6 + .24, 0, .13);
  ctx.fill();
}

function owl(ctx, view, time) {
  if (time > 7.4) return;
  const [mx, my, distance] = sky[view.name];
  const u = time / 7.4;
  const p = u * (1.5 - .5 * u); // foreshortening as the bird recedes
  const bank = p - .43;
  const x = view.width * (mx + distance * bank);
  const y = view.height * (my + .004 + bank * (.13 * bank - .045));
  const size = Math.max(7, Math.min(view.width, view.height) * .017) * (1.07 - .61 * p);
  if (x + view.x < -2 * size || x + view.x > view.w + 2 * size || y + view.y < -2 * size) return;

  // Two brief bursts of wingbeats separated by a bank across the moon.
  const beat = 16 * time;
  const power = Math.max(0, Math.min(1, 3 - 1.6 * time), 1 - (time - 3.5) ** 2);
  ctx.save();
  ctx.translate(x, y + size * power * .08 * Math.cos(beat));
  ctx.rotate(.2 * Math.sin(6 * bank) + .035);
  ctx.scale(size, size);
  ctx.globalAlpha = .93 * Math.min(1, time * 1.35, (1 - u) * 3);
  ctx.fillStyle = '#081321';
  wing(ctx, 1, beat, power);
  // Short fan tail, tapered back and rounded, neckless head.
  ctx.beginPath();
  ctx.moveTo(-.89, .12);
  ctx.quadraticCurveTo(-.47, .06, -.27, -.11);
  ctx.quadraticCurveTo(.06, -.29, .32, -.19);
  ctx.bezierCurveTo(.7, -.39, .77, .18, .42, .18);
  ctx.quadraticCurveTo(.19, .27, -.32, .19);
  ctx.lineTo(-.78, .47);
  ctx.quadraticCurveTo(-.91, .34, -.89, .12);
  ctx.fill();
  wing(ctx, -1, beat, power);
  ctx.restore();
}

function feather(ctx, view, u, anchor, scale) {
  if (u < 0 || u > 1) return;
  const phase = 15 * u + 6 * anchor;
  const sway = Math.sin(phase);
  const roll = Math.cos(phase * 1.34);
  const x = view.width * anchor + view.height * (.05 * sway + .018 * Math.sin(phase * .64));
  const y = view.height * (.09 + .69 * u - .014 * Math.sin(2 * phase));
  const size = view.height * scale;
  if (x + view.x < -size || x + view.x > view.w + size || y + view.y > view.h + size) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(.7 * Math.cos(phase) - .2 * sway);
  ctx.scale(size, size);
  ctx.globalAlpha = .84 * Math.min(1, u * 9, (1 - u) * 6);
  // As the plume rolls edge-on, its two vanes exchange light and shade.
  for (const side of [-1, 1]) {
    const breadth = side * (.15 + .85 * Math.abs(roll));
    ctx.fillStyle = side * roll > 0 ? '#edbe88' : '#855133';
    ctx.beginPath();
    ctx.moveTo(-.74, .02);
    ctx.quadraticCurveTo(.15, .27, .94, -.26);
    ctx.bezierCurveTo(.79, -.18 + .45 * breadth, .48, .06 + .27 * breadth, .17, .075 + .22 * breadth);
    ctx.lineTo(.05, .09 + .09 * breadth);
    ctx.lineTo(.1, .09 + .22 * breadth);
    ctx.quadraticCurveTo(-.15, .11 + .24 * breadth, -.32, .08 + .19 * breadth);
    ctx.lineTo(-.39, .07 + .09 * breadth);
    ctx.lineTo(-.38, .07 + .18 * breadth);
    ctx.quadraticCurveTo(-.59, .06 + .16 * breadth, -.74, .02);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffdbab';
  ctx.lineWidth = .044;
  ctx.beginPath();
  ctx.moveTo(-1, -.07);
  ctx.quadraticCurveTo(.1, .3, .86, -.21);
  ctx.stroke();
  ctx.restore();
}

export function drawFlight(ctx, view, elapsed) {
  if (sky[view.name]) owl(ctx, view, elapsed % 43);
  if (view.name === 'owlery' || view.name === 'sent') {
    const time = elapsed % 21;
    feather(ctx, view, time / 8.7, view.name === 'sent' ? .533 : .355, .022);
    feather(ctx, view, (time - 4.6) / 10, .715, .014);
  }
}
