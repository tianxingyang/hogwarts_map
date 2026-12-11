/**
 * SVG Renderer for View 1: Hogwarts Grounds, Lake, Forest & Hogsmeade Inset
 * viewBox="0 0 1400 960" (North-up synthesized cartography)
 */

import {
  esc,
  approxPillWidth,
  catmullRomToBezierPath,
  curvedArcPath,
  sharedInkDefs,
  scrollCartouchePath,
  groundLandmarkSvg,
} from "./svg_ink.js";

const SHORT_GROUND_LABELS = {
  "hogsmeade-station": "霍格莫德车站",
  "black-lake-landing": "黑湖渡口",
  "black-lake": "黑湖（巨乌贼/人鱼）",
  "ivy-curtain-boathouse": "常春藤帐幔 / 船库",
  "carriage-road": "四轮马车路",
  "main-gates": "正门（带翅膀野猪）",
  "great-lawn": "大草坪",
  "flying-lawn": "场地草坪（飞行课）",
  "greenhouses": "温室（草药课）",
  "vegetable-pumpkin-patch": "菜地与南瓜地",
  "hagrids-hut": "海格的小屋",
  "quidditch-pitch": "魁地奇球场",
  "forbidden-forest": "禁林",
  "whomping-willow": "打人柳",
  "oak-front-doors": "城堡橡木大门",
  "dragon-pavilion": "龙馆（第一项目）",
  "stables-paddock": "有翼兽围场",
  "gatehouse-img02": "门房（西侧大门）",
  "beauxbatons-carriage": "布斯巴顿马车",
  "durmstrang-ship": "德姆斯特朗之船",
  "event-snape-quirrell": "斯内普&奇洛会面处",
  "event-crouch-discovered": "老克劳奇发现处",
  "event-harry-patronus": "哈利发射守护神处",
  "event-dementors-kiss": "摄魂怪之吻处",
  "event-lupin-transforms": "卢平变形处",
  "movie-entrance-courtyard": "入口庭院(#2)",
  "movie-viaduct": "高架桥(#6)",
  "movie-stone-bridge": "石桥(#7)",
  "movie-covered-bridge": "棚桥/廊桥(#11)",
  "movie-stone-circle": "环状石堆(#12)",
  "hogsmeade-village": "霍格莫德村（大街）",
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
  r1: { color: "#1d4ed8", dash: "9 5", badge: [452, 748], short: "R1 水路" },
  r2: { color: "#b45309", dash: "11 5", badge: [86, 468], short: "R2 马车路" },
  r8: { color: "#be123c", dash: "7 5", badge: [834, 588], short: "R8 女巫密道" },
  r10: { color: "#7c3aed", dash: "6 4", badge: [892, 535], short: "R10 打人柳地道" },
};

function renderCompassRose() {
  return `
    <!-- Compass Rose (top-right clear pocket, 74x74 centered at 1322, 84) -->
    <g id="grounds-compass">
      <circle cx="1322" cy="84" r="35" fill="#fbf5e2" fill-opacity="0.52" stroke="#9e7f4e" stroke-width="0.9" stroke-dasharray="2.5 2.5" />
      <image href="assets/compass-rose.png" x="1285" y="47" width="74" height="74" style="mix-blend-mode:multiply" />
      <text x="1322" y="41" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7a2320">N 北</text>
      <text x="1322" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">S 南</text>
      <text x="1373" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">E 东</text>
      <text x="1271" y="88" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">W 西</text>
    </g>
  `;
}

function renderManuscriptBorder() {
  return `
    <!-- Ornate Double-Ruled Manuscript Border (corners overlaid by M2 on #svg-viewport) -->
    <g pointer-events="none">
      <rect x="10" y="10" width="1380" height="940" rx="6" fill="none" stroke="#8f6d40" stroke-width="2.1" />
      <rect x="16" y="16" width="1368" height="928" rx="4" fill="none" stroke="#b99c6b" stroke-width="1" />
      <rect x="20" y="20" width="1360" height="920" rx="3" fill="none" stroke="rgba(143,109,64,0.38)" stroke-width="0.7" stroke-dasharray="6 4" />
      <!-- Cardinal mid-edge cartographic tick diamonds -->
      <path d="M 700 8 L 705 13 L 700 18 L 695 13 Z M 700 942 L 705 947 L 700 952 L 695 947 Z M 8 480 L 13 485 L 18 480 L 13 475 Z M 1382 480 L 1387 485 L 1392 480 L 1387 475 Z"
        fill="#a37c46" opacity="0.65" />
    </g>
  `;
}

function renderForbiddenForest() {
  return `
    <!-- Forbidden Forest (West / Northwest) — bespoke sepia-ink woodland engraving + soft cartographic halo -->
    <g id="forbidden-forest-terrain" pointer-events="none">
      <path d="M 42 114 C 125 84, 294 94, 368 170 C 406 212, 386 282, 336 336 C 284 390, 218 434, 128 420 C 54 406, 32 282, 42 114 Z"
        fill="url(#grounds-forestGrad)" fill-opacity="0.24" stroke="#4f6642" stroke-width="1.35" stroke-dasharray="7 4" stroke-opacity="0.65" />
      <image href="assets/map-forbidden-forest.png" x="22" y="102" width="372" height="340"
        preserveAspectRatio="xMidYMid meet" opacity="0.9" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderBlackLake() {
  return `
    <!-- Black Lake (Central-South) — bespoke antique nautical engraving & Giant Squid -->
    <g id="black-lake-terrain" pointer-events="none">
      <path d="M 275 565 C 335 510, 470 505, 610 525 C 715 545, 765 615, 735 710 C 705 795, 595 835, 480 825 C 345 815, 235 740, 235 645 C 235 605, 250 582, 275 565 Z"
        fill="url(#grounds-lakeGrad)" fill-opacity="0.18" stroke="#456577" stroke-width="1.2" stroke-dasharray="10 6" stroke-opacity="0.45" />
      <image href="assets/map-black-lake-squid.png" x="196" y="484" width="590" height="394"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderHogwartsCastleFootprint() {
  return `
    <!-- Castle Cliff, Great Lawn & Bespoke Illustrated Gothic Hogwarts Castle -->
    <g id="hogwarts-castle-footprint" pointer-events="none">
      <path d="M 384 452 C 430 420, 624 416, 692 464 C 662 522, 562 548, 444 526 C 394 514, 374 480, 384 452 Z"
        fill="#b8c996" fill-opacity="0.34" stroke="#6a814f" stroke-width="1.2" stroke-opacity="0.55" />
      <image href="assets/map-hogwarts-castle.png" x="456" y="254" width="332" height="248"
        preserveAspectRatio="xMidYMid meet" opacity="0.96" style="mix-blend-mode:multiply" />
    </g>
  `;
}

function renderQuidditchAndGreenhouses(showSupplement) {
  return `
    <!-- Bespoke Illustrated Landmarks: Quidditch Pitch, Greenhouses, Hagrid's Hut, Whomping Willow, Main Gates, Express -->
    <g id="grounds-illustrated-landmarks" pointer-events="none">
      <!-- Hogwarts Main Gates (Winged Boar Pillars) -->
      <image href="assets/map-main-gates.png" x="210" y="54" width="80" height="80"
        preserveAspectRatio="xMidYMid meet" opacity="0.92" style="mix-blend-mode:multiply" />

      <!-- Hagrid's Hut & Pumpkin Patch -->
      <image href="assets/map-hagrids-hut.png" x="288" y="252" width="124" height="124"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <!-- Whomping Willow -->
      <image href="assets/map-whomping-willow.png" x="396" y="194" width="100" height="100"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <!-- Quidditch Pitch (NE) -->
      <image href="assets/map-quidditch-pitch.png" x="954" y="54" width="252" height="190"
        preserveAspectRatio="xMidYMid meet" opacity="0.95" style="mix-blend-mode:multiply" />

      <!-- Herbology Greenhouses (East) -->
      <image href="assets/map-greenhouses.png" x="762" y="264" width="184" height="138"
        preserveAspectRatio="xMidYMid meet" opacity="0.95" style="mix-blend-mode:multiply" />

      <!-- Hogwarts Express Steam Locomotive along Hogsmeade Station track -->
      <image href="assets/map-hogwarts-express.png" x="582" y="810" width="212" height="119"
        preserveAspectRatio="xMidYMid meet" opacity="0.94" style="mix-blend-mode:multiply" />

      <!-- Triwizard Visitors Vignette (Beauxbatons Carriage & Durmstrang Ship) -->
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
    <!-- Stone-Battlement Perimeter Hogwarts Wall & Winding Carriage Road -->
    <g id="perimeter-wall-and-road">
      <!-- Wall shadow & masonry core -->
      <path d="${wallPath}" fill="none" stroke="#5b4634" stroke-width="9" opacity="0.28" stroke-linecap="round" />
      <path d="${wallPath}" fill="none" stroke="#8b7154" stroke-width="5.5" opacity="0.58" stroke-linecap="round" />
      <!-- Battlement merlons along perimeter wall -->
      <path d="${wallPath}" fill="none" stroke="#4a3727" stroke-width="9.5" stroke-dasharray="6 8" opacity="0.48" />
      <path d="${wallPath}" fill="none" stroke="#f2e4c3" stroke-width="1.6" stroke-dasharray="4 10" opacity="0.65" />

      <!-- Carriage Road ochre trail -->
      <path d="${carriagePath}" fill="none" stroke="#c39d66" stroke-width="6.5" opacity="0.48" stroke-linecap="round" />
      <path d="${carriagePath}" fill="none" stroke="#856237" stroke-width="1.4" stroke-dasharray="8 6" opacity="0.52" />
    </g>

    <!-- Curved Sleeper-Marked Hogwarts Express Railway Track (South) -->
    <g id="hogwarts-express-rail">
      <path d="${railPath}" fill="none" stroke="#5c422c" stroke-width="11" stroke-dasharray="2.5 7.5" opacity="0.72" />
      <path d="${railPath}" fill="none" stroke="#3f2d20" stroke-width="5.2" stroke-linecap="round" />
      <path d="${railPath}" fill="none" stroke="#f2e5c7" stroke-width="2.2" stroke-linecap="round" />
    </g>
  `;
}

function renderHogsmeadeInset() {
  const titleW = 276;
  const titleH = 26;
  const titlePath = scrollCartouchePath(1054, 603, titleW, titleH, 7);

  return `
    <!-- Illustrated Parchment Scroll Inset: Hogsmeade Village (x: 896..1382, y: 604..938) -->
    <g id="hogsmeade-inset">
      <!-- Scroll drop shadow & parchment body -->
      <rect x="900" y="608" width="486" height="334" rx="10" fill="#3b2617" opacity="0.14" />
      <rect x="896" y="604" width="486" height="334" rx="10" fill="#f7eed7" fill-opacity="0.96" stroke="#8c5832" stroke-width="2.2" />
      <rect x="902" y="610" width="474" height="322" rx="7" fill="url(#grounds-parchment)" fill-opacity="0.45" stroke="#c8ab77" stroke-width="1.1" stroke-dasharray="5 3" />
      <!-- Bespoke Illustrated Hogsmeade Village & Shrieking Shack Background Etching -->
      <image href="assets/map-hogsmeade-village.png" x="908" y="618" width="462" height="304"
        preserveAspectRatio="xMidYMid slice" opacity="0.28" style="mix-blend-mode:multiply" pointer-events="none" />

      <!-- Decorative hillside & Shrieking Shack slope accents -->
      <path d="M 914 644 Q 960 622 1018 634 M 1265 636 Q 1318 618 1364 640" fill="none" stroke="#a68a5b" stroke-width="1.2" opacity="0.55" />
      <circle cx="924" cy="642" r="5" fill="#7c9668" opacity="0.35" />
      <circle cx="1352" cy="634" r="6" fill="#7c9668" opacity="0.35" />

      <!-- Winding Cobblestone High Street & Village Lanes -->
      <g fill="none" stroke-linecap="round">
        <path d="M 916 682 Q 1030 673 1140 682 T 1362 678" stroke="#d5be91" stroke-width="7" opacity="0.72" />
        <path d="M 916 682 Q 1030 673 1140 682 T 1362 678" stroke="#9e8053" stroke-width="1.5" stroke-dasharray="3 6" opacity="0.45" />

        <path d="M 914 738 Q 1035 744 1140 736 T 1364 739" stroke="#d1b684" stroke-width="10" opacity="0.82" />
        <path d="M 914 738 Q 1035 744 1140 736 T 1364 739" stroke="#8d6e42" stroke-width="2.2" stroke-dasharray="3 7" opacity="0.48" />

        <path d="M 916 796 Q 1030 789 1140 796 T 1362 793" stroke="#d5be91" stroke-width="7" opacity="0.72" />
        <path d="M 916 796 Q 1030 789 1140 796 T 1362 793" stroke="#9e8053" stroke-width="1.5" stroke-dasharray="3 6" opacity="0.45" />

        <path d="M 916 854 Q 1035 848 1145 855 T 1358 850" stroke="#cbb283" stroke-width="4.5" stroke-dasharray="7 5" opacity="0.72" />

        <!-- Cross-alleys connecting tiers -->
        <path d="M 1057 652 Q 1052 738 1060 854" stroke="#d5be91" stroke-width="4.5" opacity="0.58" />
        <path d="M 1220 652 Q 1226 738 1218 854" stroke="#d5be91" stroke-width="4.5" opacity="0.58" />
      </g>

      <!-- Scroll Cartouche Title Ribbon seated on top border -->
      <path d="${titlePath}" fill="#7a2320" stroke="#e8c97b" stroke-width="1.3" />
      <text x="1054" y="607" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fbf6e8">
        霍格莫德村放大图 · Hogsmeade Inset
      </text>
    </g>
  `;
}

export function renderGroundsSvg(state, { categoriesById, locations, routes }) {
  const showSupplement = Boolean(state.overlays.supplement);
  const selectedLocId = state.selectedLocationId;
  const selectedRouteId = state.selectedRouteId;

  const isMatched = (loc) => {
    if (state.activeCategory && loc.category !== state.activeCategory) return false;
    if (state.onlyBookVsFilm && !loc.bookVsFilm) return false;
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      const hay = `${loc.name} ${loc.enName} ${loc.summary} ${loc.floorLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };

  const groundsLocs = locations.filter((l) => {
    if (!l.groundsPos) return false;
    if (l.floorId === "hogsmeade") return false;
    if (l.category === "movie_landmark" && !showSupplement) return false;
    return true;
  });

  const villageLocs = locations.filter((l) => l.groundsPos && l.floorId === "hogsmeade");

  // Organic curved route overlays (R1, R2, R8, R10) using catmullRomToBezierPath + 3 stacked strokes
  const routeOverlaysSvg = ["r1", "r2", "r8", "r10"]
    .filter((rid) => state.overlays[rid] || selectedRouteId === rid)
    .map((rid) => {
      const route = routes.find((r) => r.id === rid);
      if (!route || !route.groundsPath) return "";
      const meta = ROUTE_OVERLAY_META[rid];
      const d = catmullRomToBezierPath(route.groundsPath, 0.42);
      const isSelected = selectedRouteId === rid;
      const [bx, by] = meta.badge;
      const bw = approxPillWidth(meta.short, 11);
      const badgePath = scrollCartouchePath(bx, by, bw, 22, 5);
      return `
        <g class="grounds-route-layer" data-route-id="${rid}">
          <path class="node-halo" d="${d}" fill="none" stroke="${meta.color}" stroke-width="${isSelected ? 10 : 7.5}"
            stroke-linecap="round" stroke-linejoin="round" opacity="${isSelected ? 0.28 : 0.16}" />
          <path d="${d}" fill="none" stroke="#3b2617" stroke-width="${isSelected ? 5.2 : 3.8}"
            stroke-linecap="round" stroke-linejoin="round" opacity="0.26" transform="translate(0, 1.5)" />
          <path d="${d}" fill="none" stroke="${meta.color}" stroke-width="${isSelected ? 3.8 : 2.7}"
            stroke-dasharray="${meta.dash}" stroke-linecap="round" stroke-linejoin="round"
            opacity="${isSelected ? 0.96 : 0.84}" class="route-flow-anim" />
          <path d="${badgePath}" fill="#fbf6e8" stroke="${meta.color}" stroke-width="1.6" />
          <text x="${bx}" y="${by + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${meta.color}">${esc(meta.short)}</text>
        </g>`;
    })
    .join("");

  const titleCartouche = scrollCartouchePath(164, 43, 286, 52, 8);
  const titleInnerCartouche = scrollCartouchePath(164, 43, 276, 44, 6);

  const terrainSvg = `
    ${sharedInkDefs("grounds")}
    <defs>
      <linearGradient id="grounds-lakeGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#9bb6c3" />
        <stop offset="55%" stop-color="#7999ab" />
        <stop offset="100%" stop-color="#5c7d91" />
      </linearGradient>
      <linearGradient id="grounds-forestGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9cb289" />
        <stop offset="100%" stop-color="#6f895f" />
      </linearGradient>
      <linearGradient id="grounds-castleStone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e3d3b4" />
        <stop offset="100%" stop-color="#c8b086" />
      </linearGradient>
      <pattern id="grounds-gridFine" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(120,90,55,0.065)" stroke-width="1" />
      </pattern>
    </defs>

    <!-- Base Parchment + Terrain Wash + Vignette -->
    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-parchment)" />
    <image href="assets/grounds-terrain-wash.png" x="0" y="0" width="1400" height="960" opacity="0.36" style="mix-blend-mode:multiply" />
    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-gridFine)" />
    <rect x="0" y="0" width="1400" height="960" fill="url(#grounds-vignette)" pointer-events="none" />

    ${renderManuscriptBorder()}

    ${renderCompassRose()}
    ${renderPerimeterWallAndRail()}
    ${renderForbiddenForest()}
    ${renderBlackLake()}
    ${renderHogwartsCastleFootprint()}
    ${renderQuidditchAndGreenhouses(showSupplement)}
    ${renderHogsmeadeInset()}

    <!-- Title Cartouche drawn above terrain so top-left edge stays crisp -->
    <g id="grounds-title-cartouche">
      <path d="${titleCartouche}" fill="#fbf5e2" fill-opacity="0.95" stroke="#9e7d4b" stroke-width="1.6" />
      <path d="${titleInnerCartouche}" fill="none" stroke="#c8ab77" stroke-width="0.9" stroke-dasharray="4 3" />
      <text x="164" y="38" text-anchor="middle" font-size="13.5" font-weight="700" fill="#2a1d14">霍格沃茨校园与周边全景图</text>
      <text x="164" y="59" text-anchor="middle" font-size="10.5" fill="#6b513d">统一上北下南 · 综合原文、罗琳草图与场地考据</text>
    </g>
  `;

  // Render Grounds / Lake / Forest / Movie Landmarks with bespoke silhouettes + scroll cartouche pills
  const pinsSvg = groundsLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#475569" };
      const matched = isMatched(loc);
      const isSelected = loc.id === selectedLocId;
      const { x, y } = loc.groundsPos;
      const off = LABEL_OFFSET[loc.id] || { dx: 0, dy: 26 };
      const label = SHORT_GROUND_LABELS[loc.id] || loc.name;
      const pw = approxPillWidth(label, 11);
      const lx = x + off.dx;
      const ly = y + off.dy;
      const leaderEndY = ly > y ? ly - 11 : ly + 11;
      const leaderPath = curvedArcPath([x, y], [lx, leaderEndY], 0.12);
      const pillPath = scrollCartouchePath(lx, ly, pw, 22, 5);
      const glyph = groundLandmarkSvg(loc.id, x, y, cat.color, isSelected);

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <path d="${leaderPath}" fill="none" stroke="${cat.color}" stroke-width="1.15" opacity="0.62" />
          ${glyph}
          <path class="node-pill" d="${pillPath}"
            fill="${isSelected ? "#fff4dc" : "#fbf5e4"}" fill-opacity="0.95"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2.1 : 1.25}" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#2a1d14">${esc(label)}</text>
        </g>`;
    })
    .join("");

  // Render Hogsmeade Village Inset Cards (scroll cartouche + miniature landmark silhouette)
  const villageSvg = villageLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#c2410c" };
      const matched = isMatched(loc);
      const isSelected = loc.id === selectedLocId;
      const { x, y } = loc.groundsPos;
      const label = SHORT_GROUND_LABELS[loc.id] || loc.name;
      const w = 152;
      const h = 34;
      const cardPath = scrollCartouchePath(x, y, w, h, 5.5);
      const glyphX = x - w / 2 + 17;
      const glyph = groundLandmarkSvg(loc.id, glyphX, y, cat.color, isSelected);

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <path class="node-pill" d="${cardPath}"
            fill="${isSelected ? "#fff2d6" : "#fffaf0"}"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2.2 : 1.3}" />
          ${glyph}
          <text x="${x + 12}" y="${y + 4}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#2a1d14">${esc(label)}</text>
        </g>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 1400 960" role="img" aria-label="霍格沃茨校园与周边全景地图">
      ${terrainSvg}
      ${routeOverlaysSvg}
      <g id="grounds-pins">${pinsSvg}</g>
      <g id="village-pins">${villageSvg}</g>
    </svg>
  `;
}
