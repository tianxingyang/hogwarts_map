/**
 * SVG Renderer for View 2: Castle Elevation (10 Floors + 5 Towers) & Per-Floor Architectural Plans
 * - Elevation: viewBox="0 0 1280 980"
 * - Floorplan: viewBox="0 0 1000 620" (faithful img20 layout on 1f + architectural chambers + crossRefs portals)
 */

import {
  esc,
  approxPillWidth,
  curvedArcPath,
  sharedInkDefs,
  scrollCartouchePath,
  chamberSilhouettePath,
  getDisplayCategoryColor,
} from "./svg_ink.js";
import { getFloorBackdrop } from "./art_catalog.js";

const SHORT_ELEV_LABELS = {
  "oak-front-doors": "橡木大门",
  "entrance-hall": "门厅",
  "house-hourglasses": "计分沙漏",
  "marble-staircase": "大理石楼梯",
  "great-hall": "大礼堂",
  "violet-rear-chamber": "维奥莱特小室",
  "broom-cupboard": "扫帚间",
  "waiting-chamber": "新生等候室",
  "classroom-11": "十一号教室",
  "filchs-office": "费尔奇办公室",
  "girls-bathroom-1f": "一楼女厕",
  "staffroom": "教工休息室",
  "dada-classroom": "黑魔法防御术教室",
  "transfiguration-classroom": "变形术教室",
  "history-of-magic-classroom": "魔法史教室",
  "muggle-studies-classroom": "麻瓜研究教室",
  "hospital-wing": "校医务室(密室期)",
  "petrified-corridor": "石化走廊",
  "moaning-myrtle-bathroom": "桃金娘女生盥洗室",
  "headmaster-entrance": "校长室入口(石头怪兽)",
  "dada-office": "DADA教师办公室",
  "mcgonagall-office": "麦格教授办公室",
  "charms-classroom": "魔咒课教室",
  "trophy-room": "奖品陈列室与盔甲廊",
  "umbridge-office": "乌姆里奇办公室",
  "forbidden-corridor-4f": "四楼右侧禁区走廊",
  "one-eyed-witch": "独眼驼背女巫雕像",
  "gryffindor-shortcut-4f": "四楼格兰芬多捷径",
  "library": "图书馆（含禁书区）",
  "mirror-of-erised-room": "厄里斯魔镜废弃教室",
  "student-bathroom-5f": "五楼学生盥洗室",
  "tapestry-shortcut-5f": "五楼->二楼挂毯近路",
  "collapsed-hogsmeade-passage": "废弃镜后密道(已塌)",
  "gryffindor-shortcut-5f": "五楼格兰芬多捷径",
  "prefects-bathroom": "级长盥洗室（糊涂波里斯）",
  "gregory-corridor": "东侧沼泽走廊（格雷戈里）",
  "slughorn-office": "斯拉格霍恩办公室",
  "boys-bathroom-7f": "七楼男生盥洗室",
  "gryffindor-common-room": "格兰芬多休息室",
  "flitwick-office": "弗立维办公室",
  "headmaster-office": "校长办公室",
  "room-of-requirement": "有求必应屋",
  "potions-classroom": "魔药课教室",
  "snapes-office": "斯内普办公室",
  "slytherin-common-room": "斯莱特林休息室",
  "kitchens": "厨房（银碗绿梨）",
  "hufflepuff-common-room": "赫奇帕奇休息室",
  "philosophers-stone-chambers": "藏魔法石的房间（七层关卡）",
  "chamber-of-secrets": "地下深处密室（蛇怪）",
  "gryffindor-tower": "格兰芬多塔楼（男女生宿舍）",
  "ravenclaw-tower": "拉文克劳塔楼（鹰环问答）",
  "astronomy-tower": "天文塔（最高塔楼）",
  "west-tower-owlery": "西塔楼与猫头鹰棚屋",
  "north-tower-divination": "北塔楼（占卜课/特里劳妮）",
  "movie-moving-staircases": "移动楼梯塔(#4)",
  "movie-quad-courtyard": "四合院/中庭(#5/#25)",
  "movie-clock-tower": "时钟广场/钟塔(#10/#20)",
  "movie-central-tower": "中央塔(#18)",
  "movie-long-gallery": "长廊(#19)",
  "movie-bridge-24": "空中连桥(#24)",
  "movie-dark-tower": "黑塔(#16 · 电影关押小天狼星)",
};

const ELEVATION_BANDS = [
  { id: "8f", cn: "八楼", uk: "7th F", y: 42, h: 84, fill: "#f2efe9" },
  { id: "7f", cn: "七楼", uk: "6th F", y: 132, h: 84, fill: "#faf8f4" },
  { id: "6f", cn: "六楼", uk: "5th F", y: 222, h: 84, fill: "#f2efe9" },
  { id: "5f", cn: "五楼", uk: "4th F", y: 312, h: 84, fill: "#faf8f4" },
  { id: "4f", cn: "四楼", uk: "3rd F", y: 402, h: 84, fill: "#f2efe9" },
  { id: "3f", cn: "三楼", uk: "2nd F", y: 492, h: 82, fill: "#faf8f4" },
  { id: "2f", cn: "二楼", uk: "1st F", y: 580, h: 86, fill: "#f2efe9" },
  { id: "1f", cn: "一楼", uk: "GF", y: 672, h: 84, fill: "#ede7dc" },
  { id: "dungeon", cn: "地下", uk: "地牢/厨", y: 762, h: 82, fill: "#e7e2d8" },
  { id: "deep", cn: "深处", uk: "Deep", y: 850, h: 84, fill: "#dcd6ca" },
];

function getPillDims(loc) {
  if (loc.floorId === "1f") return { w: 118, h: 28, fs: 10.5 };
  if (loc.floorId === "dungeon") return { w: 138, h: 32, fs: 10.5 };
  if (loc.floorId === "8f") return { w: 186, h: 36, fs: 11 };
  if (loc.floorId === "2f") return { w: 172, h: 32, fs: 10.5 };
  if (loc.floorId === "3f") return { w: 204, h: 36, fs: 11 };
  if (loc.floorId === "4f" || loc.floorId === "5f") return { w: 214, h: 31, fs: 10.5 };
  if (loc.floorId === "6f" || loc.floorId === "7f" || loc.floorId === "deep") return { w: 260, h: 38, fs: 11.5 };
  if (loc.floorId === "towers") {
    if (loc.category === "tower") return { w: 296, h: 42, fs: 11.5 };
    if (loc.id === "movie-dark-tower") return { w: 260, h: 38, fs: 11 };
    return { w: 158, h: 38, fs: 10.5 };
  }
  return { w: 160, h: 32, fs: 11 };
}

function getElevationVariant(loc) {
  if (loc.floorId === "towers" || loc.floorId === "8f") return "spire";
  if (loc.id === "great-hall" || loc.floorId === "dungeon" || loc.floorId === "deep") return "vault";
  return "chamber";
}

function getFloorplanVariant(floorId) {
  if (floorId === "towers") return "spire";
  if (floorId === "deep" || floorId === "dungeon" || floorId === "8f") return "vault";
  return "chamber";
}

function isLocMatched(loc, state) {
  if (state.activeCategory && loc.category !== state.activeCategory) return false;
  if (state.onlyBookVsFilm && !loc.bookVsFilm) return false;
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    const hay = `${loc.name} ${loc.enName} ${loc.summary} ${loc.floorLabel}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function fitTextSize(text, maxWidth, candidates = [13, 12, 11, 10]) {
  for (const fs of candidates) {
    if (approxPillWidth(text, fs) <= maxWidth) return fs;
  }
  return candidates[candidates.length - 1];
}

function splitChamberTitle(name, maxWidth) {
  if (approxPillWidth(name, 10.5) <= maxWidth) {
    const fs = fitTextSize(name, maxWidth, [13, 12, 11.5, 10.5]);
    return { lines: [name], fs };
  }
  const parenIdx = name.indexOf("（");
  if (parenIdx > 2) {
    const l1 = name.slice(0, parenIdx).trim();
    const l2 = name.slice(parenIdx).trim();
    const fs = Math.min(
      fitTextSize(l1, maxWidth, [12, 11, 10]),
      fitTextSize(l2, maxWidth, [11, 10, 9.5])
    );
    return { lines: [l1, l2], fs };
  }
  const mid = Math.ceil(name.length / 2);
  return { lines: [name.slice(0, mid), name.slice(mid)], fs: 10 };
}

function clampSummaryToWidth(summary, maxWidth, fontSize = 10.5) {
  const s = String(summary ?? "");
  if (approxPillWidth(s, fontSize) <= maxWidth) return s;
  let end = s.length;
  while (end > 4 && approxPillWidth(s.slice(0, end) + "…", fontSize) > maxWidth) {
    end--;
  }
  return s.slice(0, Math.max(4, end)) + "…";
}

function cornerRivetsSvg(x, y, w, h, color = "#8a692b") {
  const r = 1.6;
  const o = 7;
  return `
    <g fill="${color}" opacity="0.45" pointer-events="none">
      <circle cx="${x + o}" cy="${y + o}" r="${r}" />
      <circle cx="${x + w - o}" cy="${y + o}" r="${r}" />
      <circle cx="${x + o}" cy="${y + h - o}" r="${r}" />
      <circle cx="${x + w - o}" cy="${y + h - o}" r="${r}" />
    </g>`;
}

function elevationCastleRoofAndWallsSvg() {
  // Flanked turrets rise up to y=14 outside the centered title text span (x=210..698)
  return `
    <g pointer-events="none">
      <!-- Crowning Pitched Slate Roofs, Battlements & Flanking Spires above 8F (y=42) -->
      <path d="M 52 42 L 58 26 L 78 13 L 98 26 L 106 42 Z" fill="#384857" stroke="#1a1917" stroke-width="1.3" />
      <line x1="78" y1="6" x2="78" y2="14" stroke="#1a1917" stroke-width="1.4" />
      <circle cx="78" cy="6" r="1.8" fill="#8a692b" />
      <path d="M 106 42 L 138 29 L 170 42 Z" fill="#57534d" stroke="#1a1917" stroke-width="1.2" />

      <path d="M 176 42 L 176 35 L 194 35 L 194 40 L 214 40 L 214 35 L 234 35 L 234 40 L 254 40 L 254 35 L 274 35 L 274 40
               L 454 34 L 634 40 L 634 35 L 654 35 L 654 40 L 674 40 L 674 35 L 694 35 L 694 40 L 714 40 L 714 35 L 732 35 L 732 42 Z"
            fill="#857c6e" fill-opacity="0.42" stroke="#57534d" stroke-width="1.1" />

      <path d="M 738 42 L 770 29 L 802 42 Z" fill="#57534d" stroke="#1a1917" stroke-width="1.2" />
      <path d="M 802 42 L 810 26 L 830 13 L 850 26 L 856 42 Z" fill="#384857" stroke="#1a1917" stroke-width="1.3" />
      <line x1="830" y1="6" x2="830" y2="14" stroke="#1a1917" stroke-width="1.4" />
      <circle cx="830" cy="6" r="1.8" fill="#8a692b" />

      <!-- Outer Castle Ashlar Buttress Walls (1F-8F) -->
      <path d="M 52 42 L 58 42 L 58 756 L 50 756 L 50 672 L 52 672 Z" fill="#dcd6ca" stroke="#57534d" stroke-width="1.1" />
      <path d="M 850 42 L 856 42 L 858 756 L 850 756 Z" fill="#dcd6ca" stroke="#57534d" stroke-width="1.1" />
    </g>
  `;
}

function elevationBandSvg(band, isFloorActive) {
  const isUpper = band.id !== "dungeon" && band.id !== "deep";
  const strokeCol = isFloorActive ? "#6b2724" : isUpper ? "#b4ab9d" : "#857c6e";
  const strokeW = isFloorActive ? 2.4 : 1.25;

  let tierBackdrop = "";
  if (isUpper) {
    // Architectural beveled stone chamber shell + subtle Gothic lancet window tracery
    tierBackdrop = `
      <path d="M 58 ${band.y + 4} L 64 ${band.y} L 844 ${band.y} L 850 ${band.y + 4} L 850 ${band.y + band.h - 4} L 844 ${band.y + band.h} L 64 ${band.y + band.h} L 58 ${band.y + band.h - 4} Z"
        fill="${band.fill}" fill-opacity="0.68" stroke="${strokeCol}" stroke-width="${strokeW}" />
      <g stroke="#8a692b" stroke-opacity="0.16" fill="none" stroke-width="1" pointer-events="none">
        <path d="M 110 ${band.y + band.h - 6} L 110 ${band.y + 22} Q 125 ${band.y + 8} 140 ${band.y + 22} L 140 ${band.y + band.h - 6}" />
        <path d="M 439 ${band.y + band.h - 6} L 439 ${band.y + 22} Q 454 ${band.y + 8} 469 ${band.y + 22} L 469 ${band.y + band.h - 6}" />
        <path d="M 768 ${band.y + band.h - 6} L 768 ${band.y + 22} Q 783 ${band.y + 8} 798 ${band.y + 22} L 798 ${band.y + band.h - 6}" />
      </g>`;

    // Beveled stone masonry floor slab separating upper floors
    if (band.id !== "1f") {
      const slabY = band.y + band.h;
      tierBackdrop += `
        <g pointer-events="none">
          <path d="M 54 ${slabY} L 854 ${slabY} L 850 ${slabY + 6} L 58 ${slabY + 6} Z"
            fill="#d1cabe" stroke="#57534d" stroke-width="0.9" />
          <path d="M 150 ${slabY} L 150 ${slabY + 6} M 290 ${slabY} L 290 ${slabY + 6} M 454 ${slabY} L 454 ${slabY + 6} M 618 ${slabY} L 618 ${slabY + 6} M 758 ${slabY} L 758 ${slabY + 6}"
            stroke="#857c6e" stroke-opacity="0.45" stroke-width="0.9" />
        </g>`;
    }
  } else {
    // Subterranean rough-hewn cavern arches for dungeon & deep
    const y0 = band.y;
    const y1 = band.y + band.h;
    tierBackdrop = `
      <path d="M 56 ${y1} L 54 ${y0 + 18} Q 140 ${y0 + 2} 220 ${y0 + 12} Q 340 ${y0 - 2} 454 ${y0 + 10} Q 570 ${y0 - 2} 690 ${y0 + 12} Q 780 ${y0 + 2} 854 ${y0 + 18} L 852 ${y1} Z"
        fill="${band.fill}" fill-opacity="0.72" stroke="${strokeCol}" stroke-width="${strokeW}" />
      <g stroke="#57534d" stroke-opacity="0.22" fill="none" stroke-width="1.1" pointer-events="none">
        <path d="M 78 ${y1 - 4} Q 155 ${y0 + 10} 232 ${y1 - 4}" />
        <path d="M 330 ${y1 - 4} Q 454 ${y0 + 8} 578 ${y1 - 4}" />
        <path d="M 676 ${y1 - 4} Q 753 ${y0 + 10} 830 ${y1 - 4}" />
        ${
          band.id === "deep"
            ? `<path d="M 80 ${y1 - 8} Q 180 ${y1 - 12} 280 ${y1 - 8} Q 380 ${y1 - 4} 480 ${y1 - 8} Q 580 ${y1 - 12} 680 ${y1 - 8} Q 760 ${y1 - 5} 830 ${y1 - 8}" stroke="#1f4e5f" stroke-opacity="0.28" />`
            : ""
        }
      </g>`;
  }

  // Left Floor Tab Cartouche
  const tabCy = band.y + band.h / 2;
  const tabFill = isFloorActive ? "#6b2724" : "#3a3733";
  const tabPath = scrollCartouchePath(28, tabCy, 44, band.h - 2, 4);

  return `
    <g>
      ${tierBackdrop}
      <path d="${tabPath}" fill="${tabFill}" stroke="#8a692b" stroke-width="${isFloorActive ? 1.5 : 0.9}" />
      <text x="28" y="${tabCy - 8}" text-anchor="middle" font-size="11" font-weight="700" fill="#faf8f4">${esc(band.cn)}</text>
      <text x="28" y="${tabCy + 16}" text-anchor="middle" font-size="9.5" fill="#dcd6ca">${esc(band.uk)}</text>
    </g>`;
}

function elevationTowersAndBlueprintSvg(towersPanelActive) {
  const borderCol = towersPanelActive ? "#6b2724" : "#b4ab9d";
  const borderW = towersPanelActive ? 2.4 : 1.5;

  return `
    <g pointer-events="none">
      <!-- Five Towers Pointed Spire Roofs & Lancet Motifs (clear of y=25 header text) -->
      <path d="M 878 42 L 896 16 L 914 42 Z" fill="#384857" stroke="#1a1917" stroke-width="1.2" />
      <line x1="896" y1="8" x2="896" y2="16" stroke="#1a1917" stroke-width="1.2" />
      <path d="M 918 42 L 932 25 L 946 42 Z" fill="#57534d" stroke="#1a1917" stroke-width="1.1" />
      <path d="M 1190 42 L 1204 25 L 1218 42 Z" fill="#57534d" stroke="#1a1917" stroke-width="1.1" />
      <path d="M 1222 42 L 1240 16 L 1258 42 Z" fill="#384857" stroke="#1a1917" stroke-width="1.2" />
      <line x1="1240" y1="8" x2="1240" y2="16" stroke="#1a1917" stroke-width="1.2" />

      <!-- Five Towers Gothic Gallery Frame -->
      <path d="M 874 52 Q 874 42 884 42 L 1252 42 Q 1262 42 1262 52 L 1262 532 L 1254 540 L 882 540 L 874 532 Z"
        fill="#f2efe9" fill-opacity="0.76" stroke="${borderCol}" stroke-width="${borderW}" />
      <image href="assets/scene-ravenclaw-astronomy.png" x="884" y="64" width="368" height="218"
        preserveAspectRatio="xMidYMid meet" opacity="0.24" style="mix-blend-mode:multiply" />
      <g stroke="#8a692b" stroke-opacity="0.18" fill="none" stroke-width="1.1">
        <path d="M 906 530 L 906 72 Q 1068 44 1230 72 L 1230 530" />
        <path d="M 932 520 L 932 108 Q 950 86 968 108 L 968 520" />
        <path d="M 1168 520 L 1168 108 Q 1186 86 1204 108 L 1204 520" />
      </g>
      ${cornerRivetsSvg(874, 42, 388, 498)}

      <!-- Film 29-Point Antique Blueprint Cartouche -->
      <path d="${chamberSilhouettePath(874, 558, 388, 376, "chamber")}"
        fill="#eaeff2" fill-opacity="0.8" stroke="#384857" stroke-width="1.6" />
      <image href="assets/scene-clocktower-courtyard.png" x="884" y="610" width="368" height="280"
        preserveAspectRatio="xMidYMid meet" opacity="0.22" style="mix-blend-mode:multiply" />
      <path d="${chamberSilhouettePath(880, 564, 376, 364, "chamber")}"
        fill="none" stroke="#5a6b7a" stroke-width="0.9" stroke-dasharray="4 3" />
      <g stroke="#5a6b7a" stroke-opacity="0.14" stroke-width="0.8">
        <line x1="884" y1="654" x2="1252" y2="654" />
        <line x1="884" y1="730" x2="1252" y2="730" />
        <line x1="884" y1="806" x2="1252" y2="806" />
        <line x1="884" y1="882" x2="1252" y2="882" />
        <line x1="1068" y1="596" x2="1068" y2="924" />
      </g>
      <path d="${scrollCartouchePath(1068, 578, 256, 24, 6)}"
        fill="#dce3e8" stroke="#384857" stroke-width="1.2" />
      <text x="1068" y="582" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1f4e5f">
        电影 29 点布局 · 塔楼与庭院架构
      </text>
    </g>
  `;
}

function elevationConnectorsSvg() {
  const trajectories = [
    { p1: [200, 533], p2: [575, 83], bend: -0.18, color: "#8a692b" },
    { p1: [165, 464], p2: [280, 893], bend: -0.22, color: "#7a2c38" },
    { p1: [695, 644], p2: [640, 893], bend: 0.22, color: "#7a2c38" },
  ];

  const items = trajectories
    .map(({ p1, p2, bend, color }) => {
      const d = curvedArcPath(p1, p2, bend);
      return `
        <path d="${d}" stroke="${color}" stroke-width="5.5" stroke-opacity="0.14" stroke-linecap="round" />
        <path d="${d}" stroke="${color}" stroke-width="1.7" stroke-dasharray="5 4" stroke-opacity="0.72" stroke-linecap="round" />
        <g>
          <circle cx="${p1[0]}" cy="${p1[1]}" r="5.5" fill="#faf8f4" stroke="#8a692b" stroke-width="1.6" />
          <circle cx="${p1[0]}" cy="${p1[1]}" r="2.3" fill="${color}" />
          <circle cx="${p2[0]}" cy="${p2[1]}" r="5.5" fill="#faf8f4" stroke="#8a692b" stroke-width="1.6" />
          <circle cx="${p2[0]}" cy="${p2[1]}" r="2.3" fill="${color}" />
        </g>`;
    })
    .join("");

  return `<g fill="none" pointer-events="none">${items}</g>`;
}

export function renderCastleElevationSvg(state, { categoriesById, locations }) {
  const selectedId = state.selectedLocationId;
  const activeFloor = state.activeFloor;
  const elevLocs = locations.filter((l) => l.elevationPos);

  const bandsSvg = ELEVATION_BANDS.map((band) =>
    elevationBandSvg(band, activeFloor === band.id)
  ).join("");

  const towersPanelSvg = elevationTowersAndBlueprintSvg(activeFloor === "towers");
  const connectorsSvg = elevationConnectorsSvg();

  const nodesSvg = elevLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#57534d" };
      const color = getDisplayCategoryColor(loc.category, cat.color);
      const matched = isLocMatched(loc, state);
      const isSelected = loc.id === selectedId;
      const { x, y } = loc.elevationPos;
      const { w, h, fs } = getPillDims(loc);
      const px = x - w / 2;
      const py = y - h / 2;
      const variant = getElevationVariant(loc);
      const shapePath = chamberSilhouettePath(px, py, w, h, variant);
      const label = SHORT_ELEV_LABELS[loc.id] || loc.name;
      const stripeTop = variant === "spire" ? py + 7 : variant === "vault" ? py + 9 : py + 5;
      const stripeH = Math.max(10, h - (stripeTop - py) - 5);

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          ${
            isSelected
              ? `<path class="node-halo" d="${chamberSilhouettePath(px - 3, py - 3, w + 6, h + 6, variant)}" fill="none" stroke="#8a692b" stroke-width="3" opacity="0.55" />`
              : ""
          }
          <path class="node-shape node-pill" d="${shapePath}"
            fill="${isSelected ? "#ede7dc" : "#faf8f4"}"
            stroke="${isSelected ? "#6b2724" : color}" stroke-width="${isSelected ? 2.5 : 1.45}" />
          <rect x="${px + 4}" y="${stripeTop}" width="4.5" height="${stripeH}" rx="2" fill="${color}" />
          <text x="${x + 3}" y="${y + 4}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#1a1917">${esc(label)}</text>
        </g>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 1280 980" role="img" aria-label="霍格沃茨城堡十层与五大塔楼立体纵览图">
      ${sharedInkDefs("castle-elev")}
      <rect x="0" y="0" width="1280" height="980" fill="url(#castle-elev-parchment)" />
      <rect x="0" y="0" width="1280" height="980" fill="url(#castle-elev-vignette)" pointer-events="none" />
      <image href="assets/castle-cutaway-bg.png" x="34" y="20" width="842" height="908"
        preserveAspectRatio="xMidYMid slice" opacity="0.38" style="mix-blend-mode:multiply" pointer-events="none" />
      <image href="assets/castle-watermark.png" x="892" y="210" width="352" height="352" opacity="0.16" style="mix-blend-mode:multiply" pointer-events="none" />
      <rect x="5" y="5" width="1270" height="970" rx="6" fill="none" stroke="#8a692b" stroke-width="1.6" pointer-events="none" />
      <rect x="10" y="10" width="1260" height="960" rx="4" fill="none" stroke="#b4ab9d" stroke-width="0.9" pointer-events="none" />

      <text x="454" y="25" text-anchor="middle" font-size="14" font-weight="700" fill="#1a1917">
        城堡主楼十层立体纵览（中译一至八楼 = 英制 Ground–7th Floor）
      </text>
      <text x="1068" y="25" text-anchor="middle" font-size="14" font-weight="700" fill="#1a1917">
        五大塔楼索引与电影建筑补充
      </text>
      ${elevationCastleRoofAndWallsSvg()}
      ${bandsSvg}
      ${towersPanelSvg}
      ${connectorsSvg}
      ${nodesSvg}
      <text x="640" y="960" text-anchor="middle" font-size="11" fill="#57534d">
        提示：点击任意建筑轮廓查看考据详情；切换上方“分层平面细节”可查看一楼 img20 门厅布局及跨层传送门
      </text>
    </svg>
  `;
}

function renderOneFloorImg20Svg(state, { categoriesById, locations }) {
  const selectedId = state.selectedLocationId;
  const floor1Locs = locations.filter((l) => l.floorId === "1f" && l.floorPos);
  const byId = new Map(floor1Locs.map((l) => [l.id, l]));

  const nodeAttr = (loc) => {
    const matched = isLocMatched(loc, state);
    const isSelected = loc.id === selectedId;
    return `class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}" data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}"`;
  };

  const strokeFor = (loc, fallback) => (loc.id === selectedId ? "#6b2724" : fallback);
  const strokeWFor = (loc, fallback = 1.6) => (loc.id === selectedId ? 2.8 : fallback);

  const classroom11 = byId.get("classroom-11");
  const waiting = byId.get("waiting-chamber");
  const entrance = byId.get("entrance-hall");
  const oak = byId.get("oak-front-doors");
  const hourglass = byId.get("house-hourglasses");
  const stair = byId.get("marble-staircase");
  const filch = byId.get("filchs-office");
  const broom = byId.get("broom-cupboard");
  const hall = byId.get("great-hall");
  const violet = byId.get("violet-rear-chamber");
  const bath1f = byId.get("girls-bathroom-1f");
  const staff = byId.get("staffroom");

  const cBath = getDisplayCategoryColor(bath1f.category, "#8a692b");
  const cStaff = getDisplayCategoryColor(staff.category, "#2c5e54");

  const houseTables = [
    { x: 703, name: "斯莱特林", accent: "#265336" },
    { x: 763, name: "拉文克劳", accent: "#1f4e5f" },
    { x: 823, name: "赫奇帕奇", accent: "#8a692b" },
    { x: 883, name: "格兰芬多", accent: "#6b2724" },
  ];

  const hourglassCols = [
    { cx: 520, fill: "#265336" },
    { cx: 550, fill: "#b38e49" },
    { cx: 580, fill: "#1f4e5f" },
    { cx: 610, fill: "#6b2724" },
  ];

  return `
    <svg viewBox="0 0 1000 620" role="img" aria-label="一楼（英制 Ground Floor）门厅与大礼堂平面考据图">
      ${sharedInkDefs("castle-1f")}
      <rect x="0" y="0" width="1000" height="620" fill="url(#castle-1f-parchment)" />
      <rect x="0" y="0" width="1000" height="620" fill="url(#castle-1f-vignette)" pointer-events="none" />
      <image href="assets/castle-greathall-plan.png" x="110" y="40" width="780" height="540"
        preserveAspectRatio="xMidYMid meet" opacity="0.18" style="mix-blend-mode:multiply" pointer-events="none" />
      <rect x="8" y="8" width="984" height="604" rx="6" fill="none" stroke="#8a692b" stroke-width="1.6" pointer-events="none" />
      <rect x="13" y="13" width="974" height="594" rx="4" fill="none" stroke="#b4ab9d" stroke-width="0.9" pointer-events="none" />
      ${cornerRivetsSvg(8, 8, 984, 604)}

      <!-- Header Cartouche -->
      <path d="${scrollCartouchePath(500, 26, 480, 26, 7)}" fill="#faf8f4" stroke="#b4ab9d" stroke-width="1.2" />
      <text x="500" y="30" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1a1917">
        一楼（英制 Ground Floor）· 门厅与大礼堂平面考据图（据 img20 还原）
      </text>

      <!-- Upper-Left Wing: 1F Girls' Bathroom & Staffroom -->
      <g ${nodeAttr(bath1f)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(35, 55, 175, 82, "chamber")}"
          fill="#faf8f4" stroke="${strokeFor(bath1f, cBath)}" stroke-width="${strokeWFor(bath1f)}" />
        ${cornerRivetsSvg(35, 55, 175, 82)}
        <text x="122" y="87" text-anchor="middle" font-size="12" font-weight="700" fill="#1a1917">一楼女生盥洗室</text>
        <text x="122" y="111" text-anchor="middle" font-size="10.5" fill="#57534d">山地巨怪事件地</text>
      </g>

      <g ${nodeAttr(staff)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(235, 55, 175, 82, "chamber")}"
          fill="#faf8f4" stroke="${strokeFor(staff, cStaff)}" stroke-width="${strokeWFor(staff)}" />
        ${cornerRivetsSvg(235, 55, 175, 82)}
        <text x="322" y="87" text-anchor="middle" font-size="12" font-weight="700" fill="#1a1917">教工休息室</text>
        <text x="322" y="111" text-anchor="middle" font-size="10.5" fill="#57534d">木板墙 · 博格特衣柜</text>
      </g>

      <!-- Left Corridor & Classroom 11 (img20 left wing) -->
      <g ${nodeAttr(classroom11)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(35, 265, 195, 165, "chamber")}"
          fill="#e7e2d8" stroke="${strokeFor(classroom11, "#1f4e5f")}" stroke-width="${strokeWFor(classroom11, 2)}" />
        <!-- Thick Masonry Corridor Partitions per img20 -->
        <path d="${chamberSilhouettePath(44, 274, 54, 54, "chamber")}" fill="#dcd6ca" stroke="#57534d" stroke-width="1" />
        <path d="${chamberSilhouettePath(104, 274, 54, 54, "chamber")}" fill="#dcd6ca" stroke="#57534d" stroke-width="1" />
        <path d="${chamberSilhouettePath(164, 274, 56, 54, "chamber")}" fill="#d0ddd2" stroke="#265336" stroke-width="1.2" />
        <path d="${chamberSilhouettePath(44, 362, 54, 58, "chamber")}" fill="#dcd6ca" stroke="#57534d" stroke-width="1" />
        <path d="${chamberSilhouettePath(104, 362, 54, 58, "chamber")}" fill="#dcd6ca" stroke="#57534d" stroke-width="1" />
        <path d="${chamberSilhouettePath(164, 362, 56, 58, "chamber")}" fill="#dcd6ca" stroke="#57534d" stroke-width="1" />
        <text x="132" y="350" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1f4e5f">
          左侧教室走廊 · 十一号教室
        </text>
        <text x="68" y="253" text-anchor="middle" font-size="10.5" font-weight="600" fill="#57534d">↖ 通往院子</text>
      </g>

      <!-- Waiting Chamber -->
      <g ${nodeAttr(waiting)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(250, 240, 85, 120, "chamber")}"
          fill="#ede7dc" stroke="${strokeFor(waiting, "#8a692b")}" stroke-width="${strokeWFor(waiting, 1.8)}" />
        <path d="M 335 288 L 335 316" stroke="#ede7dc" stroke-width="3.5" />
        <text x="292" y="290" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">新生</text>
        <text x="292" y="314" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">等候室</text>
      </g>

      <!-- Entrance Hall Base (Thick Stone Masonry + Arched Gothic Vault Ribs) -->
      <g ${nodeAttr(entrance)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(346, 266, 308, 263, "vault")}"
          fill="#d1cabe" stroke="#57534d" stroke-width="2" />
        <path d="${chamberSilhouettePath(352, 272, 296, 251, "vault")}"
          fill="#ede7dc" fill-opacity="0.86" stroke="${strokeFor(entrance, "#6b2724")}" stroke-width="${strokeWFor(entrance, 2)}" />
        <image href="assets/scene-grand-staircase.png" x="364" y="286" width="272" height="162"
          preserveAspectRatio="xMidYMid meet" opacity="0.22" style="mix-blend-mode:multiply" pointer-events="none" />
        <!-- Gothic Groin Vault Ribs & Wall Torch Sconces -->
        <g stroke="#8a692b" stroke-opacity="0.22" fill="none" stroke-width="1.2" pointer-events="none">
          <path d="M 358 286 Q 500 375 642 518" />
          <path d="M 642 286 Q 500 375 358 518" />
          <circle cx="500" cy="378" r="16" stroke-dasharray="3 2" />
        </g>
        <g fill="#8a692b" opacity="0.65" pointer-events="none">
          <circle cx="358" cy="340" r="2.6" />
          <circle cx="358" cy="410" r="2.6" />
          <circle cx="642" cy="340" r="2.6" />
          <circle cx="642" cy="410" r="2.6" />
        </g>
        <text x="500" y="400" text-anchor="middle" font-size="16" font-weight="700" fill="#1a1917">门 厅</text>
        <text x="500" y="426" text-anchor="middle" font-size="10.5" fill="#57534d">Entrance Hall · 火把高墙</text>
      </g>

      <!-- Left & Right Arched Spiral-Stairway Portals (crossRefs to dungeon) -->
      <g class="crossref-node" data-crossref-floor="dungeon" data-location-id="potions-classroom" tabindex="0" role="button" aria-label="下地牢阶梯">
        <path class="node-shape" d="${chamberSilhouettePath(356, 188, 46, 72, "portal")}"
          fill="#e7e2d8" stroke="#6b2724" stroke-width="1.6" />
        <g fill="none" stroke="#57534d" stroke-width="1.2">
          <path d="M 365 204 Q 379 199 393 204" />
          <path d="M 364 216 Q 379 211 394 216" />
          <path d="M 364 228 Q 379 223 394 228" />
          <path d="M 364 240 Q 379 235 394 240" />
          <path d="M 367 251 Q 379 247 391 251" />
        </g>
        <text x="379" y="177" text-anchor="middle" font-size="10" font-weight="700" fill="#6b2724">↙ 下地牢</text>
      </g>

      <g class="crossref-node" data-crossref-floor="dungeon" data-location-id="kitchens" tabindex="0" role="button" aria-label="下厨房阶梯">
        <path class="node-shape" d="${chamberSilhouettePath(598, 188, 46, 72, "portal")}"
          fill="#e7e2d8" stroke="#6b2724" stroke-width="1.6" />
        <g fill="none" stroke="#57534d" stroke-width="1.2">
          <path d="M 607 204 Q 621 199 635 204" />
          <path d="M 606 216 Q 621 211 636 216" />
          <path d="M 606 228 Q 621 223 636 228" />
          <path d="M 606 240 Q 621 235 636 240" />
          <path d="M 609 251 Q 621 247 633 251" />
        </g>
        <text x="621" y="177" text-anchor="middle" font-size="10" font-weight="700" fill="#6b2724">↘ 下厨房</text>
      </g>

      <!-- Filch's Office behind Marble Staircase -->
      <g ${nodeAttr(filch)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(425, 185, 150, 68, "chamber")}"
          fill="#e7e2d8" stroke="${strokeFor(filch, "#2c5e54")}" stroke-width="${strokeWFor(filch, 1.6)}" />
        <text x="500" y="210" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">费尔奇办公室</text>
        <text x="500" y="234" text-anchor="middle" font-size="10" fill="#57534d">大门厅楼梯后方</text>
      </g>

      <!-- Grand Marble Staircase (Sweeping Curved Treads) -->
      <g ${nodeAttr(stair)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(435, 280, 130, 85, "vault")}"
          fill="#dcd6ca" stroke="${strokeFor(stair, "#8a692b")}" stroke-width="${strokeWFor(stair, 1.8)}" />
        <g fill="none" stroke="#57534d" stroke-width="1.35">
          <path d="M 450 296 Q 500 290 550 296" />
          <path d="M 447 309 Q 500 302 553 309" />
          <path d="M 444 322 Q 500 315 556 322" />
          <path d="M 442 335 Q 500 328 558 335" />
          <path d="M 444 292 L 440 342 M 556 292 L 560 342" stroke="#8a692b" stroke-width="1.8" />
        </g>
        <text x="500" y="357" text-anchor="middle" font-size="11" font-weight="700" fill="#1a1917">豪华大理石楼梯 ↑</text>
      </g>

      <!-- Armour Suits -->
      <g pointer-events="none">
        <path d="${chamberSilhouettePath(364, 458, 96, 44, "chamber")}" fill="#e7e2d8" stroke="#857c6e" stroke-width="1.1" />
        <path d="M 381 486 L 381 477 Q 386 471 391 477 L 391 486 Z" fill="#5a6b7a" stroke="#384857" stroke-width="0.8" />
        <path d="M 433 486 L 433 477 Q 438 471 443 477 L 443 486 Z" fill="#5a6b7a" stroke="#384857" stroke-width="0.8" />
        <text x="412" y="484" text-anchor="middle" font-size="10.5" font-weight="600" fill="#384857">盔甲</text>
      </g>

      <!-- Four House Hourglasses (4 Colored Glass Plinths) -->
      <g ${nodeAttr(hourglass)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(495, 455, 140, 50, "chamber")}"
          fill="#faf8f4" stroke="${strokeFor(hourglass, "#8a692b")}" stroke-width="${strokeWFor(hourglass, 1.5)}" />
        ${hourglassCols
          .map(
            (hg) => `
          <g>
            <path d="M ${hg.cx - 5.5} 462 L ${hg.cx + 5.5} 462 L ${hg.cx + 1.5} 471 L ${hg.cx + 5.5} 480 L ${hg.cx - 5.5} 480 L ${hg.cx - 1.5} 471 Z"
              fill="${hg.fill}" stroke="#3a3733" stroke-width="0.9" />
            <line x1="${hg.cx - 6.5}" y1="462" x2="${hg.cx + 6.5}" y2="462" stroke="#8a692b" stroke-width="1.4" />
            <line x1="${hg.cx - 6.5}" y1="480" x2="${hg.cx + 6.5}" y2="480" stroke="#8a692b" stroke-width="1.4" />
          </g>`
          )
          .join("")}
        <text x="565" y="497" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1a1917">四个学院计分沙漏</text>
      </g>

      <!-- Oak Front Doors (Carved Double-Leaf Doors + Exterior Stone Steps) -->
      <g ${nodeAttr(oak)}>
        <!-- Exterior stone steps leading up from Great Lawn -->
        <path d="M 418 604 L 582 604 L 574 597 L 426 597 Z" fill="#d1cabe" stroke="#57534d" stroke-width="0.9" />
        <path d="M 426 597 L 574 597 L 568 591 L 432 591 Z" fill="#dcd6ca" stroke="#57534d" stroke-width="0.9" />
        <!-- Carved Oak Double-Leaf Doorway -->
        <path class="node-shape node-pill" d="${chamberSilhouettePath(430, 536, 140, 56, "vault")}"
          fill="#6e4e35" stroke="${strokeFor(oak, "#3a3733")}" stroke-width="${strokeWFor(oak, 2.2)}" />
        <line x1="500" y1="538" x2="500" y2="591" stroke="#1a1917" stroke-width="1.5" />
        <circle cx="446" cy="566" r="2.2" fill="#b38e49" />
        <circle cx="554" cy="566" r="2.2" fill="#b38e49" />
        <text x="500" y="558" text-anchor="middle" font-size="11.5" font-weight="700" fill="#faf8f4">城堡橡木大门</text>
        <text x="500" y="582" text-anchor="middle" font-size="10" fill="#e7e2d8">朝西/西南 · 接石阶大草坪</text>
      </g>

      <!-- Broom Cupboard -->
      <g ${nodeAttr(broom)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(660, 530, 120, 52, "chamber")}"
          fill="#ede7dc" stroke="${strokeFor(broom, "#8a692b")}" stroke-width="${strokeWFor(broom, 1.5)}" />
        <text x="720" y="560" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">扫帚间</text>
      </g>

      <!-- Great Hall (Arched Gothic Vault + Carved High Table & 4 House Tables) -->
      <g ${nodeAttr(hall)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(671, 141, 293, 373, "vault")}"
          fill="#d1cabe" stroke="#57534d" stroke-width="2" />
        <path d="${chamberSilhouettePath(677, 147, 281, 361, "vault")}"
          fill="#ede7dc" fill-opacity="0.86" stroke="${strokeFor(hall, "#2d5a4c")}" stroke-width="${strokeWFor(hall, 2)}" />
        <image href="assets/scene-great-hall.png" x="684" y="182" width="268" height="270"
          preserveAspectRatio="xMidYMid meet" opacity="0.22" style="mix-blend-mode:multiply" pointer-events="none" />
        <!-- Gothic Ceiling Vault Ribs -->
        <g stroke="#8a692b" stroke-opacity="0.18" fill="none" stroke-width="1.1" pointer-events="none">
          <path d="M 684 220 Q 817 195 950 220" />
          <path d="M 684 315 Q 817 290 950 315" />
          <path d="M 684 410 Q 817 385 950 410" />
        </g>
        <!-- Carved High Table Dais -->
        <path d="${chamberSilhouettePath(705, 162, 225, 30, "chamber")}" fill="#8c6442" stroke="#3a3733" stroke-width="1.3" />
        <text x="817" y="181" text-anchor="middle" font-size="11" font-weight="700" fill="#faf8f4">教师席 High Table</text>

        <!-- 4 Carved House Tables -->
        ${houseTables
          .map(
            (t) => `
          <g>
            <path d="${chamberSilhouettePath(t.x, 216, 32, 226, "chamber")}" fill="#9c734e" stroke="#3a3733" stroke-width="1.2" />
            <line x1="${t.x + 16}" y1="222" x2="${t.x + 16}" y2="232" stroke="${t.accent}" stroke-width="2.4" stroke-linecap="round" />
            <text x="${t.x + 16}" y="334" text-anchor="middle" font-size="10.5" font-weight="700" fill="#faf8f4" writing-mode="tb">${t.name}</text>
          </g>`
          )
          .join("")}

        <text x="817" y="477" text-anchor="middle" font-size="16" font-weight="700" fill="#1a1917">大 礼 堂</text>
        <text x="817" y="502" text-anchor="middle" font-size="10" fill="#57534d">正下方为地下厨房</text>
      </g>

      <!-- Great Hall Windows -->
      <g pointer-events="none">
        <rect x="825" y="508" width="90" height="7" rx="2" fill="#8aa6b0" stroke="#1f4e5f" stroke-width="1" />
        <text x="870" y="532" text-anchor="middle" font-size="10.5" fill="#1f4e5f">大礼堂窗户</text>
      </g>

      <!-- Rear Chamber with Violet Portrait -->
      <g ${nodeAttr(violet)}>
        <path class="node-shape node-pill" d="${chamberSilhouettePath(805, 48, 165, 78, "chamber")}"
          fill="#ede7dc" stroke="${strokeFor(violet, "#2c5e54")}" stroke-width="${strokeWFor(violet, 1.6)}" />
        ${cornerRivetsSvg(805, 48, 165, 78)}
        <text x="887" y="77" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">礼堂后的小房间</text>
        <text x="887" y="101" text-anchor="middle" font-size="10" fill="#57534d">维奥莱特肖像画</text>
      </g>
    </svg>
  `;
}

export function renderCastleFloorplanSvg(state, { floors, categoriesById, locations }) {
  const floorId = state.activeFloor && state.activeFloor !== "all" ? state.activeFloor : "1f";

  if (floorId === "1f") {
    return renderOneFloorImg20Svg(state, { categoriesById, locations });
  }

  const floorObj = floors.find((f) => f.id === floorId) || { id: floorId, name: floorId, ukName: "", sideNote: "" };
  const primaryLocs = locations.filter((l) => l.floorId === floorId && l.floorPos);
  const crossRefPortals = [];
  for (const loc of locations) {
    for (const cr of loc.crossRefs || []) {
      if (cr.floorId === floorId) {
        crossRefPortals.push({ loc, cr });
      }
    }
  }

  const selectedId = state.selectedLocationId;
  const variant = getFloorplanVariant(floorId);

  const roomsSvg = primaryLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#57534d", label: "" };
      const color = getDisplayCategoryColor(loc.category, cat.color);
      const matched = isLocMatched(loc, state);
      const isSelected = loc.id === selectedId;
      const { x, y, w, h } = loc.floorPos;
      const cx = x + w / 2;
      const cy = y + h / 2;

      const shapeD = chamberSilhouettePath(x, y, w, h, variant);
      const bannerY = variant === "spire" ? y + 9 : variant === "vault" ? y + 12 : y + 6;
      const bannerH = 18;
      const bannerW = Math.min(w - 22, Math.max(106, approxPillWidth(cat.label, 10.5) + 12));
      const bannerD = scrollCartouchePath(cx, bannerY + bannerH / 2, bannerW, bannerH, 4);

      const { lines, fs: titleFs } = splitChamberTitle(loc.name, w - 20);
      const showSummary = h >= 100;
      const shortSummary = showSummary ? clampSummaryToWidth(loc.summary, w - 28, 10.5) : "";

      let titleMarkup = "";
      if (lines.length === 1) {
        const ty = showSummary ? cy + 3 : cy + 7;
        titleMarkup = `<text x="${cx}" y="${ty}" text-anchor="middle" font-size="${titleFs}" font-weight="700" fill="#1a1917">${esc(lines[0])}</text>`;
      } else {
        const ty1 = showSummary ? cy - 9 : cy;
        const ty2 = ty1 + 22;
        titleMarkup = `
          <text x="${cx}" y="${ty1}" text-anchor="middle" font-size="${titleFs}" font-weight="700" fill="#1a1917">${esc(lines[0])}</text>
          <text x="${cx}" y="${ty2}" text-anchor="middle" font-size="${titleFs}" font-weight="700" fill="#1a1917">${esc(lines[1])}</text>`;
      }

      const summaryY = lines.length === 1 ? cy + 26 : cy + 33;

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          ${
            isSelected
              ? `<path class="node-halo" d="${chamberSilhouettePath(x - 3, y - 3, w + 6, h + 6, variant)}" fill="none" stroke="#8a692b" stroke-width="3.2" opacity="0.55" />`
              : ""
          }
          <path class="node-shape node-pill" d="${shapeD}"
            fill="${isSelected ? "#ede7dc" : "#faf8f4"}" fill-opacity="0.9"
            stroke="${isSelected ? "#6b2724" : color}" stroke-width="${isSelected ? 2.6 : 1.7}" />
          ${cornerRivetsSvg(x, y, w, h, color)}
          <path d="${bannerD}" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-opacity="0.35" stroke-width="0.9" />
          <text x="${cx}" y="${bannerY + 13}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${color}">${esc(cat.label)}</text>
          ${titleMarkup}
          ${
            showSummary
              ? `<text x="${cx}" y="${summaryY}" text-anchor="middle" font-size="10.5" fill="#57534d">${esc(shortSummary)}</text>`
              : ""
          }
        </g>`;
    })
    .join("");

  const portalsSvg = crossRefPortals
    .map(({ loc, cr }) => {
      const { x, y, w, h } = cr;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const portalD = chamberSilhouettePath(x, y, w, h, "portal");
      const innerPortalD = chamberSilhouettePath(x + 6, y + 6, w - 12, h - 10, "portal");
      const labelFs = fitTextSize(cr.label, w - 24, [11.5, 11, 10]);

      return `
        <g class="crossref-node" data-crossref-floor="${esc(loc.floorId)}" data-location-id="${esc(loc.id)}"
           tabindex="0" role="button" aria-label="跳转至 ${esc(loc.floorId)}: ${esc(cr.label)}">
          <path class="node-shape" d="${portalD}"
            fill="#ede7dc" stroke="#6b2724" stroke-width="1.8" />
          <path d="${innerPortalD}" fill="none" stroke="#8a692b" stroke-width="1" stroke-dasharray="4 3" />
          <circle cx="${cx}" cy="${y + 8}" r="2.2" fill="#8a692b" />
          <text x="${cx}" y="${cy - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="#6b2724">
            ↗ 跨层关联入口
          </text>
          <text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="${labelFs}" font-weight="600" fill="#1a1917">
            ${esc(cr.label)}
          </text>
        </g>`;
    })
    .join("");

  const titleText = `${floorObj.name}${floorObj.ukName ? `（${floorObj.ukName}）` : ""}`;
  const headerBannerW = Math.min(640, Math.max(260, approxPillWidth(titleText, 13.5) + 40));
  const floorBg = getFloorBackdrop(floorId);
  const extraFloorArt =
    floorId === "dungeon"
      ? `<image href="assets/scene-hufflepuff-kitchens.png" x="515" y="120" width="445" height="390" preserveAspectRatio="xMidYMid meet" opacity="0.18" style="mix-blend-mode:multiply" pointer-events="none" />`
      : floorId === "towers"
        ? `<image href="assets/scene-ravenclaw-astronomy.png" x="515" y="110" width="445" height="390" preserveAspectRatio="xMidYMid meet" opacity="0.18" style="mix-blend-mode:multiply" pointer-events="none" />`
        : "";

  return `
    <svg viewBox="0 0 1000 620" role="img" aria-label="${esc(titleText)} 平面示意图">
      ${sharedInkDefs("castle-fp")}
      <rect x="0" y="0" width="1000" height="620" fill="url(#castle-fp-parchment)" />
      <rect x="0" y="0" width="1000" height="620" fill="url(#castle-fp-vignette)" pointer-events="none" />
      <image href="${esc(floorBg.src)}" x="${extraFloorArt ? 40 : 120}" y="68" width="${extraFloorArt ? 460 : 760}" height="480"
        preserveAspectRatio="xMidYMid meet" opacity="${floorBg.opacity}" style="mix-blend-mode:multiply" pointer-events="none" />
      ${extraFloorArt}
      <rect x="8" y="8" width="984" height="604" rx="6" fill="none" stroke="#8a692b" stroke-width="1.6" pointer-events="none" />
      <rect x="13" y="13" width="974" height="594" rx="4" fill="none" stroke="#b4ab9d" stroke-width="0.9" pointer-events="none" />
      ${cornerRivetsSvg(8, 8, 984, 604)}
      <path d="${scrollCartouchePath(500, 26, headerBannerW, 26, 7)}" fill="#faf8f4" stroke="#b4ab9d" stroke-width="1.2" />
      <text x="500" y="30" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1a1917">${esc(titleText)}</text>
      ${
        floorObj.sideNote
          ? `<text x="500" y="602" text-anchor="middle" font-size="11" fill="#57534d">${esc(floorObj.sideNote)}</text>`
          : ""
      }
      ${roomsSvg}
      ${portalsSvg}
    </svg>
  `;
}
