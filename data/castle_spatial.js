/**
 * Castle Spatial Layout & Moving Staircases Data Module (M1)
 * Pure offline ES module defining the 3D corridor layout, floor metadata,
 * streamlined host mapping, and dynamic moving staircases across all 11 castle floors.
 */

export const CASTLE_FLOOR_ORDER = [
  "deep",
  "dungeon",
  "1f",
  "2f",
  "3f",
  "4f",
  "5f",
  "6f",
  "7f",
  "8f",
  "towers",
];

export const CASTLE_FLOOR_META = {
  deep: {
    id: "deep",
    corridorTheme: "地底寒渊与蛇雕石窟",
    archStyle: "cavern",
    backdropSrc: "assets/scene-chamber-secrets.png",
    floorElevationIndex: 0,
  },
  dungeon: {
    id: "dungeon",
    corridorTheme: "地牢石廊与厨房果画",
    archStyle: "cavern",
    backdropSrc: "assets/scene-slytherin-dungeon.png",
    floorElevationIndex: 1,
  },
  "1f": {
    id: "1f",
    corridorTheme: "火把门厅与大礼堂中枢",
    archStyle: "vault",
    backdropSrc: "assets/scene-great-hall.png",
    floorElevationIndex: 2,
  },
  "2f": {
    id: "2f",
    corridorTheme: "核心教学走廊与石化水迹",
    archStyle: "chamber",
    backdropSrc: "assets/scene-magic-classroom.png",
    floorElevationIndex: 3,
  },
  "3f": {
    id: "3f",
    corridorTheme: "怪兽守卫与院长教职廊",
    archStyle: "chamber",
    backdropSrc: "assets/scene-clocktower-courtyard.png",
    floorElevationIndex: 4,
  },
  "4f": {
    id: "4f",
    corridorTheme: "盔甲长廊、密道与禁区尽头",
    archStyle: "vault",
    backdropSrc: "assets/scene-forbidden-corridor.png",
    floorElevationIndex: 5,
  },
  "5f": {
    id: "5f",
    corridorTheme: "哥特书库、挂毯近路与镜室",
    archStyle: "chamber",
    backdropSrc: "assets/scene-library-ror.png",
    floorElevationIndex: 6,
  },
  "6f": {
    id: "6f",
    corridorTheme: "级长彩窗浴室与东侧沼泽廊",
    archStyle: "chamber",
    backdropSrc: "assets/scene-secret-passages.png",
    floorElevationIndex: 7,
  },
  "7f": {
    id: "7f",
    corridorTheme: "高楼清静走廊与教职书房",
    archStyle: "chamber",
    backdropSrc: "assets/scene-grand-staircase.png",
    floorElevationIndex: 8,
  },
  "8f": {
    id: "8f",
    corridorTheme: "胖夫人画像、有求必应墙与校长室",
    archStyle: "vault",
    backdropSrc: "assets/scene-headmaster-office.png",
    floorElevationIndex: 9,
  },
  towers: {
    id: "towers",
    corridorTheme: "云端尖顶、观星平台与猫头鹰阁",
    archStyle: "spire",
    backdropSrc: "assets/scene-owlery-divination.png",
    floorElevationIndex: 10,
  },
};

export const CASTLE_ROOM_LAYOUT = {
  // Deep Underground (floorElevationIndex: 0)
  "philosophers-stone-chambers": {
    floorId: "deep",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.28,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "4f",
  },
  "chamber-of-secrets": {
    floorId: "deep",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.64,
    zLayer: 3,
    elevationOffset: 16,
    crossRefFloor: "2f",
  },

  // Dungeons & Basement (floorElevationIndex: 1)
  "potions-classroom": {
    floorId: "dungeon",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.2,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "1f",
  },
  "snapes-office": {
    floorId: "dungeon",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.5,
    zLayer: 3,
    elevationOffset: 12,
  },
  "slytherin-common-room": {
    floorId: "dungeon",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.8,
    zLayer: 2,
    elevationOffset: 24,
  },
  kitchens: {
    floorId: "dungeon",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.34,
    zLayer: 4,
    elevationOffset: 6,
    crossRefFloor: "1f",
  },
  "hufflepuff-common-room": {
    floorId: "dungeon",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.68,
    zLayer: 2,
    elevationOffset: 18,
  },

  // 1F — Ground Floor (floorElevationIndex: 2)
  "oak-front-doors": {
    floorId: "1f",
    wing: "center",
    depthTier: 0,
    corridorProgress: 0.15,
    zLayer: 4,
    elevationOffset: 0,
    isCorridorAnchor: true,
  },
  "entrance-hall": {
    floorId: "1f",
    wing: "center",
    depthTier: 0,
    corridorProgress: 0.32,
    zLayer: 4,
    elevationOffset: 4,
    isCorridorAnchor: true,
  },
  "waiting-chamber": {
    floorId: "1f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.16,
    zLayer: 4,
    elevationOffset: 0,
  },
  "classroom-11": {
    floorId: "1f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.36,
    zLayer: 3,
    elevationOffset: 8,
  },
  "girls-bathroom-1f": {
    floorId: "1f",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.56,
    zLayer: 2,
    elevationOffset: 16,
  },
  staffroom: {
    floorId: "1f",
    wing: "left",
    depthTier: 3,
    corridorProgress: 0.78,
    zLayer: 1,
    elevationOffset: 24,
  },
  "great-hall": {
    floorId: "1f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.25,
    zLayer: 4,
    elevationOffset: 4,
    crossRefFloor: "dungeon",
  },
  "house-hourglasses": {
    floorId: "1f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.45,
    zLayer: 3,
    elevationOffset: 12,
  },
  "filchs-office": {
    floorId: "1f",
    wing: "right",
    depthTier: 2,
    corridorProgress: 0.65,
    zLayer: 2,
    elevationOffset: 18,
  },
  "violet-rear-chamber": {
    floorId: "1f",
    wing: "right",
    depthTier: 3,
    corridorProgress: 0.85,
    zLayer: 1,
    elevationOffset: 26,
  },

  // 2F — First Floor (floorElevationIndex: 3)
  "dada-classroom": {
    floorId: "2f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.18,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "3f",
  },
  "transfiguration-classroom": {
    floorId: "2f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.48,
    zLayer: 3,
    elevationOffset: 10,
    crossRefFloor: "3f",
  },
  "muggle-studies-classroom": {
    floorId: "2f",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.78,
    zLayer: 2,
    elevationOffset: 20,
  },
  "petrified-corridor": {
    floorId: "2f",
    wing: "center",
    depthTier: 1,
    corridorProgress: 0.54,
    zLayer: 3,
    elevationOffset: 8,
    isCorridorAnchor: true,
  },
  "history-of-magic-classroom": {
    floorId: "2f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.28,
    zLayer: 4,
    elevationOffset: 4,
  },
  "hospital-wing": {
    floorId: "2f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.58,
    zLayer: 3,
    elevationOffset: 14,
    crossRefFloor: "4f",
  },
  "moaning-myrtle-bathroom": {
    floorId: "2f",
    wing: "right",
    depthTier: 2,
    corridorProgress: 0.84,
    zLayer: 2,
    elevationOffset: 24,
    crossRefFloor: "deep",
  },

  // 3F — Second Floor (floorElevationIndex: 4)
  "headmaster-entrance": {
    floorId: "3f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.24,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "8f",
  },
  "mcgonagall-office": {
    floorId: "3f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.68,
    zLayer: 2,
    elevationOffset: 14,
    crossRefFloor: "2f",
  },
  "dada-office": {
    floorId: "3f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.46,
    zLayer: 3,
    elevationOffset: 8,
    crossRefFloor: "2f",
  },

  // 4F — Third Floor (floorElevationIndex: 5)
  "charms-classroom": {
    floorId: "4f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.18,
    zLayer: 4,
    elevationOffset: 0,
  },
  "one-eyed-witch": {
    floorId: "4f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.48,
    zLayer: 3,
    elevationOffset: 10,
  },
  "gryffindor-shortcut-4f": {
    floorId: "4f",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.78,
    zLayer: 2,
    elevationOffset: 20,
    crossRefFloor: "8f",
  },
  "trophy-room": {
    floorId: "4f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.28,
    zLayer: 4,
    elevationOffset: 4,
  },
  "umbridge-office": {
    floorId: "4f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.58,
    zLayer: 3,
    elevationOffset: 14,
  },
  "forbidden-corridor-4f": {
    floorId: "4f",
    wing: "right",
    depthTier: 2,
    corridorProgress: 0.84,
    zLayer: 2,
    elevationOffset: 24,
    crossRefFloor: "deep",
  },

  // 5F — Fourth Floor (floorElevationIndex: 6)
  library: {
    floorId: "5f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.18,
    zLayer: 4,
    elevationOffset: 0,
  },
  "tapestry-shortcut-5f": {
    floorId: "5f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.48,
    zLayer: 3,
    elevationOffset: 10,
    crossRefFloor: "2f",
  },
  "gryffindor-shortcut-5f": {
    floorId: "5f",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.78,
    zLayer: 2,
    elevationOffset: 20,
    crossRefFloor: "8f",
  },
  "mirror-of-erised-room": {
    floorId: "5f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.28,
    zLayer: 4,
    elevationOffset: 4,
  },
  "student-bathroom-5f": {
    floorId: "5f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.58,
    zLayer: 3,
    elevationOffset: 14,
  },
  "collapsed-hogsmeade-passage": {
    floorId: "5f",
    wing: "right",
    depthTier: 2,
    corridorProgress: 0.84,
    zLayer: 2,
    elevationOffset: 24,
  },

  // 6F — Fifth Floor (floorElevationIndex: 7)
  "prefects-bathroom": {
    floorId: "6f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.28,
    zLayer: 4,
    elevationOffset: 0,
  },
  "gregory-corridor": {
    floorId: "6f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.64,
    zLayer: 2,
    elevationOffset: 12,
  },

  // 7F — Sixth Floor (floorElevationIndex: 8)
  "slughorn-office": {
    floorId: "7f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.3,
    zLayer: 4,
    elevationOffset: 0,
  },
  "boys-bathroom-7f": {
    floorId: "7f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.66,
    zLayer: 2,
    elevationOffset: 12,
  },

  // 8F — Seventh Floor (floorElevationIndex: 9)
  "gryffindor-common-room": {
    floorId: "8f",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.24,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "towers",
  },
  "flitwick-office": {
    floorId: "8f",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.64,
    zLayer: 2,
    elevationOffset: 14,
    crossRefFloor: "towers",
  },
  "room-of-requirement": {
    floorId: "8f",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.4,
    zLayer: 3,
    elevationOffset: 6,
  },
  "headmaster-office": {
    floorId: "8f",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.78,
    zLayer: 1,
    elevationOffset: 22,
    crossRefFloor: "3f",
  },

  // The Five Towers (floorElevationIndex: 10)
  "west-tower-owlery": {
    floorId: "towers",
    wing: "left",
    depthTier: 0,
    corridorProgress: 0.2,
    zLayer: 4,
    elevationOffset: 0,
    crossRefFloor: "8f",
  },
  "astronomy-tower": {
    floorId: "towers",
    wing: "left",
    depthTier: 1,
    corridorProgress: 0.5,
    zLayer: 3,
    elevationOffset: 16,
  },
  "movie-dark-tower": {
    floorId: "towers",
    wing: "left",
    depthTier: 2,
    corridorProgress: 0.78,
    zLayer: 2,
    elevationOffset: 28,
    crossRefFloor: "8f",
  },
  "gryffindor-tower": {
    floorId: "towers",
    wing: "right",
    depthTier: 0,
    corridorProgress: 0.32,
    zLayer: 4,
    elevationOffset: 8,
    crossRefFloor: "8f",
  },
  "ravenclaw-tower": {
    floorId: "towers",
    wing: "right",
    depthTier: 1,
    corridorProgress: 0.62,
    zLayer: 3,
    elevationOffset: 20,
  },
  "north-tower-divination": {
    floorId: "towers",
    wing: "right",
    depthTier: 2,
    corridorProgress: 0.84,
    zLayer: 2,
    elevationOffset: 32,
  },
};

export const STREAMLINED_HOST_MAP = {
  "broom-cupboard": "entrance-hall",
  "marble-staircase": "entrance-hall",
  "movie-moving-staircases": "gryffindor-tower",
  "movie-quad-courtyard": "movie-dark-tower",
  "movie-clock-tower": "movie-dark-tower",
  "movie-central-tower": "movie-dark-tower",
  "movie-long-gallery": "movie-dark-tower",
  "movie-bridge-24": "movie-dark-tower",
};

export const MOVING_STAIRCASES = [
  {
    id: "grand-stair-main",
    label: "大理石主移动楼梯",
    homeFloors: ["1f", "2f", "3f", "4f", "5f", "6f", "7f", "8f"],
    targets: [
      { fromFloor: "1f", toFloor: "2f", angleDeg: -16, routeId: "r4" },
      { fromFloor: "1f", toFloor: "3f", angleDeg: 14, routeId: "r4" },
      { fromFloor: "2f", toFloor: "3f", angleDeg: -18, routeId: "r5" },
      { fromFloor: "2f", toFloor: "1f", angleDeg: 20, routeId: null },
      { fromFloor: "3f", toFloor: "4f", angleDeg: -14, routeId: null },
      { fromFloor: "3f", toFloor: "2f", angleDeg: 18, routeId: "r5" },
      { fromFloor: "4f", toFloor: "5f", angleDeg: -16, routeId: null },
      { fromFloor: "4f", toFloor: "3f", angleDeg: 16, routeId: null },
      { fromFloor: "4f", toFloor: "8f", angleDeg: -30, routeId: "r7" },
      { fromFloor: "5f", toFloor: "6f", angleDeg: -18, routeId: null },
      { fromFloor: "5f", toFloor: "4f", angleDeg: 18, routeId: null },
      { fromFloor: "5f", toFloor: "8f", angleDeg: -28, routeId: "r7" },
      { fromFloor: "6f", toFloor: "7f", angleDeg: -14, routeId: null },
      { fromFloor: "6f", toFloor: "5f", angleDeg: 20, routeId: "r6" },
      { fromFloor: "7f", toFloor: "8f", angleDeg: -20, routeId: null },
      { fromFloor: "7f", toFloor: "6f", angleDeg: 16, routeId: null },
      { fromFloor: "8f", toFloor: "towers", angleDeg: -22, routeId: "r7" },
      { fromFloor: "8f", toFloor: "7f", angleDeg: 18, routeId: null },
    ],
  },
  {
    id: "tower-spiral-stair",
    label: "塔楼旋转阶梯",
    homeFloors: ["towers", "8f"],
    targets: [
      { fromFloor: "towers", toFloor: "8f", angleDeg: -18, routeId: "r7" },
      { fromFloor: "towers", toFloor: "5f", angleDeg: 22, routeId: "r7" },
      { fromFloor: "towers", toFloor: "4f", angleDeg: 34, routeId: "r7" },
      { fromFloor: "8f", toFloor: "towers", angleDeg: -12, routeId: "r7" },
    ],
  },
  {
    id: "gargoyle-spiral",
    label: "石头怪兽螺旋梯",
    homeFloors: ["3f", "8f"],
    targets: [
      { fromFloor: "3f", toFloor: "8f", angleDeg: -34, routeId: "r4" },
      { fromFloor: "8f", toFloor: "3f", angleDeg: 32, routeId: "r4" },
    ],
  },
  {
    id: "tapestry-stair",
    label: "挂毯暗门楼梯",
    homeFloors: ["5f", "2f"],
    targets: [
      { fromFloor: "5f", toFloor: "2f", angleDeg: 32, routeId: "r6" },
      { fromFloor: "2f", toFloor: "5f", angleDeg: -32, routeId: "r6" },
    ],
  },
  {
    id: "dungeon-split-stair",
    label: "地牢与厨房分流阶梯",
    homeFloors: ["1f", "dungeon"],
    targets: [
      { fromFloor: "dungeon", toFloor: "1f", angleDeg: -18, routeId: "r3" },
      { fromFloor: "dungeon", toFloor: "deep", angleDeg: 24, routeId: null },
      { fromFloor: "1f", toFloor: "dungeon", angleDeg: 26, routeId: "r3" },
    ],
  },
  {
    id: "deep-chute-stair",
    label: "深渊滑道与活板门石阶",
    homeFloors: ["deep", "2f", "4f"],
    targets: [
      { fromFloor: "deep", toFloor: "dungeon", angleDeg: -22, routeId: "r11" },
      { fromFloor: "deep", toFloor: "4f", angleDeg: 18, routeId: "r11" },
      { fromFloor: "deep", toFloor: "2f", angleDeg: 34, routeId: "r12" },
      { fromFloor: "4f", toFloor: "deep", angleDeg: 34, routeId: "r11" },
      { fromFloor: "2f", toFloor: "deep", angleDeg: 36, routeId: "r12" },
    ],
  },
];

const PRIMARY_STAIRCASE_FOR_FLOOR = {
  deep: "deep-chute-stair",
  dungeon: "dungeon-split-stair",
  "1f": "grand-stair-main",
  "2f": "grand-stair-main",
  "3f": "grand-stair-main",
  "4f": "grand-stair-main",
  "5f": "grand-stair-main",
  "6f": "grand-stair-main",
  "7f": "grand-stair-main",
  "8f": "grand-stair-main",
  towers: "tower-spiral-stair",
};

function isRoomMatched(loc, opts) {
  if (!opts) return true;
  if (opts.activeCategory && loc.category !== opts.activeCategory) return false;
  if (opts.onlyBookVsFilm && !loc.bookVsFilm) return false;
  if (opts.searchQuery) {
    const normalise = text => text.toLowerCase().replace(/[’‘]/g, "'");
    const q = normalise(String(opts.searchQuery).trim());
    if (q) {
      const hay = normalise([loc.name, loc.enName, loc.summary, loc.floorLabel, ...(loc.searchAliases || [])].join(' '));
      if (!hay.includes(q)) return false;
    }
  }
  return true;
}

export function getCastleRoomsForFloor(floorId, locations = [], opts = {}) {
  const rooms = [];
  for (const loc of locations) {
    const layout = CASTLE_ROOM_LAYOUT[loc.id];
    if (!layout || layout.floorId !== floorId) continue;
    rooms.push({
      loc,
      layout,
      matched: isRoomMatched(loc, opts),
    });
  }
  rooms.sort((a, b) => {
    if (a.layout.depthTier !== b.layout.depthTier) {
      return a.layout.depthTier - b.layout.depthTier;
    }
    if (a.layout.corridorProgress !== b.layout.corridorProgress) {
      return a.layout.corridorProgress - b.layout.corridorProgress;
    }
    return String(a.layout.wing).localeCompare(String(b.layout.wing));
  });
  return rooms;
}

export function getStaircasesForFloor(floorId) {
  const primaryId = PRIMARY_STAIRCASE_FOR_FLOOR[floorId] || "grand-stair-main";
  const primary = [];
  const secondary = [];

  for (const stair of MOVING_STAIRCASES) {
    for (const target of stair.targets) {
      if (target.fromFloor !== floorId) continue;
      const landing = {
        staircaseId: stair.id,
        label: stair.label,
        fromFloor: target.fromFloor,
        toFloor: target.toFloor,
        angleDeg: target.angleDeg,
        routeId: target.routeId,
      };
      if (stair.id === primaryId) {
        primary.push(landing);
      } else {
        secondary.push(landing);
      }
    }
  }

  return { primary, secondary };
}

export function getAdjacentFloors(floorId) {
  const idx = CASTLE_FLOOR_ORDER.indexOf(floorId);
  if (idx === -1) return { above: null, below: null };
  return {
    above: idx < CASTLE_FLOOR_ORDER.length - 1 ? CASTLE_FLOOR_ORDER[idx + 1] : null,
    below: idx > 0 ? CASTLE_FLOOR_ORDER[idx - 1] : null,
  };
}
