/**
 * SVG Renderer for View 3: 12 Canonical Routes, Shortcuts & Secret Passages
 * viewBox="0 0 1200 760"
 */

import { t, locale } from './i18n.js';
import {
  esc,
  approxPillWidth,
  curvedArcPath,
  catmullRomToBezierPath,
  sharedInkDefs,
  scrollCartouchePath,
} from "./svg_ink.js";

const STRATA = [
  { id: "8f", labelTop: () => t('八楼·塔楼'), labelSub: "7th F", y: 58, h: 114, fill: "#f2efe9", archCount: 6 },
  { id: "5-7f", labelTop: () => t('五至七楼'), labelSub: "4th-6th F", y: 180, h: 126, fill: "#faf8f4", archCount: 6 },
  { id: "3-4f", labelTop: () => t('三至四楼'), labelSub: "2nd-3rd F", y: 314, h: 96, fill: "#f2efe9", archCount: 6 },
  { id: "1-2f", labelTop: () => t('一至二楼'), labelSub: "GF-1st F", y: 418, h: 96, fill: "#ede7dc", archCount: 6 },
  { id: "dungeon", labelTop: () => t('地下·黑湖'), labelSub: "Dungeon/Lake", y: 522, h: 112, fill: "#e7e2d8", archCount: 5 },
  { id: "deep", labelTop: () => t('深处·车站'), labelSub: "Deep/Station", y: 642, h: 92, fill: "#dcd6ca", archCount: 5 },
];

const KIND_STYLE = {
  arrival: { color: "#1f4e5f" },
  internal_stair: { color: "#8a692b" },
  shortcut: { color: "#2c5e54" },
  secret_passage: { color: "#7a2c38" },
  danger: { color: "#6b2724" },
};

// Compact captions keep the two columns of R5 and the exit pins legible.
// Each pin retains the full step label as its accessible name.
const SHORT_STEPS = {
  'ivy-curtain-boathouse': () => t('藤帘与暗港'),
  'great-lawn': () => t('大草坪'),
  'oak-front-doors': () => t('城堡橡木大门'),
  'hagrids-hut': () => t('海格的小屋'),
  'entrance-hall': () => t('门厅阶梯'),
  'potions-classroom': () => t('魔药教室与办公室'),
  'slytherin-common-room': () => t('斯莱特林休息室'),
  'kitchens': () => t('礼堂下的厨房'),
  'hufflepuff-common-room': () => t('赫奇帕奇休息室'),
  'headmaster-entrance': () => t('石头怪兽梯口'),
  'headmaster-office': () => t('校长办公室'),
  'dada-classroom': () => t('黑魔法防御术教室'),
  'dada-office': () => t('黑魔法防御术办公室'),
  'transfiguration-classroom': () => t('变形术教室'),
  'mcgonagall-office': () => t('麦格教授办公室'),
  'prefects-bathroom': () => t('级长盥洗室'),
  'tapestry-shortcut-5f': () => t('挂毯入口'),
  'petrified-corridor': () => t('石化走廊'),
  'gryffindor-shortcut-4f': () => t('四楼格兰芬多捷径'),
  'gryffindor-shortcut-5f': () => t('五楼格兰芬多捷径'),
  'gryffindor-common-room': () => t('格兰芬多休息室'),
  'one-eyed-witch': () => t('独眼女巫雕像'),
  'honeydukes': () => t('蜂蜜公爵地窖'),
  'collapsed-hogsmeade-passage': () => t('镜后入口'),
  'hogsmeade-village': () => t('霍格莫德村'),
  'whomping-willow': () => t('打人柳的节疤'),
  'shrieking-shack': () => t('尖叫棚屋'),
  'trophy-room': () => t('奖品陈列室'),
  'forbidden-corridor-4f': () => t('禁区走廊'),
  'philosophers-stone-chambers': () => t('魔法石密室'),
  'moaning-myrtle-bathroom': () => t('桃金娘盥洗室'),
};

function stepCaption(step) {
  if (locale === 'en') return SHORT_STEPS[step.locationId]?.() ?? step.label;
  return step.label.length > 15 ? step.label.slice(0, 14) + "…" : step.label;
}

const ROUTE_STEP_OFFSETS = {
  r1: [
    { dx: 52, dy: 28 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 28 },
    { dx: 0, dy: 28 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r2: [
    { dx: 56, dy: -24 },
    { dx: 52, dy: 24 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r3: [
    { dx: 0, dy: -26 },
    { dx: -24, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 24, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r4: [
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r5: [
    { dx: -16, dy: 26 },
    { dx: -16, dy: -26 },
    { dx: 24, dy: 26 },
    { dx: 24, dy: -26 },
  ],
  r6: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: 26 },
  ],
  r7: [
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r8: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r9: [
    { dx: -24, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r10: [
    { dx: 36, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r11: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
  ],
  r12: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
  ],
};

function getStepPoints(route) {
  const pts = route.routeDiagramPoints || [];
  if (route.steps.length === 2 && pts.length >= 3) {
    return [pts[0], pts[pts.length - 1]];
  }
  return route.steps.map((_, i) => pts[Math.min(i, pts.length - 1)]);
}

function getLabelOffset(routeId, idx, pt) {
  const custom = ROUTE_STEP_OFFSETS[routeId];
  if (custom && custom[idx]) return custom[idx];
  if (pt[0] <= 120) {
    return { dx: 50, dy: pt[1] > 670 ? -24 : 24 };
  }
  return { dx: 0, dy: idx % 2 === 0 ? -26 : 26 };
}

function quadMidpoint(p1, p2, bend) {
  const [x1, y1] = p1;
  const [x2, y2] = p2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  return [(x1 + x2) * 0.5 - dy * bend * 0.5, (y1 + y2) * 0.5 + dx * bend * 0.5];
}

function isCollinearVertical(pts) {
  if (pts.length < 3) return false;
  const x0 = pts[0][0];
  return pts.every((p) => Math.abs(p[0] - x0) < 1);
}

/**
 * Convert >=3 points into a smooth curved ink trajectory; gently sway
 * purely vertical shafts (r11, r12) so they read as curved stair/chute lines
 * while still passing cleanly through every waypoint.
 */
function buildOrganicSpline(pts, swayDir = 1) {
  if (pts.length < 2) return "";
  if (pts.length === 2) return curvedArcPath(pts[0], pts[1], 0.16);
  if (isCollinearVertical(pts)) {
    const augmented = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a[0] + b[0]) * 0.5 + (i % 2 === 0 ? 14 : -14) * swayDir;
      const my = (a[1] + b[1]) * 0.5;
      augmented.push([mx, my], b);
    }
    return catmullRomToBezierPath(augmented, 0.44);
  }
  return catmullRomToBezierPath(pts, 0.42);
}

function renderBlockedWaxSeal(cx, cy, color) {
  return `
    <g class="blocked-seal" pointer-events="none">
      <circle cx="${cx}" cy="${cy}" r="11" fill="#6b2724" stroke="#faf8f4" stroke-width="1.8" />
      <circle cx="${cx}" cy="${cy}" r="8.2" fill="none" stroke="${esc(color)}" stroke-width="0.9" opacity="0.7" />
      <path d="M ${cx - 3.8} ${cy - 3.8} L ${cx + 3.8} ${cy + 3.8} M ${cx + 3.8} ${cy - 3.8} L ${cx - 3.8} ${cy + 3.8}"
        stroke="#faf8f4" stroke-width="2" stroke-linecap="round" />
    </g>
  `;
}

function buildRouteStrokes(d, color, isActive, isBlocked) {
  if (!d) return "";
  if (!isActive) {
    return `
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1.5"
        stroke-dasharray="4 5" stroke-linecap="round" stroke-linejoin="round" opacity="0.20" />
    `;
  }

  // Never apply SVG <filter> on route paths (axis-aligned paths collapse under objectBoundingBox)
  const aura = `
    <path class="node-halo" d="${d}" fill="none" stroke="${color}" stroke-width="11"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.18" />
  `;

  if (isBlocked) {
    return `
      ${aura}
      <path d="${d}" fill="none" stroke="#57534d" stroke-width="3.4"
        stroke-linecap="round" stroke-linejoin="round" opacity="0.28" />
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.6"
        stroke-dasharray="4 6 2 7" stroke-linecap="round" stroke-linejoin="round" opacity="0.78" />
    `;
  }

  return `
    ${aura}
    <path d="${d}" fill="none" stroke="#3a3733" stroke-width="4.2"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.2" />
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.9"
      stroke-dasharray="2 3 5 4" stroke-linecap="round" stroke-linejoin="round"
      opacity="0.96" marker-end="url(#routes-arrow-ink)" class="route-flow-anim" />
  `;
}

function buildRoutePathSvg(route, color, isActive) {
  const pts = route.routeDiagramPoints || [];
  const isBlocked = route.status === "blocked";

  if (route.id === "r3" && pts.length === 5) {
    const dLeft = catmullRomToBezierPath([pts[0], pts[1], pts[2]], 0.44);
    const dRight = catmullRomToBezierPath([pts[0], pts[3], pts[4]], 0.44);
    return buildRouteStrokes(dLeft, color, isActive, false) + buildRouteStrokes(dRight, color, isActive, false);
  }

  if (route.id === "r5" && pts.length === 4) {
    const dLeft = curvedArcPath(pts[0], pts[1], -0.24);
    const dRight = curvedArcPath(pts[2], pts[3], 0.24);
    return buildRouteStrokes(dLeft, color, isActive, false) + buildRouteStrokes(dRight, color, isActive, false);
  }

  if (pts.length === 2) {
    const bend = route.id === "r9" ? -0.14 : 0.16;
    const d = curvedArcPath(pts[0], pts[1], bend);
    let seal = "";
    if (isActive && isBlocked) {
      const [mx, my] = quadMidpoint(pts[0], pts[1], bend);
      seal = renderBlockedWaxSeal(mx, my, color);
    }
    return buildRouteStrokes(d, color, isActive, isBlocked) + seal;
  }

  const d = buildOrganicSpline(pts, route.id === "r11" ? 1 : -1);
  return buildRouteStrokes(d, color, isActive, isBlocked);
}

function buildStrataBand(s) {
  const x0 = 86;
  const w = 902;
  const x1 = x0 + w;
  const y0 = s.y;
  const y1 = s.y + s.h;

  // Main architectural stratum silhouette
  let silhouettePath = "";
  let architecturalDetail = "";

  if (s.id === "8f") {
    // Tower parapet battlements & central spire crest silhouette
    const battlementPts = [];
    const segW = 28;
    battlementPts.push(`M ${x0} ${y1}`);
    battlementPts.push(`L ${x0} ${y0 + 10}`);
    for (let x = x0; x < x1 - 40; x += segW) {
      if (x >= 245 && x <= 315) {
        // Gryffindor west-tower gable crest
        if (x < 275) {
          battlementPts.push(`L 280 ${y0 - 6}`, `L 314 ${y0 + 8}`);
        }
        continue;
      }
      if (x >= 820 && x <= 905) {
        // Headmaster / Astronomy spire peak
        if (x < 855) {
          battlementPts.push(`L 860 ${y0 - 8}`, `L 900 ${y0 + 8}`);
        }
        continue;
      }
      const merlon = Math.floor((x - x0) / segW) % 2 === 0;
      const topY = merlon ? y0 : y0 + 7;
      battlementPts.push(`L ${x} ${topY}`, `L ${Math.min(x + segW, x1)} ${topY}`);
    }
    battlementPts.push(`L ${x1} ${y0 + 10}`, `L ${x1} ${y1}`, "Z");
    silhouettePath = battlementPts.join(" ");

    // Lancet tower windows across the upper floor
    const winXs = [170, 280, 430, 580, 730, 860];
    architecturalDetail = winXs
      .map(
        (wx) => `
        <path d="M ${wx - 9} ${y0 + 52} L ${wx - 9} ${y0 + 28} Q ${wx} ${y0 + 17} ${wx + 9} ${y0 + 28} L ${wx + 9} ${y0 + 52} Z"
          fill="#dcd6ca" stroke="#b4ab9d" stroke-width="0.9" opacity="0.52" />`
      )
      .join("");
  } else if (s.id === "dungeon") {
    // Vaulted subterranean rocky arches & Black Lake water ripples
    const archW = w / s.archCount;
    const parts = [`M ${x0} ${y0 + 12}`];
    for (let i = 0; i < s.archCount; i++) {
      const ax0 = x0 + i * archW;
      const ax1 = ax0 + archW;
      const amx = (ax0 + ax1) * 0.5;
      parts.push(`Q ${amx} ${y0 - 5} ${ax1} ${y0 + 12}`);
    }
    parts.push(`L ${x1} ${y1}`, `L ${x0} ${y1}`, "Z");
    silhouettePath = parts.join(" ");

    // Lake water ripples on lower-left half + stone groin ribs
    architecturalDetail = `
      <path d="M ${x0 + 24} ${y1 - 24} Q ${x0 + 90} ${y1 - 31} ${x0 + 158} ${y1 - 24} Q ${x0 + 224} ${y1 - 17} ${x0 + 292} ${y1 - 24}"
        fill="none" stroke="#5a6b7a" stroke-width="1.1" opacity="0.48" />
      <path d="M ${x0 + 52} ${y1 - 12} Q ${x0 + 122} ${y1 - 18} ${x0 + 196} ${y1 - 12} Q ${x0 + 266} ${y1 - 6} ${x0 + 340} ${y1 - 12}"
        fill="none" stroke="#5a6b7a" stroke-width="1" opacity="0.4" />
    `;
  } else if (s.id === "deep") {
    // Rugged cavern arch roof & station track sleepers on bottom-left
    const seg = w / s.archCount;
    const parts = [`M ${x0} ${y0 + 10}`];
    for (let i = 0; i < s.archCount; i++) {
      const ax0 = x0 + i * seg;
      const ax1 = ax0 + seg;
      const amx = (ax0 + ax1) * 0.5;
      parts.push(`Q ${amx} ${y0 - 4} ${ax1} ${y0 + 10}`);
    }
    parts.push(`L ${x1} ${y1 - 4}`, `Q ${x0 + w * 0.5} ${y1 + 3} ${x0} ${y1 - 4}`, "Z");
    silhouettePath = parts.join(" ");

    // Delicate railway track line for Hogsmeade Station side
    architecturalDetail = `
      <line x1="${x0 + 14}" y1="${y1 - 14}" x2="${x0 + 210}" y2="${y1 - 14}" stroke="#57534d" stroke-width="1.2" opacity="0.48" />
      <line x1="${x0 + 14}" y1="${y1 - 10}" x2="${x0 + 210}" y2="${y1 - 10}" stroke="#57534d" stroke-width="1" stroke-dasharray="2 7" opacity="0.55" />
    `;
  } else {
    // Mid-floors: Arched colonnade masonry bays
    const colCount = s.archCount;
    const colW = w / colCount;
    const parts = [`M ${x0 + 8} ${y0}`, `L ${x1 - 8} ${y0}`, `L ${x1} ${y0 + 8}`, `L ${x1} ${y1 - 6}`, `L ${x1 - 6} ${y1}`, `L ${x0 + 6} ${y1}`, `L ${x0} ${y1 - 6}`, `L ${x0} ${y0 + 8}`, "Z"];
    silhouettePath = parts.join(" ");

    const colonnade = [];
    for (let i = 0; i < colCount; i++) {
      const cx0 = x0 + i * colW + 8;
      const cx1 = x0 + (i + 1) * colW - 8;
      const cmx = (cx0 + cx1) * 0.5;
      colonnade.push(
        `<path d="M ${cx0} ${y0 + 26} L ${cx0} ${y0 + 14} Q ${cmx} ${y0 + 2} ${cx1} ${y0 + 14} L ${cx1} ${y0 + 26}"
          fill="none" stroke="#b4ab9d" stroke-width="1" opacity="0.55" />`
      );
      if (i > 0) {
        const px = x0 + i * colW;
        colonnade.push(
          `<line x1="${px}" y1="${y0 + 6}" x2="${px}" y2="${y1 - 6}" stroke="#b4ab9d" stroke-width="0.8" stroke-dasharray="3 5" opacity="0.45" />`
        );
      }
    }
    architecturalDetail = colonnade.join("");
  }

  // Antique chamfered plaque for the left stratum label
  const tagCx = 47;
  const tagCy = y0 + s.h / 2;
  const tagPath = scrollCartouchePath(tagCx, tagCy, 66, Math.min(s.h - 4, 82), 5);
  // These two plaques already name the lake and the station on the first line.
  const sub = locale === 'en' ? s.labelSub.split('/')[0] : s.labelSub;

  return `
    <g class="stratum-band">
      <path d="${silhouettePath}" fill="${s.fill}" fill-opacity="0.52" stroke="#b4ab9d" stroke-width="1.2" />
      ${architecturalDetail}
      <path d="${tagPath}" fill="#3a3733" stroke="#8a692b" stroke-width="1.2" />
      <text x="${tagCx}" y="${tagCy - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="#faf8f4">${esc(s.labelTop())}</text>
      <text x="${tagCx}" y="${tagCy + 16}" text-anchor="middle" font-size="9" fill="#dcd6ca">${esc(sub)}</text>
    </g>
  `;
}

function buildHogsmeadeColumn() {
  // Crooked village rooftop ridge crowning the Hogsmeade exit column (x: 998..1184, y: 180..634)
  const ridgePath = [
    "M 998 188",
    "L 1012 174",
    "L 1030 165",
    "L 1046 176",
    "L 1054 166",
    "L 1070 166",
    "L 1076 176",
    "L 1094 160",
    "L 1114 176",
    "L 1128 168",
    "L 1146 162",
    "L 1164 175",
    "L 1178 172",
    "L 1184 188",
    "L 1184 626",
    "Q 1184 634 1176 634",
    "L 1006 634",
    "Q 998 634 998 626",
    "Z",
  ].join(" ");

  return `
    <g class="hogsmeade-column">
      <path d="${ridgePath}" fill="#ede7dc" fill-opacity="0.62" stroke="#8c4a27" stroke-width="1.5" stroke-dasharray="5 3" />
      <image href="assets/map-hogsmeade-village.png" x="1002" y="218" width="178" height="390"
        preserveAspectRatio="xMidYMid slice" opacity="0.28" style="mix-blend-mode:multiply" pointer-events="none" />
      <!-- Chimney & village gable ink accents -->
      <path d="M 1030 165 L 1030 179 M 1094 160 L 1094 179 M 1146 162 L 1146 179"
        stroke="#8c4a27" stroke-width="0.9" opacity="0.45" />
      <rect x="1057" y="158" width="8" height="8" fill="#8c4a27" opacity="0.55" />
      <text x="1091" y="202" text-anchor="middle" font-size="12" font-weight="700" fill="#8c4a27">${esc(t('霍格莫德村出口'))}</text>
      <path d="M 1028 211 Q 1091 215 1154 211" fill="none" stroke="#8c4a27" stroke-width="1" opacity="0.45" />
    </g>
  `;
}

export function renderRoutesSvg(state = {}, { routes = [] } = {}) {
  const activeRoute = routes.find((r) => r.id === state.selectedRouteId) || routes[0];
  if (!activeRoute) {
    return `<svg viewBox="0 0 1200 760" role="img" aria-label="${esc(t('霍格沃茨 12 条路线与密道图谱'))}"></svg>`;
  }

  const activeStyle = KIND_STYLE[activeRoute.kind] || KIND_STYLE.arrival;
  const strataSvg = STRATA.map((s) => buildStrataBand(s)).join("");
  const hogsmeadeColSvg = buildHogsmeadeColumn();

  // Inactive background trajectories (curved, dimmed)
  const bgRoutesSvg = routes
    .filter((r) => r.id !== activeRoute.id)
    .map((r) => buildRoutePathSvg(r, (KIND_STYLE[r.kind] || KIND_STYLE.arrival).color, false))
    .join("");

  // Active 3-stroke trajectory
  const activePathSvg = buildRoutePathSvg(activeRoute, activeStyle.color, true);

  // Active route wax-seal waypoints & scroll cartouche labels
  const stepPts = getStepPoints(activeRoute);
  const stepsSvg = activeRoute.steps
    .map((step, idx) => {
      const pt = stepPts[idx];
      if (!pt) return "";
      const [x, y] = pt;
      const off = getLabelOffset(activeRoute.id, idx, pt);
      const shortLabel = stepCaption(step);
      const text = `${idx + 1}. ${shortLabel}`;
      const pw = approxPillWidth(text, 11);
      const ph = 24;
      const lx = Math.max(92 + pw / 2, Math.min(1184 - pw / 2, x + off.dx));
      const ly = Math.max(68, Math.min(724, y + off.dy));

      const anchorY = ly > y ? ly - ph * 0.5 : ly + ph * 0.5;
      const leaderD = curvedArcPath([x, y], [lx, anchorY], lx >= x ? 0.14 : -0.14);
      const cartoucheD = scrollCartouchePath(lx, ly, pw, ph, 6);

      const isSelected =
        state.selectedType === "location" &&
        Boolean(step.locationId) &&
        state.selectedLocationId === step.locationId;

      return `
        <g class="svg-node ${isSelected ? "selected" : ""} ${step.locationId ? "" : "dimmed"}"
           ${step.locationId ? `data-location-id="${esc(step.locationId)}"` : ""}
           tabindex="0" role="button" aria-label="${esc(step.label)}">
          <path d="${leaderD}" fill="none" stroke="${activeStyle.color}" stroke-width="1.35" stroke-dasharray="2.5 2.5" opacity="0.72" />
          <circle cx="${x}" cy="${y}" r="14.5" fill="${activeStyle.color}" opacity="0.16" />
          <circle class="node-shape" cx="${x}" cy="${y}" r="11.5" fill="${activeStyle.color}" stroke="#faf8f4" stroke-width="2.2" />
          <circle cx="${x}" cy="${y}" r="8.8" fill="none" stroke="#dcd6ca" stroke-width="0.9" opacity="0.82" />
          <text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#faf8f4">${idx + 1}</text>
          <path class="node-pill" d="${cartoucheD}" fill="#faf8f4" stroke="${activeStyle.color}" stroke-width="1.6" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#1a1917">${esc(text)}</text>
        </g>`;
    })
    .join("");

  const name = `${activeRoute.code} · ${activeRoute.name}`;
  const hint = activeRoute.triggerOrPassword ? t('（机关/口令：{0}）', activeRoute.triggerOrPassword) : '';
  const banner = locale === 'en' && approxPillWidth(name + hint, 14) > 1140
    ? `<tspan x="600" y="26">${esc(name)}</tspan><tspan x="600" y="43" font-size="11.5">${esc(hint.trim())}</tspan>`
    : esc(name + hint);

  return `
    <svg viewBox="0 0 1200 760" role="img" aria-label="${esc(t('霍格沃茨 12 条路线与密道图谱'))}">
      ${sharedInkDefs("routes")}
      <rect x="0" y="0" width="1200" height="760" fill="url(#routes-parchment)" />
      <rect x="0" y="0" width="1200" height="760" fill="url(#routes-vignette)" pointer-events="none" />
      <image href="assets/routes-underground-bg.png" x="78" y="46" width="1108" height="692"
        opacity="0.48" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply" pointer-events="none" />
      <image href="assets/marauder-footprints-strip.png" x="420" y="726" width="360" height="24"
        opacity="0.55" preserveAspectRatio="xMidYMid meet" style="mix-blend-mode:multiply" pointer-events="none" />

      <rect x="6" y="6" width="1188" height="748" rx="8" fill="none" stroke="#8a692b" stroke-width="1.6" pointer-events="none" />
      <rect x="11" y="11" width="1178" height="738" rx="5" fill="none" stroke="#b4ab9d" stroke-width="0.8" opacity="0.7" pointer-events="none" />

      <text x="600" y="34" text-anchor="middle" font-size="14" font-weight="700" fill="#1a1917">
        ${banner}
      </text>

      ${strataSvg}
      ${hogsmeadeColSvg}
      ${bgRoutesSvg}
      ${activePathSvg}
      ${stepsSvg}
    </svg>
  `;
}
