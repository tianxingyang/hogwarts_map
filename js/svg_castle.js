/**
 * SVG Renderer for View 2: Castle Elevation (10 Floors + 5 Towers) & Per-Floor Architectural Plans
 * - Elevation: viewBox="0 0 1280 980"
 * - Floorplan: viewBox="0 0 1000 620" (faithful img20 layout on 1f + schematic + crossRefs portals)
 */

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
  { id: "8f", cn: "八楼", uk: "7th F", y: 42, h: 84, fill: "#f6ecd2" },
  { id: "7f", cn: "七楼", uk: "6th F", y: 132, h: 84, fill: "#faf2df" },
  { id: "6f", cn: "六楼", uk: "5th F", y: 222, h: 84, fill: "#f6ecd2" },
  { id: "5f", cn: "五楼", uk: "4th F", y: 312, h: 84, fill: "#faf2df" },
  { id: "4f", cn: "四楼", uk: "3rd F", y: 402, h: 84, fill: "#f6ecd2" },
  { id: "3f", cn: "三楼", uk: "2nd F", y: 492, h: 82, fill: "#faf2df" },
  { id: "2f", cn: "二楼", uk: "1st F", y: 580, h: 86, fill: "#f6ecd2" },
  { id: "1f", cn: "一楼", uk: "GF", y: 672, h: 84, fill: "#f2e2be" },
  { id: "dungeon", cn: "地下", uk: "地牢/厨", y: 762, h: 82, fill: "#e6dcc8" },
  { id: "deep", cn: "深处", uk: "Deep", y: 850, h: 84, fill: "#ddd2be" },
];

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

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

export function renderCastleElevationSvg(state, { categoriesById, locations }) {
  const selectedId = state.selectedLocationId;
  const activeFloor = state.activeFloor;
  const elevLocs = locations.filter((l) => l.elevationPos);

  const bandsSvg = ELEVATION_BANDS.map((band) => {
    const isFloorActive = activeFloor === band.id;
    return `
      <g>
        <rect x="54" y="${band.y}" width="800" height="${band.h}" rx="6"
          fill="${band.fill}"
          stroke="${isFloorActive ? "#7a2320" : "#c7b184"}"
          stroke-width="${isFloorActive ? 2.4 : 1.2}" />
        <rect x="6" y="${band.y}" width="44" height="${band.h}" rx="5"
          fill="${isFloorActive ? "#7a2320" : "#5a4232"}" />
        <text x="28" y="${band.y + band.h / 2 - 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fbf6e8">${esc(band.cn)}</text>
        <text x="28" y="${band.y + band.h / 2 + 12}" text-anchor="middle" font-size="9.5" fill="#e8d4ac">${esc(band.uk)}</text>
      </g>`;
  }).join("");

  const towersPanelActive = activeFloor === "towers";
  const towersPanelSvg = `
    <g>
      <rect x="874" y="42" width="388" height="498" rx="8"
        fill="#f7efdc" stroke="${towersPanelActive ? "#7a2320" : "#b99c6b"}" stroke-width="${towersPanelActive ? 2.4 : 1.5}" />
      <rect x="874" y="558" width="388" height="376" rx="8"
        fill="#eef1f3" stroke="#7c8b99" stroke-width="1.5" stroke-dasharray="6 4" />
      <text x="1068" y="579" text-anchor="middle" font-size="11.5" font-weight="700" fill="#334155">
        电影 29 点布局 · 塔楼与庭院架构
      </text>
    </g>
  `;

  // Vertical connection hint lines (3F Gargoyle -> 8F Headmaster, 2F Myrtle -> Deep, 4F Fluffy -> Deep)
  const connectorsSvg = `
    <g fill="none" stroke-dasharray="4 4" opacity="0.5">
      <path d="M 200 515 L 575 103" stroke="#b45309" stroke-width="1.6" />
      <path d="M 165 480 L 280 874" stroke="#be123c" stroke-width="1.5" />
      <path d="M 695 660 L 640 874" stroke="#be123c" stroke-width="1.5" />
    </g>
  `;

  const nodesSvg = elevLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#475569" };
      const matched = isLocMatched(loc, state);
      const isSelected = loc.id === selectedId;
      const { x, y } = loc.elevationPos;
      const { w, h, fs } = getPillDims(loc);
      const label = SHORT_ELEV_LABELS[loc.id] || loc.name;
      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <rect class="node-pill" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"
            fill="${isSelected ? "#fff3d6" : "#fffcf5"}"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2.5 : 1.4}" />
          <rect x="${x - w / 2}" y="${y - h / 2}" width="6" height="${h}" rx="3" fill="${cat.color}" />
          <text x="${x + 3}" y="${y + 4}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#2a1d14">${esc(label)}</text>
        </g>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 1280 980" role="img" aria-label="霍格沃茨城堡十层与五大塔楼立体纵览图">
      <rect x="0" y="0" width="1280" height="980" fill="#f5edd9" />
      <rect x="4" y="4" width="1272" height="972" rx="8" fill="none" stroke="#c7b184" stroke-width="1.5" />
      <text x="454" y="25" text-anchor="middle" font-size="14" font-weight="700" fill="#2a1d14">
        城堡主楼十层立体纵览（中译一至八楼 = 英制 Ground–7th Floor）
      </text>
      <text x="1068" y="25" text-anchor="middle" font-size="14" font-weight="700" fill="#2a1d14">
        五大塔楼索引与电影建筑补充
      </text>
      ${bandsSvg}
      ${towersPanelSvg}
      ${connectorsSvg}
      ${nodesSvg}
      <text x="640" y="962" text-anchor="middle" font-size="11" fill="#6b513d">
        提示：点击任意房间胶囊查看考据详情；切换上方“分层平面细节”可查看一楼 img20 门厅布局及跨层传送门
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

  const strokeFor = (loc, fallback) => (loc.id === selectedId ? "#7a2320" : fallback);
  const strokeWFor = (loc, fallback = 1.6) => (loc.id === selectedId ? 2.8 : fallback);

  // Faithful img20 Ground Floor west-section layout + 1F Girls' Bathroom & Staffroom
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

  const cBath = categoriesById.get(bath1f.category)?.color || "#b45309";
  const cStaff = categoriesById.get(staff.category)?.color || "#0f766e";

  return `
    <svg viewBox="0 0 1000 620" role="img" aria-label="一楼（英制 Ground Floor）门厅与大礼堂平面考据图">
      <rect x="0" y="0" width="1000" height="620" fill="#f5edd9" />
      <rect x="8" y="8" width="984" height="604" rx="8" fill="none" stroke="#b99c6b" stroke-width="1.6" />

      <!-- Header -->
      <text x="500" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2a1d14">
        一楼（英制 Ground Floor）· 门厅与大礼堂平面考据图（据 img20 还原）
      </text>

      <!-- Upper-Left Wing: 1F Girls' Bathroom & Staffroom -->
      <g ${nodeAttr(bath1f)}>
        <rect class="node-pill" x="35" y="55" width="175" height="82" rx="6"
          fill="#fbf6e8" stroke="${strokeFor(bath1f, cBath)}" stroke-width="${strokeWFor(bath1f)}" />
        <text x="122" y="90" text-anchor="middle" font-size="12" font-weight="700" fill="#2a1d14">一楼女生盥洗室</text>
        <text x="122" y="109" text-anchor="middle" font-size="10.5" fill="#6b513d">山地巨怪事件地</text>
      </g>

      <g ${nodeAttr(staff)}>
        <rect class="node-pill" x="235" y="55" width="175" height="82" rx="6"
          fill="#fbf6e8" stroke="${strokeFor(staff, cStaff)}" stroke-width="${strokeWFor(staff)}" />
        <text x="322" y="90" text-anchor="middle" font-size="12" font-weight="700" fill="#2a1d14">教工休息室</text>
        <text x="322" y="109" text-anchor="middle" font-size="10.5" fill="#6b513d">木板墙 · 博格特衣柜</text>
      </g>

      <!-- Left Corridor & Classroom 11 (img20 left wing) -->
      <g ${nodeAttr(classroom11)}>
        <rect class="node-pill" x="35" y="265" width="195" height="165" rx="6"
          fill="#e9dec4" stroke="${strokeFor(classroom11, "#1d4ed8")}" stroke-width="${strokeWFor(classroom11, 1.8)}" />
        <!-- Inner corridor & sub-room partitions per img20 -->
        <rect x="44" y="274" width="54" height="54" fill="#dfd2b4" stroke="#8a7256" stroke-width="1" />
        <rect x="104" y="274" width="54" height="54" fill="#dfd2b4" stroke="#8a7256" stroke-width="1" />
        <rect x="164" y="274" width="56" height="54" fill="#d7e4ce" stroke="#265336" stroke-width="1.2" />
        <rect x="44" y="362" width="54" height="58" fill="#dfd2b4" stroke="#8a7256" stroke-width="1" />
        <rect x="104" y="362" width="54" height="58" fill="#dfd2b4" stroke="#8a7256" stroke-width="1" />
        <rect x="164" y="362" width="56" height="58" fill="#dfd2b4" stroke="#8a7256" stroke-width="1" />
        <text x="132" y="350" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">
          左侧教室走廊 · 十一号教室
        </text>
        <text x="64" y="253" text-anchor="middle" font-size="10.5" font-weight="600" fill="#5a4232">↖ 通往院子</text>
      </g>

      <!-- Waiting Chamber -->
      <g ${nodeAttr(waiting)}>
        <rect class="node-pill" x="250" y="240" width="85" height="120" rx="5"
          fill="#efe4cb" stroke="${strokeFor(waiting, "#b45309")}" stroke-width="${strokeWFor(waiting, 1.6)}" />
        <text x="292" y="294" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1d14">新生</text>
        <text x="292" y="312" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1d14">等候室</text>
      </g>

      <!-- Entrance Hall Base -->
      <g ${nodeAttr(entrance)}>
        <rect class="node-pill" x="350" y="270" width="300" height="255" rx="6"
          fill="#ede0c3" stroke="${strokeFor(entrance, "#7a2320")}" stroke-width="${strokeWFor(entrance, 2)}" />
        <text x="500" y="405" text-anchor="middle" font-size="16" font-weight="700" fill="#4a3122">门 厅</text>
        <text x="500" y="424" text-anchor="middle" font-size="10.5" fill="#6b513d">Entrance Hall · 火把高墙</text>
      </g>

      <!-- Left & Right Dungeon Stairs (crossRefs portals to dungeon) -->
      <g class="crossref-node" data-crossref-floor="dungeon" data-location-id="potions-classroom" tabindex="0" role="button">
        <rect x="356" y="188" width="46" height="72" rx="4" fill="#d9cdb4" stroke="#5a4232" stroke-width="1.3" stroke-dasharray="4 3" />
        <line x1="364" y1="202" x2="394" y2="202" stroke="#5a4232" stroke-width="1.3" />
        <line x1="364" y1="214" x2="394" y2="214" stroke="#5a4232" stroke-width="1.3" />
        <line x1="364" y1="226" x2="394" y2="226" stroke="#5a4232" stroke-width="1.3" />
        <line x1="364" y1="238" x2="394" y2="238" stroke="#5a4232" stroke-width="1.3" />
        <text x="379" y="177" text-anchor="middle" font-size="10" font-weight="700" fill="#7a2320">↙ 下地牢</text>
      </g>

      <g class="crossref-node" data-crossref-floor="dungeon" data-location-id="kitchens" tabindex="0" role="button">
        <rect x="598" y="188" width="46" height="72" rx="4" fill="#d9cdb4" stroke="#5a4232" stroke-width="1.3" stroke-dasharray="4 3" />
        <line x1="606" y1="202" x2="636" y2="202" stroke="#5a4232" stroke-width="1.3" />
        <line x1="606" y1="214" x2="636" y2="214" stroke="#5a4232" stroke-width="1.3" />
        <line x1="606" y1="226" x2="636" y2="226" stroke="#5a4232" stroke-width="1.3" />
        <line x1="606" y1="238" x2="636" y2="238" stroke="#5a4232" stroke-width="1.3" />
        <text x="621" y="177" text-anchor="middle" font-size="10" font-weight="700" fill="#7a2320">↘ 下厨房</text>
      </g>

      <!-- Filch's Office behind Marble Staircase -->
      <g ${nodeAttr(filch)}>
        <rect class="node-pill" x="425" y="185" width="150" height="68" rx="5"
          fill="#dfd3bc" stroke="${strokeFor(filch, "#0f766e")}" stroke-width="${strokeWFor(filch, 1.6)}" />
        <text x="500" y="214" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1d14">费尔奇办公室</text>
        <text x="500" y="233" text-anchor="middle" font-size="10" fill="#5a4232">大门厅楼梯后方</text>
      </g>

      <!-- Grand Marble Staircase inside Entrance Hall -->
      <g ${nodeAttr(stair)}>
        <rect class="node-pill" x="435" y="280" width="130" height="85" rx="4"
          fill="#d7c5a1" stroke="${strokeFor(stair, "#b45309")}" stroke-width="${strokeWFor(stair, 1.6)}" />
        <line x1="448" y1="296" x2="552" y2="296" stroke="#6b513d" stroke-width="1.4" />
        <line x1="448" y1="310" x2="552" y2="310" stroke="#6b513d" stroke-width="1.4" />
        <line x1="448" y1="324" x2="552" y2="324" stroke="#6b513d" stroke-width="1.4" />
        <line x1="448" y1="338" x2="552" y2="338" stroke="#6b513d" stroke-width="1.4" />
        <text x="500" y="357" text-anchor="middle" font-size="11" font-weight="700" fill="#2a1d14">豪华大理石楼梯 ↑</text>
      </g>

      <!-- Armour Suits (inside Entrance Hall lower-left, clear of Oak Doors & Hourglasses) -->
      <g>
        <rect x="364" y="458" width="96" height="44" rx="5" fill="#e4d6b5" stroke="#8a7256" stroke-width="1" />
        <circle cx="386" cy="480" r="6" fill="#64748b" />
        <circle cx="438" cy="480" r="6" fill="#64748b" />
        <text x="412" y="484" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">盔甲</text>
      </g>

      <!-- Four House Hourglasses (green/yellow/blue/red per img20) -->
      <g ${nodeAttr(hourglass)}>
        <rect class="node-pill" x="495" y="455" width="140" height="50" rx="5"
          fill="#fbf6e8" stroke="${strokeFor(hourglass, "#b45309")}" stroke-width="${strokeWFor(hourglass, 1.5)}" />
        <circle cx="520" cy="472" r="7" fill="#15803d" />
        <circle cx="550" cy="472" r="7" fill="#eab308" />
        <circle cx="580" cy="472" r="7" fill="#1d4ed8" />
        <circle cx="610" cy="472" r="7" fill="#b91c1c" />
        <text x="565" y="497" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2a1d14">四个学院计分沙漏</text>
      </g>

      <!-- Oak Front Doors (bottom center) -->
      <g ${nodeAttr(oak)}>
        <rect class="node-pill" x="430" y="540" width="140" height="52" rx="5"
          fill="#8c5832" stroke="${strokeFor(oak, "#4a2c16")}" stroke-width="${strokeWFor(oak, 2)}" />
        <text x="500" y="563" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fbf6e8">城堡橡木大门</text>
        <text x="500" y="581" text-anchor="middle" font-size="10" fill="#f3dfc1">朝西/西南 · 接石阶大草坪</text>
      </g>

      <!-- Broom Cupboard -->
      <g ${nodeAttr(broom)}>
        <rect class="node-pill" x="660" y="530" width="120" height="52" rx="5"
          fill="#e7d9bc" stroke="${strokeFor(broom, "#b45309")}" stroke-width="${strokeWFor(broom, 1.5)}" />
        <text x="720" y="560" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1d14">扫帚间</text>
      </g>

      <!-- Great Hall (right wing per img20) -->
      <g ${nodeAttr(hall)}>
        <rect class="node-pill" x="675" y="145" width="285" height="365" rx="6"
          fill="#efe3c8" stroke="${strokeFor(hall, "#7c3aed")}" stroke-width="${strokeWFor(hall, 2)}" />
        <!-- High Table -->
        <rect x="705" y="162" width="225" height="30" rx="3" fill="#b87d44" stroke="#6c4522" stroke-width="1.3" />
        <text x="817" y="181" text-anchor="middle" font-size="11" font-weight="700" fill="#fffaf0">教师席 High Table</text>

        <!-- 4 House Tables (Slytherin, Ravenclaw, Hufflepuff, Gryffindor) -->
        <rect x="703" y="216" width="32" height="226" rx="3" fill="#c78f54" stroke="#6c4522" stroke-width="1.2" />
        <text x="719" y="334" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf0" writing-mode="tb">斯莱特林</text>

        <rect x="763" y="216" width="32" height="226" rx="3" fill="#c78f54" stroke="#6c4522" stroke-width="1.2" />
        <text x="779" y="334" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf0" writing-mode="tb">拉文克劳</text>

        <rect x="823" y="216" width="32" height="226" rx="3" fill="#c78f54" stroke="#6c4522" stroke-width="1.2" />
        <text x="839" y="334" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf0" writing-mode="tb">赫奇帕奇</text>

        <rect x="883" y="216" width="32" height="226" rx="3" fill="#c78f54" stroke="#6c4522" stroke-width="1.2" />
        <text x="899" y="334" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf0" writing-mode="tb">格兰芬多</text>

        <text x="817" y="482" text-anchor="middle" font-size="16" font-weight="700" fill="#3d2618">大 礼 堂</text>
        <text x="817" y="500" text-anchor="middle" font-size="10" fill="#6b513d">正下方为地下厨房</text>
      </g>

      <!-- Great Hall Windows note -->
      <rect x="825" y="506" width="90" height="8" rx="2" fill="#7dd3fc" stroke="#0369a1" stroke-width="1" />
      <text x="870" y="532" text-anchor="middle" font-size="10.5" fill="#0369a1">大礼堂窗户</text>

      <!-- Rear Chamber with Violet Portrait -->
      <g ${nodeAttr(violet)}>
        <rect class="node-pill" x="805" y="48" width="165" height="78" rx="6"
          fill="#e7d9bc" stroke="${strokeFor(violet, "#0f766e")}" stroke-width="${strokeWFor(violet, 1.6)}" />
        <text x="887" y="80" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2a1d14">礼堂后的小房间</text>
        <text x="887" y="100" text-anchor="middle" font-size="10" fill="#5a4232">维奥莱特肖像画</text>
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

  const roomsSvg = primaryLocs
    .map((loc) => {
      const cat = categoriesById.get(loc.category) || { color: "#475569", label: "" };
      const matched = isLocMatched(loc, state);
      const isSelected = loc.id === selectedId;
      const { x, y, w, h } = loc.floorPos;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const titleFs = loc.name.length * 13 > w - 20 ? 11.5 : 13;
      const maxSumChars = Math.max(10, Math.floor((w - 24) / 11));
      const shortSummary =
        loc.summary.length > maxSumChars ? loc.summary.slice(0, maxSumChars - 1) + "…" : loc.summary;

      return `
        <g class="svg-node ${matched ? "" : "dimmed"} ${isSelected ? "selected" : ""}"
           data-location-id="${esc(loc.id)}" tabindex="0" role="button" aria-label="${esc(loc.name)}">
          <rect class="node-pill" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"
            fill="${isSelected ? "#fff3d6" : "#fffcf5"}"
            stroke="${isSelected ? "#7a2320" : cat.color}" stroke-width="${isSelected ? 2.6 : 1.7}" />
          <rect x="${x}" y="${y}" width="${w}" height="24" rx="7" fill="${cat.color}" fill-opacity="0.14" />
          <text x="${cx}" y="${y + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="${cat.color}">${esc(cat.label)}</text>
          <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="${titleFs}" font-weight="700" fill="#2a1d14">${esc(loc.name)}</text>
          ${
            h >= 100
              ? `<text x="${cx}" y="${cy + 24}" text-anchor="middle" font-size="10.5" fill="#5a4232">${esc(shortSummary)}</text>`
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
      return `
        <g class="crossref-node" data-crossref-floor="${esc(loc.floorId)}" data-location-id="${esc(loc.id)}"
           tabindex="0" role="button" aria-label="跳转至 ${esc(loc.floorId)}: ${esc(cr.label)}">
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"
            fill="#f4ead1" stroke="#7a2320" stroke-width="1.8" stroke-dasharray="6 4" />
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#7a2320">
            ↗ 跨层关联入口
          </text>
          <text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#2a1d14">
            ${esc(cr.label)}
          </text>
        </g>`;
    })
    .join("");

  const titleText = `${floorObj.name}${floorObj.ukName ? `（${floorObj.ukName}）` : ""}`;

  return `
    <svg viewBox="0 0 1000 620" role="img" aria-label="${esc(titleText)} 平面示意图">
      <rect x="0" y="0" width="1000" height="620" fill="#f5edd9" />
      <rect x="8" y="8" width="984" height="604" rx="8" fill="none" stroke="#b99c6b" stroke-width="1.6" />
      <text x="500" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="#2a1d14">${esc(titleText)}</text>
      ${
        floorObj.sideNote
          ? `<text x="500" y="604" text-anchor="middle" font-size="11" fill="#6b513d">${esc(floorObj.sideNote)}</text>`
          : ""
      }
      ${roomsSvg}
      ${portalsSvg}
    </svg>
  `;
}
