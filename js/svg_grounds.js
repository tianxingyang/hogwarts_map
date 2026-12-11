/**
 * SVG Renderer for View 1: Hogwarts Grounds, Lake, Forest & Hogsmeade Inset
 * viewBox="0 0 1400 960" (North-up synthesized cartography)
 */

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

// Carefully tuned label pill center offsets so zero <text> boxes ever overlap
const LABEL_OFFSET = {
  "hogsmeade-station": { dx: 0, dy: 26 },
  "black-lake-landing": { dx: 0, dy: 25 },
  "black-lake": { dx: 0, dy: 25 },
  "ivy-curtain-boathouse": { dx: 0, dy: 25 },
  "carriage-road": { dx: 0, dy: 25 },
  "main-gates": { dx: 0, dy: 25 },
  "great-lawn": { dx: -26, dy: 25 },
  "oak-front-doors": { dx: 0, dy: 23 },
  "flying-lawn": { dx: 0, dy: 25 },
  "greenhouses": { dx: 0, dy: 25 },
  "vegetable-pumpkin-patch": { dx: 0, dy: 25 },
  "hagrids-hut": { dx: 0, dy: 25 },
  "quidditch-pitch": { dx: 0, dy: 28 },
  "forbidden-forest": { dx: 0, dy: 25 },
  "whomping-willow": { dx: 0, dy: -22 },
  "dragon-pavilion": { dx: 0, dy: 25 },
  "stables-paddock": { dx: 0, dy: -22 },
  "gatehouse-img02": { dx: 0, dy: 25 },
  "beauxbatons-carriage": { dx: 0, dy: 25 },
  "durmstrang-ship": { dx: 0, dy: 25 },
  "event-snape-quirrell": { dx: -10, dy: 25 },
  "event-crouch-discovered": { dx: 2, dy: -22 },
  "event-harry-patronus": { dx: 0, dy: 25 },
  "event-dementors-kiss": { dx: 0, dy: 25 },
  "event-lupin-transforms": { dx: 15, dy: -22 },
  "movie-entrance-courtyard": { dx: 12, dy: -22 },
  "movie-viaduct": { dx: 0, dy: -22 },
  "movie-stone-bridge": { dx: 0, dy: -22 },
  "movie-covered-bridge": { dx: 0, dy: -22 },
  "movie-stone-circle": { dx: 0, dy: -22 },
};

const ROUTE_OVERLAY_META = {
  r1: { color: "#1d4ed8", dash: "8 5", badge: [462, 742], short: "R1 水路" },
  r2: { color: "#b45309", dash: "10 5", badge: [108, 392], short: "R2 马车路" },
  r8: { color: "#be123c", dash: "6 5", badge: [860, 588], short: "R8 女巫密道" },
  r10: { color: "#7c3aed", dash: "5 4", badge: [895, 535], short: "R10 打人柳地道" },
};

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function approxPillWidth(text, fontSize = 11.5) {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff（）《》·、]/.test(ch) ? 1.02 : 0.6;
  }
  return Math.max(58, Math.ceil(units * fontSize + 18));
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

  // Build route overlays (R1, R2, R8, R10)
  const routeOverlaysSvg = ["r1", "r2", "r8", "r10"]
    .filter((rid) => state.overlays[rid] || selectedRouteId === rid)
    .map((rid) => {
      const route = routes.find((r) => r.id === rid);
      if (!route || !route.groundsPath) return "";
      const meta = ROUTE_OVERLAY_META[rid];
      const pts = route.groundsPath.map((p) => p.join(",")).join(" ");
      const isSelected = selectedRouteId === rid;
      const [bx, by] = meta.badge;
      const bw = approxPillWidth(meta.short, 11);
      return `
        <g class="grounds-route-layer" data-route-id="${rid}">
          <polyline points="${pts}" fill="none" stroke="${meta.color}" stroke-width="${isSelected ? 4.5 : 3}"
            stroke-dasharray="${meta.dash}" stroke-linecap="round" stroke-linejoin="round"
            opacity="${isSelected ? 0.95 : 0.78}" class="route-flow-anim" />
          <rect x="${bx - bw / 2}" y="${by - 11}" width="${bw}" height="22" rx="11"
            fill="#fbf6e8" stroke="${meta.color}" stroke-width="1.6" />
          <text x="${bx}" y="${by + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="${meta.color}">${esc(meta.short)}</text>
        </g>`;
    })
    .join("");

  // Build terrain + castle footprint + lake + forest + railway
  const terrainSvg = `
    <defs>
      <radialGradient id="parchmentGlow" cx="46%" cy="46%" r="58%">
        <stop offset="0%" stop-color="#fbf5e4" />
        <stop offset="100%" stop-color="#eadab8" />
      </radialGradient>
      <linearGradient id="lakeGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#9cb7c4" />
        <stop offset="55%" stop-color="#7c9cae" />
        <stop offset="100%" stop-color="#608094" />
      </linearGradient>
      <linearGradient id="forestGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9db28c" />
        <stop offset="100%" stop-color="#758f65" />
      </linearGradient>
      <pattern id="gridFine" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(120,90,55,0.08)" stroke-width="1" />
      </pattern>
    </defs>

    <!-- Base Map Sheet -->
    <rect x="0" y="0" width="1400" height="960" fill="url(#parchmentGlow)" />
    <rect x="0" y="0" width="1400" height="960" fill="url(#gridFine)" />
    <rect x="10" y="10" width="1380" height="940" rx="8" fill="none" stroke="#b99c6b" stroke-width="2" />
    <rect x="15" y="15" width="1370" height="930" rx="6" fill="none" stroke="rgba(185,156,107,0.5)" stroke-width="1" />

    <!-- Title Cartouche (top-left clear pocket) -->
    <g>
      <rect x="24" y="18" width="280" height="50" rx="6" fill="#fbf6e8" fill-opacity="0.92" stroke="#b99c6b" stroke-width="1.4" />
      <text x="164" y="38" text-anchor="middle" font-size="13.5" font-weight="700" fill="#2a1d14">霍格沃茨校园与周边全景图</text>
      <text x="164" y="59" text-anchor="middle" font-size="10.5" fill="#6b513d">统一上北下南 · 综合原文、罗琳草图与场地考据</text>
    </g>

    <!-- Compass Rose (top-right clear pocket) -->
    <g transform="translate(1322, 84)">
      <circle cx="0" cy="0" r="28" fill="#fbf6e8" fill-opacity="0.88" stroke="#9e7f4e" stroke-width="1.4" />
      <polygon points="0,-24 5,-6 0,-10 -5,-6" fill="#7a2320" />
      <polygon points="0,24 5,6 0,10 -5,6" fill="#7c624d" />
      <polygon points="24,0 6,5 10,0 6,-5" fill="#7c624d" />
      <polygon points="-24,0 -6,5 -10,0 -6,-5" fill="#7c624d" />
      <text x="0" y="-33" text-anchor="middle" font-size="12" font-weight="700" fill="#7a2320">N 北</text>
      <text x="0" y="42" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">S 南</text>
      <text x="38" y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">E 东</text>
      <text x="-39" y="4" text-anchor="middle" font-size="11" font-weight="700" fill="#5a4232">W 西</text>
    </g>

    <!-- Perimeter Hogwarts Wall & Carriage Road (from img01) -->
    <path d="M 540 885 C 330 855, 115 730, 105 510 C 96 290, 125 118, 250 95 C 405 70, 620 74, 835 92"
      fill="none" stroke="#8a7256" stroke-width="7" stroke-dasharray="14 6" opacity="0.48" />
    <path d="M 555 888 C 355 835, 160 695, 145 545 C 128 380, 105 220, 250 95 C 290 175, 330 250, 350 315 C 395 390, 440 440, 470 465"
      fill="none" stroke="#c39d66" stroke-width="5" opacity="0.55" />

    <!-- Forbidden Forest (West / Northwest) -->
    <path d="M 42 110 C 125 85, 290 95, 365 170 C 405 215, 385 280, 335 335 C 285 385, 220 435, 130 420 C 55 405, 32 280, 42 110 Z"
      fill="url(#forestGrad)" fill-opacity="0.52" stroke="#536b47" stroke-width="1.6" stroke-dasharray="6 4" />
    <!-- Stylized Tree Crowns -->
    <g fill="#4f6c43" opacity="0.45">
      <circle cx="95" cy="185" r="16" /><circle cx="122" cy="196" r="14" /><circle cx="245" cy="145" r="17" />
      <circle cx="275" cy="162" r="13" /><circle cx="155" cy="285" r="16" /><circle cx="95" cy="315" r="18" />
      <circle cx="235" cy="230" r="15" /><circle cx="285" cy="275" r="14" /><circle cx="110" cy="245" r="15" />
    </g>

    <!-- Black Lake (Central-South) -->
    <path d="M 275 565 C 335 510, 470 505, 610 525 C 715 545, 765 615, 735 710 C 705 795, 595 835, 480 825 C 345 815, 235 740, 235 645 C 235 605, 250 582, 275 565 Z"
      fill="url(#lakeGrad)" fill-opacity="0.72" stroke="#4c6b7d" stroke-width="2" />
    <!-- Giant Squid Silhouette inside Black Lake -->
    <g transform="translate(470, 725)" fill="none" stroke="#2f4d5e" stroke-width="2" opacity="0.55">
      <ellipse cx="0" cy="0" rx="16" ry="9" fill="#3a5b6e" fill-opacity="0.4" />
      <path d="M 14 -4 Q 32 -12 48 -4 M 15 0 Q 38 2 54 10 M 12 4 Q 30 14 44 20 M -14 2 Q -28 10 -38 6" />
    </g>

    <!-- Castle Cliff & Great Lawn -->
    <path d="M 385 450 C 430 422, 620 420, 685 465 C 655 520, 560 545, 445 525 C 395 512, 375 480, 385 450 Z"
      fill="#b8c996" fill-opacity="0.58" stroke="#6f8754" stroke-width="1.4" />
    <!-- Castle Footprint Silhouette -->
    <g transform="translate(515, 360)">
      <rect x="10" y="15" width="128" height="62" rx="6" fill="#d9c6a3" stroke="#5a4232" stroke-width="2" />
      <rect x="92" y="4" width="60" height="42" rx="4" fill="#cbb388" stroke="#5a4232" stroke-width="1.6" />
      <circle cx="22" cy="18" r="14" fill="#cbb388" stroke="#5a4232" stroke-width="1.6" />
      <circle cx="140" cy="64" r="12" fill="#cbb388" stroke="#5a4232" stroke-width="1.6" />
    </g>

    <!-- Quidditch Pitch Oval (NE) -->
    <g transform="translate(1080, 155) rotate(-14)">
      <ellipse cx="0" cy="0" rx="74" ry="38" fill="#a8c083" fill-opacity="0.7" stroke="#634b35" stroke-width="2.2" />
      <ellipse cx="0" cy="0" rx="58" ry="26" fill="none" stroke="#fbf6e8" stroke-width="1.2" stroke-dasharray="4 3" />
      <line x1="0" y1="-26" x2="0" y2="26" stroke="#fbf6e8" stroke-width="1.2" />
      <circle cx="-46" cy="0" r="3" fill="#d79b26" />
      <circle cx="46" cy="0" r="3" fill="#d79b26" />
    </g>

    <!-- Greenhouses & Patches (East) -->
    <g transform="translate(815, 326)" fill="#d5e5e8" stroke="#456b73" stroke-width="1.4">
      <rect x="0" y="0" width="26" height="18" rx="2" />
      <rect x="30" y="0" width="26" height="18" rx="2" />
      <rect x="15" y="22" width="26" height="16" rx="2" />
    </g>

    <!-- Hogsmeade Railway & Station (South) -->
    <path d="M 40 905 Q 310 885 560 890 T 870 912" fill="none" stroke="#4c3a2d" stroke-width="3.5" />
    <path d="M 40 905 Q 310 885 560 890 T 870 912" fill="none" stroke="#fbf6e8" stroke-width="2" stroke-dasharray="3 7" />

    <!-- Enlarged Hogsmeade Village Inset Frame (lower-right: x 896..1382, y 604..938) -->
    <g id="hogsmeade-inset">
      <rect x="896" y="604" width="486" height="334" rx="10" fill="#f7eed7" fill-opacity="0.96" stroke="#8c5832" stroke-width="2.2" />
      <rect x="902" y="610" width="474" height="322" rx="7" fill="none" stroke="#c8ab77" stroke-width="1" stroke-dasharray="5 3" />
      <!-- Inset Title Pill seated on top border -->
      <rect x="916" y="591" width="256" height="24" rx="12" fill="#7a2320" stroke="#e8c97b" stroke-width="1.2" />
      <text x="1044" y="607" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fbf6e8">
        霍格莫德村放大图 · Hogsmeade Inset
      </text>
      <!-- High Street horizontal road lanes -->
      <line x1="918" y1="680" x2="1360" y2="680" stroke="#d9c398" stroke-width="4" />
      <line x1="918" y1="737" x2="1360" y2="737" stroke="#d9c398" stroke-width="7" />
      <line x1="918" y1="795" x2="1360" y2="795" stroke="#d9c398" stroke-width="4" />
      <line x1="918" y1="853" x2="1360" y2="853" stroke="#d9c398" stroke-width="3" stroke-dasharray="6 4" />
    </g>
  `;

  // Render Grounds / Lake / Forest / Movie Pins
  const pinsSvg = groundsLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#475569" };
      const matched = isMatched(loc);
      const isSelected = loc.id === selectedLocId;
      const { x, y } = loc.groundsPos;
      const off = LABEL_OFFSET[loc.id] || { dx: 0, dy: 25 };
      const label = SHORT_GROUND_LABELS[loc.id] || loc.name;
      const pw = approxPillWidth(label, 11);
      const lx = x + off.dx;
      const ly = y + off.dy;
      const isMovieOrEvent = loc.category === "movie_landmark";

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          ${isSelected ? `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#7a2320" stroke-width="2" stroke-dasharray="3 2" />` : ""}
          ${
            isMovieOrEvent
              ? `<polygon class="node-shape" points="${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}" fill="${cat.color}" stroke="#fbf6e8" stroke-width="2" />`
              : `<circle class="node-shape" cx="${x}" cy="${y}" r="8.5" fill="${cat.color}" stroke="#fbf6e8" stroke-width="2.2" />`
          }
          <line x1="${x}" y1="${y}" x2="${lx}" y2="${ly > y ? ly - 10 : ly + 10}" stroke="${cat.color}" stroke-width="1.1" opacity="0.6" />
          <rect class="node-pill" x="${lx - pw / 2}" y="${ly - 10}" width="${pw}" height="20" rx="5"
            fill="${isSelected ? "#fff6df" : "#fbf6e8"}" fill-opacity="0.94"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2 : 1.2}" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#2a1d14">${esc(label)}</text>
        </g>`;
    })
    .join("");

  // Render Hogsmeade Village Inset Cards (fixed grid -> guaranteed zero overlap)
  const villageSvg = villageLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#c2410c" };
      const matched = isMatched(loc);
      const isSelected = loc.id === selectedLocId;
      const { x, y } = loc.groundsPos;
      const label = SHORT_GROUND_LABELS[loc.id] || loc.name;
      const w = 146;
      const h = 32;
      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <rect class="node-pill" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"
            fill="${isSelected ? "#fff2d6" : "#fffbf1"}"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2.4 : 1.3}" />
          <circle cx="${x - w / 2 + 12}" cy="${y}" r="4.5" fill="${cat.color}" />
          <text x="${x + 6}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="600" fill="#2a1d14">${esc(label)}</text>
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
