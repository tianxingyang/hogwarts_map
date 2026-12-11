/**
 * SVG Renderer for View 4: Hogsmeade Village & Outskirts Dedicated Atlas
 * viewBox="0 0 1200 780"
 * Uses dedicated HOGSMEADE_LAYOUT coordinates aligned to assets/hogsmeade-street-map.png.
 */

import {
  esc,
  approxPillWidth,
  catmullRomToBezierPath,
  curvedArcPath,
  sharedInkDefs,
  scrollCartouchePath,
  chamberSilhouettePath,
  groundLandmarkSvg,
  getDisplayCategoryColor,
} from "./svg_ink.js";

const SHORT_VILLAGE_LABELS = {
  "hogsmeade-village": "霍格莫德大街中心",
  "shrieking-shack": "尖叫棚屋",
  "sirius-cavern": "小天狼星藏身山洞",
  "honeydukes": "蜂蜜公爵糖果店",
  "zonkos": "佐科笑料店",
  "madam-puddifoots": "帕笛芙夫人茶馆",
  "three-broomsticks": "三把扫帚酒吧",
  "scrivenshafts": "文人居羽毛笔店",
  "gladrags": "风雅牌巫师服装店",
  "hogsmeade-post-office": "霍格莫德邮局",
  "hogs-head": "猪头酒吧",
  "dervish-banges": "德维斯-班斯用品店",
  "stile-end-road": "道路消失处（见教父）",
};

// Dedicated coordinate table inside viewBox 1200x780 (never reads Grounds inset coords)
export const HOGSMEADE_LAYOUT = {
  "shrieking-shack": { x: 235, y: 195, dx: 0, dy: 27 },
  "sirius-cavern": { x: 735, y: 175, dx: 0, dy: 27 },
  "stile-end-road": { x: 1045, y: 405, dx: 0, dy: -26 },
  "three-broomsticks": { x: 265, y: 468, dx: 0, dy: -26 },
  "honeydukes": { x: 475, y: 468, dx: 0, dy: -26 },
  "zonkos": { x: 685, y: 468, dx: 0, dy: -26 },
  "madam-puddifoots": { x: 895, y: 468, dx: 0, dy: -26 },
  "scrivenshafts": { x: 355, y: 558, dx: 0, dy: 27 },
  "hogsmeade-village": { x: 580, y: 548, dx: 0, dy: 27 },
  "gladrags": { x: 810, y: 558, dx: 0, dy: 27 },
  "hogsmeade-post-office": { x: 320, y: 655, dx: 0, dy: 27 },
  "hogs-head": { x: 580, y: 655, dx: 0, dy: 27 },
  "dervish-banges": { x: 845, y: 655, dx: 0, dy: 27 },
};

function isMatched(loc, state) {
  if (state.activeCategory && loc.category !== state.activeCategory) return false;
  if (state.onlyBookVsFilm && !loc.bookVsFilm) return false;
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    const hay = `${loc.name} ${loc.enName} ${loc.summary} ${loc.floorLabel}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function renderHogsmeadeCompass() {
  return `
    <g id="hogsmeade-compass" pointer-events="none">
      <circle cx="1118" cy="82" r="35" fill="#faf8f4" fill-opacity="0.72" stroke="#8a692b" stroke-width="1" stroke-dasharray="2.5 2.5" />
      <image href="assets/compass-rose.png" x="1081" y="45" width="74" height="74" style="mix-blend-mode:multiply" />
      <text x="1118" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6b2724">N 北</text>
      <text x="1118" y="132" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">S 南</text>
      <text x="1170" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">E 东</text>
      <text x="1066" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">W 西</text>
    </g>
  `;
}

function renderHogsmeadePaths() {
  const highStreetCurve = catmullRomToBezierPath(
    [
      [96, 540],
      [300, 505],
      [580, 535],
      [860, 500],
      [1045, 405],
    ],
    0.45
  );
  const mountainTrail = catmullRomToBezierPath(
    [
      [1045, 405],
      [940, 325],
      [820, 260],
      [735, 175],
    ],
    0.42
  );
  const shackTrail = curvedArcPath([265, 468], [235, 195], -0.2);
  const r8Arc = curvedArcPath([475, 468], [445, 345], -0.14);
  const r10Arc = curvedArcPath([235, 195], [132, 315], 0.16);
  const stationRail = curvedArcPath([890, 695], [1065, 708], 0.08);

  return `
    <g id="hogsmeade-paths" fill="none" pointer-events="none">
      <path d="${highStreetCurve}" stroke="#8c4a27" stroke-width="5" stroke-opacity="0.16" stroke-linecap="round" />
      <path d="${highStreetCurve}" stroke="#8c4a27" stroke-width="1.4" stroke-dasharray="6 5" stroke-opacity="0.48" stroke-linecap="round" />

      <path d="${mountainTrail}" stroke="#57534d" stroke-width="2" stroke-dasharray="5 4" stroke-opacity="0.62" stroke-linecap="round" />
      <path d="${shackTrail}" stroke="#57534d" stroke-width="1.6" stroke-dasharray="4 4" stroke-opacity="0.56" stroke-linecap="round" />

      <path d="${r8Arc}" stroke="#7a2c38" stroke-width="2.2" stroke-dasharray="6 4" stroke-opacity="0.82" class="route-flow-anim" />
      <path d="${r10Arc}" stroke="#7a2c38" stroke-width="2.2" stroke-dasharray="6 4" stroke-opacity="0.82" class="route-flow-anim" />

      <path d="${stationRail}" stroke="#384857" stroke-width="4" stroke-dasharray="2.5 6" stroke-opacity="0.52" />
      <path d="${stationRail}" stroke="#1f4e5f" stroke-width="1.6" stroke-opacity="0.72" />
    </g>
  `;
}

function renderPortals() {
  const portals = [
    {
      attr: 'data-jump-route="r8"',
      cx: 445,
      cy: 345,
      w: 196,
      h: 52,
      color: "#7a2c38",
      title: "女巫密道 · 通往四楼 (R8)",
      sub: "蜂蜜公爵地窖活板门",
      aria: "查看 R8 独眼女巫至蜂蜜公爵密道",
    },
    {
      attr: 'data-jump-route="r10"',
      cx: 132,
      cy: 315,
      w: 196,
      h: 52,
      color: "#7a2c38",
      title: "打人柳隧道 · 通往场地 (R10)",
      sub: "尖叫棚屋地底入口",
      aria: "查看 R10 打人柳至尖叫棚屋密道",
    },
    {
      attr: 'data-enter-region="grounds"',
      cx: 122,
      cy: 704,
      w: 196,
      h: 52,
      color: "#265336",
      title: "← 返回霍格沃茨校园场地",
      sub: "切回校园与周边全景",
      aria: "返回霍格沃茨校园场地视图",
    },
    {
      attr: 'data-jump-location="hogsmeade-station"',
      cx: 1065,
      cy: 704,
      w: 196,
      h: 52,
      color: "#1f4e5f",
      title: "→ 霍格莫德车站（铁路）",
      sub: "霍格沃茨特快终点站",
      aria: "跳转查看霍格莫德车站",
    },
  ];

  return portals
    .map((p) => {
      const d = chamberSilhouettePath(p.cx - p.w / 2, p.cy - p.h / 2, p.w, p.h, "portal");
      return `
        <g class="svg-node region-portal" ${p.attr} tabindex="0" role="button" aria-label="${esc(p.aria)}">
          <path class="node-shape" d="${d}" fill="#faf8f4" fill-opacity="0.96" stroke="${p.color}" stroke-width="1.8" />
          <text x="${p.cx}" y="${p.cy - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${p.color}">${esc(p.title)}</text>
          <text x="${p.cx}" y="${p.cy + 18}" text-anchor="middle" font-size="10" font-weight="600" fill="#57534d">${esc(p.sub)}</text>
        </g>`;
    })
    .join("");
}

export function renderHogsmeadeSvg(state = {}, { categoriesById = new Map(), locations = [] } = {}) {
  const selectedLocId = state.selectedLocationId;
  const villageLocs = locations.filter((l) => l.floorId === "hogsmeade");

  const nodesSvg = villageLocs
    .map((loc) => {
      const pos = HOGSMEADE_LAYOUT[loc.id];
      if (!pos) return "";
      const cat = categoriesById.get(loc.category) || { color: "#8c4a27" };
      const color = getDisplayCategoryColor(loc.category, cat.color);
      const matched = isMatched(loc, state);
      const isSelected = loc.id === selectedLocId;
      const label = SHORT_VILLAGE_LABELS[loc.id] || loc.name;
      const pw = approxPillWidth(label, 11);
      const lx = pos.x + pos.dx;
      const ly = pos.y + pos.dy;
      const leaderEndY = ly > pos.y ? ly - 11 : ly + 11;
      const leaderPath = curvedArcPath([pos.x, pos.y], [lx, leaderEndY], 0.12);
      const pillPath = scrollCartouchePath(lx, ly, pw, 22, 5);
      const glyph = groundLandmarkSvg(loc.id, pos.x, pos.y, color, isSelected);

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <path d="${leaderPath}" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.65" />
          ${glyph}
          <path class="node-shape node-pill" d="${pillPath}"
            fill="${isSelected ? "#ede7dc" : "#faf8f4"}" fill-opacity="0.96"
            stroke="${isSelected ? "#6b2724" : color}" stroke-width="${isSelected ? 2.2 : 1.3}" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#1a1917">${esc(label)}</text>
        </g>`;
    })
    .join("");

  const titleOuter = scrollCartouchePath(195, 54, 316, 58, 8);
  const titleInner = scrollCartouchePath(195, 54, 306, 50, 6);

  return `
    <svg viewBox="0 0 1200 780" role="img" aria-label="霍格莫德村与尖叫棚屋专项地图">
      ${sharedInkDefs("hogsmeade")}
      <rect x="0" y="0" width="1200" height="780" fill="url(#hogsmeade-parchment)" />
      <image href="assets/hogsmeade-street-map.png" x="0" y="0" width="1200" height="780"
        preserveAspectRatio="xMidYMid slice" opacity="0.9" style="mix-blend-mode:multiply" pointer-events="none" />
      <rect x="0" y="0" width="1200" height="780" fill="url(#hogsmeade-vignette)" pointer-events="none" />

      <g pointer-events="none">
        <rect x="10" y="10" width="1180" height="760" rx="4" fill="none" stroke="#8a692b" stroke-width="1.8" opacity="0.78" />
        <rect x="16" y="16" width="1168" height="748" rx="3" fill="none" stroke="#b4ab9d" stroke-width="0.9" />
      </g>

      ${renderHogsmeadeCompass()}
      ${renderHogsmeadePaths()}

      <g id="hogsmeade-title-cartouche" pointer-events="none">
        <path d="${titleOuter}" fill="#faf8f4" fill-opacity="0.95" stroke="#8a692b" stroke-width="1.5" />
        <path d="${titleInner}" fill="none" stroke="#b4ab9d" stroke-width="0.9" stroke-dasharray="4 3" />
        <text x="195" y="46" text-anchor="middle" font-size="13" font-weight="700" fill="#1a1917">霍格莫德村与周边山路详图</text>
        <text x="195" y="70" text-anchor="middle" font-size="10.5" fill="#57534d">英国唯一全巫师村落 · 尖叫棚屋、大街商铺与密道出口</text>
      </g>

      <g id="hogsmeade-portals">${renderPortals()}</g>
      <g id="hogsmeade-pins">${nodesSvg}</g>
    </svg>
  `;
}
