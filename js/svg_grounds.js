/**
 * SVG Renderer for View 1: Hogwarts Grounds, Lake, Forest & Hogsmeade Waygate Portal
 * viewBox="0 0 1400 960" (North-up synthesized cartography)
 */

import { t, locale } from './i18n.js';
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
  matchesLocation,
} from "./svg_ink.js";

function groundLabels() {
  return {
    "hogsmeade-station": t('霍格莫德车站'),
    "black-lake-landing": t('黑湖渡口'),
    "black-lake": t('黑湖（巨乌贼/人鱼）'),
    "ivy-curtain-boathouse": t('常春藤帐幔 / 船库'),
    "carriage-road": t('四轮马车路'),
    "main-gates": t('正门（带翅膀野猪）'),
    "great-lawn": t('大草坪'),
    "flying-lawn": t('场地草坪（飞行课）'),
    "greenhouses": t('温室（草药课）'),
    "vegetable-pumpkin-patch": t('菜地与南瓜地'),
    "hagrids-hut": t('海格的小屋'),
    "quidditch-pitch": t('魁地奇球场'),
    "forbidden-forest": t('禁林'),
    "whomping-willow": t('打人柳'),
    "oak-front-doors": t('城堡橡木大门'),
    "dragon-pavilion": t('龙馆（第一项目）'),
    "stables-paddock": t('有翼兽围场'),
    "gatehouse-img02": t('门房（西侧大门）'),
    "beauxbatons-carriage": t('布斯巴顿马车'),
    "durmstrang-ship": t('德姆斯特朗之船'),
    "event-snape-quirrell": t('斯内普&奇洛会面处'),
    "event-crouch-discovered": t('老克劳奇发现处'),
    "event-harry-patronus": t('哈利发射守护神处'),
    "event-dementors-kiss": t('摄魂怪之吻处'),
    "event-lupin-transforms": t('卢平变形处'),
    "movie-entrance-courtyard": t('入口庭院(#2)'),
    "movie-viaduct": t('高架桥(#6)'),
    "movie-stone-bridge": t('石桥(#7)'),
    "movie-covered-bridge": t('棚桥/廊桥(#11)'),
    "movie-stone-circle": t('环状石堆(#12)'),
  };
}

// Carefully tuned label cartouche offsets so zero <text> boxes ever overlap
const LABEL_OFFSET = {
  "hogsmeade-station": { dx: 0, dy: 27 },
  "black-lake-landing": { dx: 0, dy: 26 },
  "black-lake": { dx: 0, dy: 26 },
  "ivy-curtain-boathouse": { dx: 0, dy: 26 },
  "carriage-road": { dx: 0, dy: 26 },
  "main-gates": { dx: 0, dy: 26 },
  "great-lawn": { dx: -28, dy: 26 },
  "oak-front-doors": { dx: 0, dy: 24 },
  "flying-lawn": { dx: 0, dy: 26 },
  "greenhouses": { dx: 0, dy: 26 },
  "vegetable-pumpkin-patch": { dx: 0, dy: 26 },
  "hagrids-hut": { dx: 0, dy: 26 },
  "quidditch-pitch": { dx: 0, dy: 29 },
  "forbidden-forest": { dx: 0, dy: 26 },
  "whomping-willow": { dx: 0, dy: -24 },
  "dragon-pavilion": { dx: 0, dy: 26 },
  "stables-paddock": { dx: 0, dy: -24 },
  "gatehouse-img02": { dx: 0, dy: 26 },
  "beauxbatons-carriage": { dx: 0, dy: 26 },
  "durmstrang-ship": { dx: 0, dy: 26 },
  "event-snape-quirrell": { dx: -6, dy: 26 },
  "event-crouch-discovered": { dx: 2, dy: -24 },
  "event-harry-patronus": { dx: 0, dy: 26 },
  "event-dementors-kiss": { dx: 0, dy: 26 },
  "event-lupin-transforms": { dx: 16, dy: -24 },
  "movie-entrance-courtyard": { dx: 16, dy: -24 },
  "movie-viaduct": { dx: 0, dy: -24 },
  "movie-stone-bridge": { dx: 0, dy: -24 },
  "movie-covered-bridge": { dx: 0, dy: -24 },
  "movie-stone-circle": { dx: 0, dy: -24 },
};

const ROUTE_OVERLAY_META = {
  r1: { color: "#1f4e5f", dash: "9 5", badge: [452, 748], short: () => t('R1 水路') },
  r2: { color: "#8a692b", dash: "11 5", badge: [86, 468], short: () => t('R2 马车路') },
  r8: { color: "#6b2724", dash: "7 5", badge: [842, 592], short: () => t('R8 女巫密道') },
  r10: { color: "#7a2c38", dash: "6 4", badge: [892, 530], short: () => t('R10 打人柳地道') },
};

const WAYGATE_POS = { x: 1120, y: 680 };
const WAYGATE_ENDPOINTS = {
  r8: [1078, 688],
  r10: [1078, 668],
};

function renderCompassRose() {
  return `
    <!-- Compass Rose (top-right clear pocket, 74x74 centered at 1322, 84) -->
    <g id="grounds-compass" pointer-events="none">
      <circle cx="1322" cy="84" r="35" fill="#faf8f4" fill-opacity="0.72" stroke="#8a692b" stroke-width="0.9" stroke-dasharray="2.5 2.5" />
      <image href="assets/compass-rose.png" x="1285" y="47" width="74" height="74" style="mix-blend-mode:multiply" />
      <text x="1322" y="41" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6b2724">${esc(t('N 北'))}</text>
      <text x="1322" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('S 南'))}</text>
      <text x="1373" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('E 东'))}</text>
      <text x="1271" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('W 西'))}</text>
    </g>
  `;
}

function renderManuscriptBorder() {
  return `
    <g pointer-events="none">
      <rect x="10" y="10" width="1380" height="940" rx="6" fill="none" stroke="#8a692b" stroke-width="2" opacity="0.82" />
      <rect x="16" y="16" width="1368" height="928" rx="4" fill="none" stroke="#b4ab9d" stroke-width="1" />
      <rect x="20" y="20" width="1360" height="920" rx="3" fill="none" stroke="rgba(138,105,43,0.32)" stroke-width="0.7" stroke-dasharray="6 4" />
      <path d="M 700 8 L 705 13 L 700 18 L 695 13 Z M 700 942 L 705 947 L 700 952 L 695 947 Z M 8 480 L 13 485 L 18 480 L 13 475 Z M 1382 480 L 1387 485 L 1392 480 L 1387 475 Z"
        fill="#8a692b" opacity="0.65" />
    </g>
  `;
}

function renderForbiddenForest() {
  return `
    <g id="forbidden-forest-terrain" pointer-events="none">
      <path d="M 42 114 C 125 84, 294 94, 368 170 C 406 212, 386 282, 336 336 C 284 390, 218 434, 128 420 C 54 406, 32 282, 42 114 Z"
        fill="url(#grounds-forestGrad)" fill-opacity="0.24" stroke="#36593c" stroke-width="1.35" stroke-dasharray="7 4" stroke-opacity="0.6" />
      <image href="assets/map-forbidden-forest.png" x="22" y="102" width="372" height="340"
        preserveAspectRatio="xMidYMid meet" opacity="0.9" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderBlackLake() {
  return `
    <g id="black-lake-terrain" pointer-events="none">
      <path d="M 275 565 C 335 510, 470 505, 610 525 C 715 545, 765 615, 735 710 C 705 795, 595 835, 480 825 C 345 815, 235 740, 235 645 C 235 605, 250 582, 275 565 Z"
        fill="url(#grounds-lakeGrad)" fill-opacity="0.18" stroke="#1f4e5f" stroke-width="1.2" stroke-dasharray="10 6" stroke-opacity="0.45" />
      <image href="assets/map-black-lake-squid.png" x="196" y="484" width="590" height="394"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderHogwartsCastleFootprint() {
  return `
    <g id="hogwarts-castle-footprint" pointer-events="none">
      <path d="M 384 452 C 430 420, 624 416, 692 464 C 662 522, 562 548, 444 526 C 394 514, 374 480, 384 452 Z"
        fill="#a3b59c" fill-opacity="0.32" stroke="#36593c" stroke-width="1.2" stroke-opacity="0.52" />
      <image href="assets/map-hogwarts-castle.png" x="456" y="254" width="332" height="248"
        preserveAspectRatio="xMidYMid meet" opacity="0.96" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderQuidditchAndGreenhouses(showSupplement) {
  return `
    <g id="grounds-illustrated-landmarks" pointer-events="none">
      <image href="assets/map-main-gates.png" x="210" y="54" width="80" height="80"
        preserveAspectRatio="xMidYMid meet" opacity="0.92" style="mix-blend-mode:multiply" />

      <image href="assets/map-hagrids-hut.png" x="288" y="252" width="124" height="124"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <image href="assets/map-whomping-willow.png" x="396" y="194" width="100" height="100"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <image href="assets/map-quidditch-pitch.png" x="954" y="54" width="252" height="190"
        preserveAspectRatio="xMidYMid meet" opacity="0.95" style="mix-blend-mode:multiply" />

      <image href="assets/map-greenhouses.png" x="762" y="264" width="184" height="138"
        preserveAspectRatio="xMidYMid meet" opacity="0.95" style="mix-blend-mode:multiply" />

      <image href="assets/map-hogwarts-express.png" x="582" y="810" width="212" height="119"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <image href="assets/scene-beauxbatons-durmstrang.png" x="176" y="454" width="164" height="92"
        preserveAspectRatio="xMidYMid meet" opacity="${showSupplement ? 0.84 : 0.44}" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderPerimeterWallAndRail() {
  const wallPath =
    "M 540 885 C 330 855, 115 730, 105 510 C 96 290, 125 118, 250 95 C 405 70, 620 74, 835 92";
  const carriagePath =
    "M 555 888 C 355 835, 160 695, 145 545 C 128 380, 105 220, 250 95 C 290 175, 330 250, 350 315 C 395 390, 440 440, 470 465";
  const railPath = "M 40 905 Q 310 885 560 890 T 870 912";

  return `
    <g id="perimeter-wall-and-road">
      <path d="${wallPath}" fill="none" stroke="#57534d" stroke-width="9" opacity="0.24" stroke-linecap="round" />
      <path d="${wallPath}" fill="none" stroke="#857c6e" stroke-width="5.5" opacity="0.54" stroke-linecap="round" />
      <path d="${wallPath}" fill="none" stroke="#3a3733" stroke-width="9.5" stroke-dasharray="6 8" opacity="0.44" />
      <path d="${wallPath}" fill="none" stroke="#ede7dc" stroke-width="1.6" stroke-dasharray="4 10" opacity="0.72" />

      <path d="${carriagePath}" fill="none" stroke="#b38e49" stroke-width="6.5" opacity="0.38" stroke-linecap="round" />
      <path d="${carriagePath}" fill="none" stroke="#8a692b" stroke-width="1.4" stroke-dasharray="8 6" opacity="0.52" />
    </g>

    <g id="hogwarts-express-rail">
      <path d="${railPath}" fill="none" stroke="#384857" stroke-width="11" stroke-dasharray="2.5 7.5" opacity="0.68" />
      <path d="${railPath}" fill="none" stroke="#1a1917" stroke-width="5.2" stroke-linecap="round" />
      <path d="${railPath}" fill="none" stroke="#ede7dc" stroke-width="2.2" stroke-linecap="round" />
    </g>
  `;
}

function renderHogsmeadeWaygatePortal(villageCount) {
  const { x, y } = WAYGATE_POS;
  const r = 42;
  const topTagPath = scrollCartouchePath(x, y - 54, 134, 20, 4);
  const plaquePath = chamberSilhouettePath(x - 104, y + 49, 208, 56, "chamber");
  const roadArc = curvedArcPath([865, 895], [x - 30, y + 32], 0.16);

  return `
    <g id="hogsmeade-waygate-wrapper">
      <path d="${roadArc}" fill="none" stroke="#8c4a27" stroke-width="2" stroke-dasharray="6 5" opacity="0.52" pointer-events="none" />
      <g class="svg-node region-portal" data-enter-region="hogsmeade"
         tabindex="0" role="button" aria-label="${esc(t('进入霍格莫德村专项地图（{0} 处村落）', villageCount))}">
        <circle cx="${x}" cy="${y}" r="${r + 4}" fill="#faf8f4" fill-opacity="0.94" stroke="#8c4a27" stroke-width="1.8" />
        <circle cx="${x}" cy="${y}" r="${r}" fill="#ede7dc" />
        <image href="assets/map-hogsmeade-village.png" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"
          preserveAspectRatio="xMidYMid slice" clip-path="url(#grounds-hogsmeade-clip)" />
        <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#8a692b" stroke-width="1.1" stroke-dasharray="3 2.5" opacity="0.75" />

        <path class="node-shape" d="${topTagPath}" fill="#8c4a27" stroke="#faf8f4" stroke-width="1.2" />
        <text x="${x}" y="${y - 50.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#faf8f4">${esc(t('全巫师村落驿门'))}</text>

        <path class="node-shape node-pill" d="${plaquePath}" fill="#faf8f4" fill-opacity="0.96" stroke="#8c4a27" stroke-width="1.8" />
        <text x="${x}" y="${y + 68}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1a1917">${esc(t('进入霍格莫德村详图 →'))}</text>
        <text x="${x}" y="${y + 92}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#57534d">${esc(t('{0} 处大街商铺、山洞与尖叫棚屋', villageCount))}</text>
      </g>
    </g>
  `;
}

export function renderGroundsSvg(state, { categoriesById, locations, routes }) {
  const labels = groundLabels();
  const showSupplement = Boolean(state.overlays.supplement);
  const selectedLocId = state.selectedLocationId;
  const selectedRouteId = state.selectedRouteId;

  const groundsLocs = locations.filter((l) => {
    if (!l.groundsPos) return false;
    if (l.floorId === "hogsmeade") return false;
    if (l.category === "movie_landmark" && !showSupplement) return false;
    return true;
  });

  const villageCount = locations.filter((l) => l.floorId === "hogsmeade").length;

  const routeOverlaysSvg = ["r1", "r2", "r8", "r10"]
    .filter((rid) => state.overlays[rid] || selectedRouteId === rid)
    .map((rid) => {
      const route = routes.find((r) => r.id === rid);
      if (!route || !route.groundsPath) return "";
      const pts = route.groundsPath.map((p) => [...p]);
      if (WAYGATE_ENDPOINTS[rid] && pts.length > 0) {
        pts[pts.length - 1] = WAYGATE_ENDPOINTS[rid];
      }
      const meta = ROUTE_OVERLAY_META[rid];
      const d = catmullRomToBezierPath(pts, 0.42);
      const isSelected = selectedRouteId === rid;
      const [bx, by] = meta.badge;
      const label = meta.short();
      const bw = approxPillWidth(label, 11);
      const badgePath = scrollCartouchePath(bx, by, bw, 22, 5);
      return `
        <g class="grounds-route-layer" data-route-id="${rid}">
          <path class="node-halo" d="${d}" fill="none" stroke="${meta.color}" stroke-width="${isSelected ? 10 : 7.5}"
            stroke-linecap="round" stroke-linejoin="round" opacity="${isSelected ? 0.28 : 0.16}" />
          <path d="${d}" fill="none" stroke="#1a1917" stroke-width="${isSelected ? 5.2 : 3.8}"
            stroke-linecap="round" stroke-linejoin="round" opacity="0.22" transform="translate(0, 1.5)" />
          <path d="${d}" fill="none" stroke="${meta.color}" stroke-width="${isSelected ? 3.8 : 2.7}"
            stroke-dasharray="${meta.dash}" stroke-linecap="round" stroke-linejoin="round"
            opacity="${isSelected ? 0.96 : 0.84}" class="route-flow-anim" />
          <path d="${badgePath}" fill="#faf8f4" stroke="${meta.color}" stroke-width="1.6" />
          <text x="${bx}" y="${by + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${meta.color}">${esc(label)}</text>
        </g>`;
    })
    .join("");

  const titleCartouche = scrollCartouchePath(164, 46, 286, 58, 8);
  const titleInnerCartouche = scrollCartouchePath(164, 46, 276, 50, 6);

  const terrainSvg = `
    ${sharedInkDefs("grounds")}
    <defs>
      <clipPath id="grounds-hogsmeade-clip">
        <circle cx="${WAYGATE_POS.x}" cy="${WAYGATE_POS.y}" r="42" />
      </clipPath>
      <linearGradient id="grounds-lakeGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8aa6b0" />
        <stop offset="55%" stop-color="#547885" />
        <stop offset="100%" stop-color="#384857" />
      </linearGradient>
      <linearGradient id="grounds-forestGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8fa389" />
        <stop offset="100%" stop-color="#556b54" />
      </linearGradient>
      <linearGradient id="grounds-castleStone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e7e2d8" />
        <stop offset="100%" stop-color="#c6beb1" />
      </linearGradient>
      <pattern id="grounds-gridFine" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(87,83,77,0.06)" stroke-width="1" />
      </pattern>
    </defs>

    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-parchment)" />
    <image href="assets/grounds-terrain-wash.png" x="0" y="0" width="1400" height="960" opacity="0.34" style="mix-blend-mode:multiply" />
    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-gridFine)" />
    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-vignette)" pointer-events="none" />

    ${renderManuscriptBorder()}
    ${renderCompassRose()}
    ${renderPerimeterWallAndRail()}
    ${renderForbiddenForest()}
    ${renderBlackLake()}
    ${renderHogwartsCastleFootprint()}
    ${renderQuidditchAndGreenhouses(showSupplement)}

    <g id="grounds-title-cartouche" pointer-events="none">
      <path d="${titleCartouche}" fill="#faf8f4" fill-opacity="0.95" stroke="#8a692b" stroke-width="1.6" />
      <path d="${titleInnerCartouche}" fill="none" stroke="#b4ab9d" stroke-width="0.9" stroke-dasharray="4 3" />
      <text x="164" y="38" text-anchor="middle" font-size="13" font-weight="700" fill="#1a1917">${esc(t('霍格沃茨校园与周边全景图'))}</text>
      <text x="164" y="62" text-anchor="middle" font-size="10.5" fill="#57534d">${esc(t('统一上北下南 · 综合原文、罗琳草图与场地考据'))}</text>
    </g>
  `;

  const pinsSvg = groundsLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#57534d" };
      const color = getDisplayCategoryColor(loc.category, cat.color);
      const matched = matchesLocation(loc, state);
      const isSelected = loc.id === selectedLocId;
      const { x, y } = loc.groundsPos;
      const off = LABEL_OFFSET[loc.id] || { dx: 0, dy: 26 };
      const label = labels[loc.id] || loc.name;
      const pw = approxPillWidth(label, 11);
      // Leave space for the adjoining Hagrid’s hut plaque in English.
      const lx = x + off.dx - (locale === 'en' && loc.id === 'event-crouch-discovered' ? 20 : 0);
      const ly = y + off.dy;
      const leaderEndY = ly > y ? ly - 11 : ly + 11;
      const leaderPath = curvedArcPath([x, y], [lx, leaderEndY], 0.12);
      const pillPath = scrollCartouchePath(lx, ly, pw, 22, 5);
      const glyph = groundLandmarkSvg(loc.id, x, y, color, isSelected);

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <path d="${leaderPath}" fill="none" stroke="${color}" stroke-width="1.15" opacity="0.62" />
          ${glyph}
          <path class="node-pill" d="${pillPath}"
            fill="${isSelected ? "#ede7dc" : "#faf8f4"}" fill-opacity="0.96"
            stroke="${isSelected ? "#6b2724" : color}" stroke-width="${isSelected ? 2.1 : 1.25}" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#1a1917">${esc(label)}</text>
        </g>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 1400 960" role="img" aria-label="${esc(t('霍格沃茨校园与周边全景地图'))}">
      ${terrainSvg}
      ${routeOverlaysSvg}
      ${renderHogsmeadeWaygatePortal(villageCount)}
      <g id="grounds-pins">${pinsSvg}</g>
    </svg>
  `;
}
