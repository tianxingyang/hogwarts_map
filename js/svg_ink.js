/**
 * Shared SVG Ink, Parchment Defs, Curved Trajectory & Architectural Silhouette Helpers
 * Pure, side-effect-free ES module consumed by svg_overview.js, svg_grounds.js,
 * svg_hogsmeade.js, svg_castle.js, and svg_routes.js.
 */

export const DISPLAY_CATEGORY_COLORS = {
  gate_transit: "#8a692b",
  classroom: "#1f4e5f",
  common_room: "#2d5a4c",
  office_admin: "#2c5e54",
  tower: "#334e68",
  grounds: "#36593c",
  hogsmeade: "#8c4a27",
  secret: "#7a2c38",
  movie_landmark: "#57534d",
};

export function getDisplayCategoryColor(categoryId, fallback = "#57534d") {
  return DISPLAY_CATEGORY_COLORS[categoryId] || fallback;
}

function searchText(value) {
  return value.trim().toLowerCase().replace(/[’‘]/g, "'");
}

export function matchesLocation(loc, state) {
  if (state.activeCategory && loc.category !== state.activeCategory) return false;
  if (state.onlyBookVsFilm && !loc.bookVsFilm) return false;
  if (!state.searchQuery) return true;
  const fields = [loc.name, loc.enName, loc.summary, loc.floorLabel, ...(loc.searchAliases || [])];
  return searchText(fields.join(' ')).includes(searchText(state.searchQuery));
}

const CJK_RE = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef（）《》·、：；，。？！“”‘’]/;

function fmt(n) {
  return Number.isInteger(n) ? String(n) : Number(n).toFixed(1).replace(/\.0$/, "");
}

export function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function approxPillWidth(text, fontSize = 11) {
  const s = String(text ?? "");
  let units = 0;
  for (const ch of s) {
    units += CJK_RE.test(ch) ? 1.05 : 0.62;
  }
  return Math.max(68, Math.ceil(units * fontSize + 20));
}

export function curvedArcPath(p1, p2, bend = 0.16) {
  if (!p1 || !p2) return "";
  const [x1, y1] = p1;
  const [x2, y2] = p2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) {
    return `M ${fmt(x1)} ${fmt(y1)}`;
  }
  const cx = (x1 + x2) * 0.5 - dy * bend;
  const cy = (y1 + y2) * 0.5 + dx * bend;
  return `M ${fmt(x1)} ${fmt(y1)} Q ${fmt(cx)} ${fmt(cy)} ${fmt(x2)} ${fmt(y2)}`;
}

export function catmullRomToBezierPath(points, tension = 0.42) {
  if (!Array.isArray(points) || points.length === 0) return "";
  if (points.length === 1) {
    return `M ${fmt(points[0][0])} ${fmt(points[0][1])}`;
  }
  if (points.length === 2) {
    return curvedArcPath(points[0], points[1], Math.max(0.08, Math.min(0.24, tension * 0.38)));
  }

  const n = points.length;
  const factor = tension / 3;
  const parts = [`M ${fmt(points[0][0])} ${fmt(points[0][1])}`];

  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];

    const c1x = p1[0] + (p2[0] - p0[0]) * factor;
    const c1y = p1[1] + (p2[1] - p0[1]) * factor;
    const c2x = p2[0] - (p3[0] - p1[0]) * factor;
    const c2y = p2[1] - (p3[1] - p1[1]) * factor;

    parts.push(
      `C ${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`
    );
  }
  return parts.join(" ");
}

export function sharedInkDefs(prefix = "ink") {
  const p = esc(prefix);
  return `
    <defs>
      <pattern id="${p}-parchment" width="512" height="512" patternUnits="userSpaceOnUse">
        <rect width="512" height="512" fill="#f2efe9" />
        <image href="assets/parchment-bg.png" x="0" y="0" width="512" height="512" opacity="0.42" preserveAspectRatio="xMidYMid slice" />
      </pattern>
      <filter id="${p}-magic-glow" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2000" height="1600">
        <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="blur" />
        <feFlood flood-color="#8a692b" flood-opacity="0.48" result="gold" />
        <feComposite in="gold" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <marker id="${p}-arrow-ink" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1.5 1.8 L 8.5 5 L 1.5 8.2 L 3.4 5 Z" fill="#3a3733" />
      </marker>
      <radialGradient id="${p}-vignette" cx="50%" cy="50%" r="72%">
        <stop offset="58%" stop-color="#f2efe9" stop-opacity="0" />
        <stop offset="100%" stop-color="#57534d" stop-opacity="0.16" />
      </radialGradient>
    </defs>`;
}

export function scrollCartouchePath(cx, cy, w, h, notch = 6) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const x0 = cx - hw;
  const x1 = cx + hw;
  const y0 = cy - hh;
  const y1 = cy + hh;
  const n = Math.max(2, Math.min(notch, w * 0.14, h * 0.34));
  const waist = n * 0.36;

  return [
    `M ${fmt(x0 + n)} ${fmt(y0)}`,
    `L ${fmt(x1 - n)} ${fmt(y0)}`,
    `Q ${fmt(x1 - n * 0.25)} ${fmt(y0 + n * 0.25)} ${fmt(x1)} ${fmt(y0 + n)}`,
    `L ${fmt(x1 - waist)} ${fmt(cy)}`,
    `L ${fmt(x1)} ${fmt(y1 - n)}`,
    `Q ${fmt(x1 - n * 0.25)} ${fmt(y1 - n * 0.25)} ${fmt(x1 - n)} ${fmt(y1)}`,
    `L ${fmt(x0 + n)} ${fmt(y1)}`,
    `Q ${fmt(x0 + n * 0.25)} ${fmt(y1 - n * 0.25)} ${fmt(x0)} ${fmt(y1 - n)}`,
    `L ${fmt(x0 + waist)} ${fmt(cy)}`,
    `L ${fmt(x0)} ${fmt(y0 + n)}`,
    `Q ${fmt(x0 + n * 0.25)} ${fmt(y0 + n * 0.25)} ${fmt(x0 + n)} ${fmt(y0)}`,
    "Z",
  ].join(" ");
}

export function chamberSilhouettePath(x, y, w, h, variant = "chamber") {
  const x0 = x;
  const x1 = x + w;
  const y0 = y;
  const y1 = y + h;
  const cx = x + w * 0.5;

  if (variant === "spire") {
    const sh = Math.min(7, h * 0.2);
    const spw = Math.min(20, w * 0.18);
    const ch = Math.min(4, w * 0.08, h * 0.14);
    return [
      `M ${fmt(cx)} ${fmt(y0)}`,
      `L ${fmt(cx + spw)} ${fmt(y0 + sh)}`,
      `L ${fmt(x1 - ch)} ${fmt(y0 + sh)}`,
      `L ${fmt(x1)} ${fmt(y0 + sh + ch)}`,
      `L ${fmt(x1)} ${fmt(y1 - ch)}`,
      `L ${fmt(x1 - ch)} ${fmt(y1)}`,
      `L ${fmt(x0 + ch)} ${fmt(y1)}`,
      `L ${fmt(x0)} ${fmt(y1 - ch)}`,
      `L ${fmt(x0)} ${fmt(y0 + sh + ch)}`,
      `L ${fmt(x0 + ch)} ${fmt(y0 + sh)}`,
      `L ${fmt(cx - spw)} ${fmt(y0 + sh)}`,
      "Z",
    ].join(" ");
  }

  if (variant === "vault") {
    const ah = Math.min(11, h * 0.26);
    const ch = Math.min(4, w * 0.08, h * 0.14);
    return [
      `M ${fmt(cx)} ${fmt(y0)}`,
      `Q ${fmt(cx + w * 0.38)} ${fmt(y0 + ah * 0.22)} ${fmt(x1)} ${fmt(y0 + ah)}`,
      `L ${fmt(x1)} ${fmt(y1 - ch)}`,
      `L ${fmt(x1 - ch)} ${fmt(y1)}`,
      `L ${fmt(x0 + ch)} ${fmt(y1)}`,
      `L ${fmt(x0)} ${fmt(y1 - ch)}`,
      `L ${fmt(x0)} ${fmt(y0 + ah)}`,
      `Q ${fmt(cx - w * 0.38)} ${fmt(y0 + ah * 0.22)} ${fmt(cx)} ${fmt(y0)}`,
      "Z",
    ].join(" ");
  }

  if (variant === "portal") {
    const ah = Math.min(15, h * 0.34);
    const inset = Math.min(3, w * 0.04);
    return [
      `M ${fmt(cx)} ${fmt(y0)}`,
      `Q ${fmt(x1 - inset)} ${fmt(y0 + ah * 0.12)} ${fmt(x1 - inset)} ${fmt(y0 + ah)}`,
      `L ${fmt(x1 - inset)} ${fmt(y1 - 4)}`,
      `L ${fmt(x1)} ${fmt(y1 - 4)}`,
      `L ${fmt(x1)} ${fmt(y1)}`,
      `L ${fmt(x0)} ${fmt(y1)}`,
      `L ${fmt(x0)} ${fmt(y1 - 4)}`,
      `L ${fmt(x0 + inset)} ${fmt(y1 - 4)}`,
      `L ${fmt(x0 + inset)} ${fmt(y0 + ah)}`,
      `Q ${fmt(x0 + inset)} ${fmt(y0 + ah * 0.12)} ${fmt(cx)} ${fmt(y0)}`,
      "Z",
    ].join(" ");
  }

  // Default: "chamber" — chamfered ancient stone hall with corner pilaster notches
  const ch = Math.min(8, w * 0.12, h * 0.22);
  const s = ch * 0.42;
  return [
    `M ${fmt(x0 + ch)} ${fmt(y0)}`,
    `L ${fmt(x1 - ch)} ${fmt(y0)}`,
    `L ${fmt(x1 - ch)} ${fmt(y0 + s)}`,
    `L ${fmt(x1 - s)} ${fmt(y0 + s)}`,
    `L ${fmt(x1)} ${fmt(y0 + ch)}`,
    `L ${fmt(x1)} ${fmt(y1 - ch)}`,
    `L ${fmt(x1 - s)} ${fmt(y1 - s)}`,
    `L ${fmt(x1 - ch)} ${fmt(y1 - s)}`,
    `L ${fmt(x1 - ch)} ${fmt(y1)}`,
    `L ${fmt(x0 + ch)} ${fmt(y1)}`,
    `L ${fmt(x0 + ch)} ${fmt(y1 - s)}`,
    `L ${fmt(x0 + s)} ${fmt(y1 - s)}`,
    `L ${fmt(x0)} ${fmt(y1 - ch)}`,
    `L ${fmt(x0)} ${fmt(y0 + ch)}`,
    `L ${fmt(x0 + s)} ${fmt(y0 + s)}`,
    `L ${fmt(x0 + ch)} ${fmt(y0 + s)}`,
    "Z",
  ].join(" ");
}

function glyphShell(x, y, color, isSelected, innerSvg) {
  const ring = isSelected
    ? `<circle class="node-halo" cx="${fmt(x)}" cy="${fmt(y)}" r="11.5" fill="none" stroke="#6b2724" stroke-width="1.6" stroke-dasharray="3 2" />`
    : "";
  return `<g class="landmark-glyph">${ring}<g transform="translate(${fmt(x)}, ${fmt(y)})">${innerSvg}</g></g>`;
}

export function groundLandmarkSvg(locId, x, y, color = "#57534d", isSelected = false) {
  const c = esc(color);
  const cream = "#faf8f4";
  const ink = "#1a1917";
  const fill = isSelected ? "#ede7dc" : cream;

  let inner = "";
  switch (locId) {
    case "hogsmeade-station":
      inner = `
        <path class="node-shape" d="M -9 6 L -9 -1 L -10 -1 L 0 -8 L 10 -1 L 9 -1 L 9 6 Z" fill="${c}" stroke="${cream}" stroke-width="1.5" />
        <path d="M -3 6 L -3 1 Q 0 -1.5 3 1 L 3 6 Z" fill="${fill}" />
        <line x1="-10" y1="7.5" x2="10" y2="7.5" stroke="${c}" stroke-width="1.6" stroke-linecap="round" />`;
      break;

    case "black-lake-landing":
      inner = `
        <path class="node-shape" d="M -9 3 Q -3 7 3 4 Q 7 2 10 4 L 8 7 L -8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.3" />
        <path d="M -8 -2 L 7 -2 M -5 -2 L -5 3 M 0 -2 L 0 3 M 5 -2 L 5 3" stroke="${c}" stroke-width="1.6" stroke-linecap="round" />
        <path d="M -4 -5 L 4 -5 L 2 -2 L -2 -2 Z" fill="${fill}" stroke="${c}" stroke-width="1.2" />`;
      break;

    case "black-lake":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.8" fill="${c}" stroke="${cream}" stroke-width="1.6" />
        <path d="M -5.5 0 Q -2.8 -3 0 0 Q 2.8 3 5.5 0 M -4.5 3.5 Q -1.8 1.5 0 3.5 Q 2.2 5.5 4.5 3.5" fill="none" stroke="${cream}" stroke-width="1.3" stroke-linecap="round" />
        <circle cx="0" cy="-3.2" r="2.2" fill="${cream}" />`;
      break;

    case "ivy-curtain-boathouse":
      inner = `
        <path class="node-shape" d="M -9 7 L -9 -2 L 0 -9 L 9 -2 L 9 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.5" />
        <path d="M -3.8 7 L -3.8 2 Q 0 -2 3.8 2 L 3.8 7 Z" fill="${fill}" />
        <path d="M -7 -3 Q -3 -6 0 -3 Q 3 -6 7 -3" fill="none" stroke="${cream}" stroke-width="1.1" />`;
      break;

    case "carriage-road":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.2" fill="${fill}" stroke="${c}" stroke-width="2" />
        <circle cx="0" cy="0" r="2.2" fill="${c}" />
        <path d="M -6.5 0 L 6.5 0 M 0 -6.5 L 0 6.5 M -4.6 -4.6 L 4.6 4.6 M -4.6 4.6 L 4.6 -4.6" stroke="${c}" stroke-width="1.1" />`;
      break;

    case "main-gates":
      inner = `
        <path class="node-shape" d="M -9 8 L -9 -3 L -5 -3 L -5 8 M 5 8 L 5 -3 L 9 -3 L 9 8 M -5 -1 Q 0 -8 5 -1" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <circle cx="-7" cy="-5.5" r="2.2" fill="${c}" stroke="${cream}" stroke-width="1" />
        <circle cx="7" cy="-5.5" r="2.2" fill="${c}" stroke="${cream}" stroke-width="1" />`;
      break;

    case "great-lawn":
      inner = `
        <path class="node-shape" d="M -8 -6 L 8 -6 L 8 1 Q 0 9 0 9 Q 0 9 -8 1 Z" fill="${c}" stroke="${cream}" stroke-width="1.5" />
        <path d="M -4 -1 Q 0 -4 4 -1 Q 0 4 -4 -1 Z" fill="${cream}" opacity="0.85" />`;
      break;

    case "flying-lawn":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.4" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <path d="M -6 5 L 5 -6 M 3 -6 L 6 -3 M -7 6 L -4 3" stroke="${c}" stroke-width="1.7" stroke-linecap="round" />
        <path d="M -5 -4 L 0 -2 L -3 1 Z" fill="${c}" />`;
      break;

    case "greenhouses":
      inner = `
        <path class="node-shape" d="M -10 7 L -10 1 Q -6.5 -5 -3 1 L -3 7 M -3.5 7 L -3.5 -1 Q 0 -8 3.5 -1 L 3.5 7 M 3 7 L 3 1 Q 6.5 -5 10 1 L 10 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <line x1="0" y1="-6.5" x2="0" y2="7" stroke="${cream}" stroke-width="1" />`;
      break;

    case "vegetable-pumpkin-patch":
      inner = `
        <ellipse class="node-shape" cx="-2" cy="2" rx="6.5" ry="5.2" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <ellipse cx="4.5" cy="3" rx="4.2" ry="3.8" fill="${c}" stroke="${cream}" stroke-width="1.2" />
        <path d="M -2 -3 Q -1 -7 2 -7 M -2 -3 L -2 7" fill="none" stroke="${cream}" stroke-width="1.1" />`;
      break;

    case "hagrids-hut":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 0 L 0 -8 L 8 0 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.5" />
        <rect x="4" y="-8" width="2.6" height="5" fill="${c}" stroke="${cream}" stroke-width="1" />
        <circle cx="0" cy="2.5" r="2.2" fill="${fill}" />`;
      break;

    case "quidditch-pitch":
      inner = `
        <ellipse class="node-shape" cx="0" cy="1" rx="9.5" ry="6.2" fill="${fill}" stroke="${c}" stroke-width="2" />
        <circle cx="-4.5" cy="-3.5" r="2" fill="none" stroke="${c}" stroke-width="1.3" />
        <circle cx="0" cy="-5" r="2.2" fill="none" stroke="${c}" stroke-width="1.3" />
        <circle cx="4.5" cy="-3.5" r="2" fill="none" stroke="${c}" stroke-width="1.3" />`;
      break;

    case "forbidden-forest":
      inner = `
        <path class="node-shape" d="M -9 7 L -4.5 -2 L 0 7 M -4 7 L 0 -8 L 4 7 M 0 7 L 4.5 -2 L 9 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" stroke-linejoin="round" />`;
      break;

    case "whomping-willow":
      inner = `
        <path class="node-shape" d="M -2.5 8 L -2 0 Q -8 -3 -9 -7 M 0 0 Q -2 -7 2 -9 M 2 0 Q 7 -4 9 -6 M 2 0 L 2.5 8 Z" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" />
        <circle cx="0" cy="2" r="3" fill="${c}" stroke="${cream}" stroke-width="1.2" />`;
      break;

    case "dragon-pavilion":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.6" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <path d="M -5 4 Q -3 -4 0 -5 Q 3 -4 5 4 Q 0 1 -5 4 Z" fill="${c}" />`;
      break;

    case "stables-paddock":
      inner = `
        <path class="node-shape" d="M -9 7 L -9 -1 L 0 -7 L 9 -1 L 9 7 Z" fill="${fill}" stroke="${c}" stroke-width="1.7" />
        <path d="M -6 3 L 6 3 M -3 0 L -3 7 M 3 0 L 3 7" stroke="${c}" stroke-width="1.3" />`;
      break;

    case "gatehouse-img02":
      inner = `
        <path class="node-shape" d="M -7 8 L -7 -6 L -4 -6 L -4 -4 L -1.5 -4 L -1.5 -6 L 1.5 -6 L 1.5 -4 L 4 -4 L 4 -6 L 7 -6 L 7 8 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -2.5 8 L -2.5 3 Q 0 0.5 2.5 3 L 2.5 8 Z" fill="${fill}" />`;
      break;

    case "beauxbatons-carriage":
      inner = `
        <path class="node-shape" d="M -7 4 L -7 -3 Q 0 -7 7 -3 L 7 4 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <circle cx="-4.5" cy="5.5" r="2.2" fill="${fill}" stroke="${c}" stroke-width="1.3" />
        <circle cx="4.5" cy="5.5" r="2.2" fill="${fill}" stroke="${c}" stroke-width="1.3" />`;
      break;

    case "durmstrang-ship":
      inner = `
        <path class="node-shape" d="M -9 3 L 9 3 L 6 8 L -6 8 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M 0 3 L 0 -8 L 6 -2 L 0 -1 Z" fill="${c}" stroke="${cream}" stroke-width="1.1" />`;
      break;

    case "event-snape-quirrell":
      inner = `
        <polygon class="node-shape" points="0,-9 8.5,0 0,9 -8.5,0" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <path d="M -3.5 3.5 L 3.5 -3.5 M -3.5 -3.5 L 3.5 3.5" stroke="${c}" stroke-width="1.5" stroke-linecap="round" />`;
      break;

    case "event-crouch-discovered":
      inner = `
        <polygon class="node-shape" points="0,-9 8.5,0 0,9 -8.5,0" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <rect x="-3" y="-3.5" width="6" height="7" rx="1" fill="${c}" />`;
      break;

    case "event-harry-patronus":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.4" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <path d="M 0 -5.5 L 1.6 -1.6 L 5.5 0 L 1.6 1.6 L 0 5.5 L -1.6 1.6 L -5.5 0 L -1.6 -1.6 Z" fill="${c}" />`;
      break;

    case "event-dementors-kiss":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.4" fill="${c}" stroke="${cream}" stroke-width="1.6" />
        <path d="M -3 -4 Q 3 -1 0 5 Q -4 1 -3 -4 Z" fill="${cream}" />`;
      break;

    case "event-lupin-transforms":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.4" fill="${fill}" stroke="${c}" stroke-width="1.8" />
        <path d="M -2 -5 A 5 5 0 1 0 5 2 A 3.8 3.8 0 1 1 -2 -5 Z" fill="${c}" />`;
      break;

    case "oak-front-doors":
      inner = `
        <path class="node-shape" d="M -7.5 8 L -7.5 -2 Q 0 -9.5 7.5 -2 L 7.5 8 Z" fill="${c}" stroke="${cream}" stroke-width="1.6" />
        <line x1="0" y1="-6" x2="0" y2="8" stroke="${cream}" stroke-width="1.3" />
        <circle cx="-2.2" cy="2" r="1" fill="${cream}" />
        <circle cx="2.2" cy="2" r="1" fill="${cream}" />`;
      break;

    case "movie-entrance-courtyard":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -5 L 8 -5 L 8 7 L 4 7 L 4 0 Q 0 -3 -4 0 L -4 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />`;
      break;

    case "movie-viaduct":
      inner = `
        <path class="node-shape" d="M -10 -3 L 10 -3 L 10 6 L 7 6 L 7 2 Q 5 0 3 2 L 3 6 L 1.5 6 L 1.5 2 Q 0 0 -1.5 2 L -1.5 6 L -3 6 L -3 2 Q -5 0 -7 2 L -7 6 L -10 6 Z" fill="${c}" stroke="${cream}" stroke-width="1.2" />`;
      break;

    case "movie-stone-bridge":
      inner = `
        <path class="node-shape" d="M -10 -2 L 10 -2 L 10 6 L 5 6 Q 0 -1 -5 6 L -10 6 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />`;
      break;

    case "movie-covered-bridge":
      inner = `
        <path class="node-shape" d="M -10 2 L -7 -4 L 7 -4 L 10 2 L 8 2 L 8 6 L -8 6 L -8 2 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -5 2 L 5 6 M -5 6 L 5 2" stroke="${cream}" stroke-width="1" />`;
      break;

    case "movie-stone-circle":
      inner = `
        <circle class="node-shape" cx="0" cy="0" r="8.5" fill="${fill}" stroke="${c}" stroke-width="1.4" stroke-dasharray="2 1.5" />
        <rect x="-6.5" y="-2" width="2.4" height="5" fill="${c}" />
        <rect x="-1.2" y="-6.5" width="2.4" height="5" fill="${c}" />
        <rect x="4.2" y="-2" width="2.4" height="5" fill="${c}" />
        <rect x="-1.2" y="2" width="2.4" height="5" fill="${c}" />`;
      break;

    case "hogsmeade-village":
      inner = `
        <path class="node-shape" d="M -10 7 L -10 0 L -5 -6 L 0 0 L 5 -6 L 10 0 L 10 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <rect x="-6" y="2" width="3" height="5" fill="${fill}" />
        <rect x="3" y="2" width="3" height="5" fill="${fill}" />`;
      break;

    case "shrieking-shack":
      inner = `
        <path class="node-shape" d="M -8 7 L -9 -1 L -1 -8 L 8 -2 L 7 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -3 1 L 3 4 M -3 4 L 3 1" stroke="${cream}" stroke-width="1.2" />`;
      break;

    case "sirius-cavern":
      inner = `
        <path class="node-shape" d="M -10 7 L -7 -4 L -1 -8 L 6 -5 L 10 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -4 7 L -3.5 2 Q 0 -1 3.5 2 L 4 7 Z" fill="${ink}" />`;
      break;

    case "honeydukes":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -2 L 0 -8 L 8 -2 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -9 -1 L 9 -1 L 8 2 L -8 2 Z" fill="${fill}" stroke="${c}" stroke-width="1" />`;
      break;

    case "zonkos":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -1 L -4 -7 L 0 -2 L 4 -7 L 8 -1 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <circle cx="0" cy="3" r="2" fill="${fill}" />`;
      break;

    case "madam-puddifoots":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -1 Q 0 -8 8 -1 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -3 3 Q 0 0 3 3 Q 0 6 -3 3 Z" fill="${fill}" />`;
      break;

    case "three-broomsticks":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -2 L 0 -8 L 8 -2 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -3 4 L 3 -1 M 1.5 -1 L 3.5 1" stroke="${cream}" stroke-width="1.3" stroke-linecap="round" />`;
      break;

    case "scrivenshafts":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -2 L 0 -8 L 8 -2 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -2 5 L 2 -3 L 3 -1 L -1 5 Z" fill="${cream}" />`;
      break;

    case "gladrags":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -1 L 0 -8 L 8 -1 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <path d="M -3 5 L -1 -1 L 1 -1 L 3 5 Z" fill="${fill}" />`;
      break;

    case "hogsmeade-post-office":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -2 Q 0 -9 8 -2 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <rect x="-4" y="1" width="8" height="4.5" fill="${fill}" />
        <path d="M -4 1 L 0 3.5 L 4 1" fill="none" stroke="${c}" stroke-width="1" />`;
      break;

    case "hogs-head":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -1 L 1 -7 L 8 -1 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <rect x="-3" y="1" width="6" height="4" fill="${fill}" />`;
      break;

    case "dervish-banges":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -2 L 0 -8 L 8 -2 L 8 7 Z" fill="${c}" stroke="${cream}" stroke-width="1.4" />
        <circle cx="0" cy="2" r="2.6" fill="none" stroke="${cream}" stroke-width="1.2" />`;
      break;

    case "stile-end-road":
      inner = `
        <path class="node-shape" d="M -8 7 L -8 -4 M 8 7 L 8 -4 M -9 -1 L 9 -1 M -9 3 L 9 3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" />
        <path d="M -5 7 Q 0 1 5 7" fill="none" stroke="${c}" stroke-width="1.4" />`;
      break;

    default:
      // Architectural archway + banner fallback
      inner = `
        <path class="node-shape" d="M -8 8 L -8 -2 Q 0 -9 8 -2 L 8 8 Z" fill="${c}" stroke="${cream}" stroke-width="1.5" />
        <path d="M -3 8 L -3 2 Q 0 -1 3 2 L 3 8 Z" fill="${fill}" />`;
      break;
  }

  return glyphShell(x, y, color, isSelected, inner);
}
