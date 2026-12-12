/**
 * 3D Layered Hogwarts Castle Spatial View Renderer (M2)
 * Pure offline ES module rendering both Mode A ("corridor") and Mode B ("elevation"),
 * plus the Vertical Elevation Spine (#castle-floor-spine) and VN Floor Chronicle HUD (#castle-floor-hud).
 */

import {
  CASTLE_FLOOR_ORDER,
  CASTLE_FLOOR_META,
  STREAMLINED_HOST_MAP,
  getCastleRoomsForFloor,
  getStaircasesForFloor,
  getAdjacentFloors,
} from "../data/castle_spatial.js";
import { getLocationArtwork, getFloorBackdrop } from "./art_catalog.js";
import {
  esc,
  getDisplayCategoryColor,
  chamberSilhouettePath,
} from "./svg_ink.js";

const FLOOR_FALLBACK_META = {
  deep: { badge: "深处", name: "地下深处", ukName: "Deep Underground", shortLabel: "地下深处", sideNote: "由二楼桃金娘盥洗室或四楼禁区活板门通达" },
  dungeon: { badge: "地下", name: "地下 · 地牢与厨房", ukName: "Dungeons & Basement", shortLabel: "地下层", sideNote: "门厅左梯下地牢（魔药/斯莱特林），右梯下厨房与赫奇帕奇" },
  "1f": { badge: "1F", name: "一楼 · 门厅与大礼堂", ukName: "Ground Floor", shortLabel: "一楼 (GF)", sideNote: "英制 Ground Floor = 中译一楼" },
  "2f": { badge: "2F", name: "二楼 · 教室核心层", ukName: "First Floor", shortLabel: "二楼 (1F)", sideNote: "英制 First Floor = 中译二楼" },
  "3f": { badge: "3F", name: "三楼 · 校长梯口与办公室", ukName: "Second Floor", shortLabel: "三楼 (2F)", sideNote: "英制 Second Floor = 中译三楼" },
  "4f": { badge: "4F", name: "四楼 · 禁区、魔咒与密道", ukName: "Third Floor", shortLabel: "四楼 (3F)", sideNote: "英制 Third Floor = 中译四楼" },
  "5f": { badge: "5F", name: "五楼 · 图书馆与魔镜教室", ukName: "Fourth Floor", shortLabel: "五楼 (4F)", sideNote: "英制 Fourth Floor = 中译五楼" },
  "6f": { badge: "6F", name: "六楼 · 级长盥洗室与东走廊", ukName: "Fifth Floor", shortLabel: "六楼 (5F)", sideNote: "英制 Fifth Floor = 中译六楼" },
  "7f": { badge: "7F", name: "七楼 · 斯拉格霍恩办公室", ukName: "Sixth Floor", shortLabel: "七楼 (6F)", sideNote: "英制 Sixth Floor = 中译七楼" },
  "8f": { badge: "8F", name: "八楼 · 格兰芬多与校长室", ukName: "Seventh Floor", shortLabel: "八楼 (7F)", sideNote: "英制 Seventh Floor = 中译八楼" },
  towers: { badge: "塔楼", name: "五大塔楼", ukName: "The Five Towers", shortLabel: "五大塔楼", sideNote: "格兰芬多塔、拉文克劳塔、天文塔、西塔楼、北塔楼" },
};

const DEPTH_SCALES = [1.0, 0.94, 0.88, 0.82];

function normalizeSubmode(rawMode) {
  if (rawMode === "elevation") return "elevation";
  // Canonicalize legacy "floorplan" or unknown values to "corridor"
  return "corridor";
}

function normalizeFloorId(rawFloor) {
  if (rawFloor && CASTLE_FLOOR_ORDER.includes(rawFloor)) {
    return rawFloor;
  }
  return "1f";
}

function formatAngle(angleDeg) {
  const num = Number(angleDeg);
  if (!Number.isFinite(num)) return "0°";
  return `${num > 0 ? "+" : ""}${num}°`;
}

function getFloorDisplay(floorId, floorsById) {
  const fObj = floorsById.get(floorId);
  const fb = FLOOR_FALLBACK_META[floorId] || {
    badge: String(floorId || "").toUpperCase(),
    name: floorId,
    ukName: "",
    shortLabel: floorId,
    sideNote: "",
  };
  const spatial = CASTLE_FLOOR_META[floorId] || {
    corridorTheme: "",
    archStyle: "chamber",
    backdropSrc: getFloorBackdrop(floorId).src,
    floorElevationIndex: 0,
  };
  return {
    id: floorId,
    badge: fb.badge,
    name: fObj?.name || fb.name,
    ukName: fObj?.ukName || fb.ukName,
    shortLabel: fObj?.shortLabel || fb.shortLabel,
    sideNote: fObj?.sideNote || fb.sideNote,
    corridorTheme: spatial.corridorTheme,
    archStyle: spatial.archStyle,
    backdropSrc: spatial.backdropSrc || getFloorBackdrop(floorId).src,
    floorElevationIndex: spatial.floorElevationIndex,
  };
}

function resolveEffectiveSelectedId(selectedLocationId) {
  if (!selectedLocationId) return null;
  return STREAMLINED_HOST_MAP[selectedLocationId] || selectedLocationId;
}

function resolveActiveStaircase(state, floorId, floorsById) {
  const { primary, secondary } = getStaircasesForFloor(floorId);
  const landings = [...primary, ...secondary];
  const fallback = landings[0] || {
    staircaseId: "grand-stair-main",
    label: "大理石主移动楼梯",
    fromFloor: floorId,
    toFloor: getAdjacentFloors(floorId).above || getAdjacentFloors(floorId).below || "1f",
    angleDeg: -16,
    routeId: null,
  };

  const raw = state?.staircase || state?.staircaseState || null;
  let active = fallback;
  let isSwinging = false;

  if (raw && raw.fromFloor === floorId && raw.toFloor) {
    const matched = landings.find(
      (l) => l.staircaseId === raw.activeId && l.toFloor === raw.toFloor
    );
    active = {
      staircaseId: raw.activeId || matched?.staircaseId || fallback.staircaseId,
      label: raw.label || matched?.label || fallback.label,
      fromFloor: floorId,
      toFloor: raw.toFloor,
      angleDeg: Number.isFinite(Number(raw.angleDeg))
        ? Number(raw.angleDeg)
        : matched?.angleDeg ?? fallback.angleDeg,
      routeId: matched?.routeId ?? fallback.routeId,
    };
    isSwinging = Boolean(raw.isSwinging);
  }

  const targetFloorDisplay = getFloorDisplay(active.toFloor, floorsById);
  return {
    ...active,
    isSwinging,
    toFloorLabel: raw?.toFloorLabel || targetFloorDisplay.shortLabel,
    landingCount: landings.length,
  };
}

function renderArchCrownSvg(archStyle, color, isSelected) {
  const strokeCol = isSelected ? "#d4af64" : color;
  const path = chamberSilhouettePath(2, 2, 196, 18, archStyle === "spire" ? "spire" : archStyle === "vault" ? "vault" : "chamber");
  return `
    <svg class="portal-arch-crown" viewBox="0 0 200 22" preserveAspectRatio="none" aria-hidden="true">
      <path d="${path}" fill="none" stroke="${esc(strokeCol)}" stroke-width="1.5" stroke-opacity="0.72" />
      <circle cx="14" cy="11" r="2" fill="#8a692b" opacity="0.7" />
      <circle cx="186" cy="11" r="2" fill="#8a692b" opacity="0.7" />
    </svg>
  `;
}

function renderRoomPortalHtml(entry, ctx) {
  const { loc, layout, matched } = entry;
  const {
    categoriesById,
    selectedLocationId,
    effectiveSelectedId,
    floorsById,
    archStyle,
    compact = false,
  } = ctx;

  const cat = categoriesById?.get?.(loc.category) || { id: loc.category, label: loc.category, color: "#57534d" };
  const color = getDisplayCategoryColor(loc.category, cat.color);
  const art = getLocationArtwork(loc);
  const isSelected = loc.id === selectedLocationId || loc.id === effectiveSelectedId;
  const depthTier = Math.max(0, Math.min(3, Number(layout.depthTier ?? 0)));
  const depthScale = DEPTH_SCALES[depthTier] ?? 0.88;
  const inwardPct = depthTier * 5;
  const staggerPx = layout.wing === "right" ? -Math.min(10, depthTier * 3 + 4) : Math.min(10, depthTier * 3);
  const crossRefFloor = layout.crossRefFloor || null;
  const crossFloorDisplay = crossRefFloor ? getFloorDisplay(crossRefFloor, floorsById) : null;

  const slotStyle = [
    `--cat-color:${color}`,
    `--depth-scale:${depthScale}`,
    `--inward-inset:${inwardPct}%`,
    `--stagger-offset:${staggerPx}px`,
    `--corridor-progress:${Number(layout.corridorProgress ?? 0.5).toFixed(2)}`,
    `--elevation-offset:${Number(layout.elevationOffset ?? 0)}px`,
  ].join(";");

  const portalClasses = [
    "castle-room-portal",
    "svg-node",
    compact ? "is-compact" : "",
    isSelected ? "selected" : "",
    matched ? "" : "dimmed",
  ]
    .filter(Boolean)
    .join(" ");

  const crossRefHtml =
    !compact && crossRefFloor
      ? `<button type="button" class="portal-crossref-link crossref-node" data-crossref-floor="${esc(crossRefFloor)}" data-location-id="${esc(loc.id)}" aria-label="跨层前往 ${esc(crossFloorDisplay.shortLabel)} · ${esc(loc.name)}">↗ 通往${esc(crossFloorDisplay.badge)}</button>`
      : "";

  if (compact) {
    return `
      <div class="castle-portal-slot is-compact" data-wing="${esc(layout.wing)}" data-depth-tier="${esc(depthTier)}" style="${esc(slotStyle)}">
        <button type="button"
          class="${portalClasses}"
          data-location-id="${esc(loc.id)}"
          data-floor-id="${esc(layout.floorId)}"
          data-wing="${esc(layout.wing)}"
          data-depth-tier="${esc(depthTier)}"
          data-z-layer="${esc(layout.zLayer)}"
          aria-label="${esc(loc.name)}（${esc(cat.label)}）">
          <span class="portal-cat-seal" style="background:${esc(color)}" aria-hidden="true"></span>
          <span class="portal-compact-copy">
            <span class="portal-title">${esc(loc.name)}</span>
          </span>
        </button>
        ${crossRefHtml}
      </div>
    `;
  }

  return `
    <div class="castle-portal-slot" data-wing="${esc(layout.wing)}" data-depth-tier="${esc(depthTier)}" style="${esc(slotStyle)}">
      <button type="button"
        class="${portalClasses}"
        data-location-id="${esc(loc.id)}"
        data-floor-id="${esc(layout.floorId)}"
        data-wing="${esc(layout.wing)}"
        data-depth-tier="${esc(depthTier)}"
        data-z-layer="${esc(layout.zLayer)}"
        aria-label="${esc(loc.name)}（${esc(cat.label)} · ${esc(loc.enName || "")}）">
        ${renderArchCrownSvg(archStyle, color, isSelected)}
        <div class="portal-inner">
          <div class="portal-vignette-frame" aria-hidden="true">
            <img class="portal-vignette-img" src="${esc(art.src)}" alt="" decoding="async" />
          </div>
          <div class="portal-copy">
            <div class="portal-meta-row">
              <span class="portal-cat-seal" style="background:${esc(color)}" aria-hidden="true"></span>
              <span class="portal-cat-label">${esc(cat.label)}</span>
            </div>
            <strong class="portal-title">${esc(loc.name)}</strong>
            <span class="portal-subtitle">${esc(loc.enName || art.caption || "")}</span>
          </div>
        </div>
      </button>
      ${crossRefHtml}
    </div>
  `;
}

function renderMovingStaircaseSvg(angleDeg, toFloorBadge) {
  // Architectural perspective stone staircase with brass balusters, stone pivot turret, and destination sigil
  return `
    <svg class="moving-staircase-svg" viewBox="0 0 220 180" aria-hidden="true">
      <!-- Outer Brass Compass Ring -->
      <circle cx="110" cy="96" r="72" fill="none" stroke="#8a692b" stroke-width="1.4" stroke-dasharray="4 3" stroke-opacity="0.6" />
      <circle cx="110" cy="96" r="58" fill="#1c1f24" fill-opacity="0.92" stroke="#b38e49" stroke-width="1.2" stroke-opacity="0.45" />

      <!-- Upper Destination Landing Arch -->
      <path d="M 76 34 L 76 18 Q 110 4 144 18 L 144 34 Z" fill="#2a2d33" stroke="#8a692b" stroke-width="1.5" />
      <polygon points="110,9 116,18 104,18" fill="#d4af64" />
      <text x="110" y="30" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f2efe9" data-stair-field="toFloorBadge">${esc(toFloorBadge)}</text>

      <!-- Carved Perspective Stone Steps & Brass Balusters -->
      <path d="M 80 34 L 140 34 L 164 152 L 56 152 Z" fill="#2f3238" stroke="#8a692b" stroke-width="1.6" />
      <path d="M 83 46 L 137 46 M 80 60 L 140 60 M 76 74 L 144 74 M 72 89 L 148 89 M 68 105 L 152 105 M 64 121 L 156 121 M 60 137 L 160 137"
        stroke="#b8b2a6" stroke-width="1.5" stroke-opacity="0.72" />
      <path d="M 83 49 L 137 49 M 80 63 L 140 63 M 76 77 L 144 77 M 72 92 L 148 92 M 68 108 L 152 108 M 64 124 L 156 124 M 60 140 L 160 140"
        stroke="#17191c" stroke-width="1.8" stroke-opacity="0.7" />

      <!-- Twin Brass Handrails & Baluster Posts -->
      <line x1="78" y1="32" x2="54" y2="154" stroke="#d4af64" stroke-width="2.6" stroke-linecap="round" />
      <line x1="142" y1="32" x2="166" y2="154" stroke="#d4af64" stroke-width="2.6" stroke-linecap="round" />
      <circle cx="78" cy="32" r="3" fill="#d4af64" />
      <circle cx="142" cy="32" r="3" fill="#d4af64" />
      <circle cx="54" cy="154" r="3.4" fill="#d4af64" />
      <circle cx="166" cy="154" r="3.4" fill="#d4af64" />

      <!-- Central Stone Pivot Turret & Angle Indicator -->
      <circle cx="110" cy="100" r="14" fill="#22252a" stroke="#d4af64" stroke-width="2" />
      <circle cx="110" cy="100" r="6" fill="#8a692b" />
      <line x1="110" y1="100" x2="110" y2="42" stroke="#d4af64" stroke-width="1.3" stroke-dasharray="2.5 2.5" stroke-opacity="0.7" />
    </svg>
  `;
}

function renderMovingStaircaseSystem(stair, floorsById, compact = false) {
  const toDisplay = getFloorDisplay(stair.toFloor, floorsById);
  const angleText = formatAngle(stair.angleDeg);
  const stateLabel = stair.isSwinging ? "转向中" : "已连通";
  const stairState = stair.isSwinging ? "swinging" : "connected";

  return `
    <div class="moving-staircase-system ${compact ? "is-compact" : ""}"
      data-staircase-id="${esc(stair.staircaseId)}"
      data-from-floor="${esc(stair.fromFloor)}"
      data-to-floor="${esc(stair.toFloor)}"
      data-angle="${esc(stair.angleDeg)}"
      data-stair-state="${stairState}">
      <div class="staircase-turret-header">
        <span class="staircase-name" data-stair-field="label">${esc(stair.label)}</span>
        <div class="staircase-stage-badge" aria-live="polite">
          <span class="stair-badge-state" data-stair-field="stateText">${stateLabel}</span>
          <span class="stair-badge-target">→ <strong data-stair-field="toFloorLabel">${esc(stair.toFloorLabel)}</strong></span>
          <span class="stair-badge-angle" data-stair-field="angle">${esc(angleText)}</span>
        </div>
      </div>

      <button type="button"
        class="moving-staircase-flight"
        data-action="traverse-staircase"
        data-target-floor="${esc(stair.toFloor)}"
        style="--stair-angle:${esc(stair.angleDeg)}deg;transform:rotate(${esc(stair.angleDeg)}deg)"
        aria-label="沿${esc(stair.label)}登梯前往${esc(stair.toFloorLabel)}（倾角 ${esc(angleText)}）">
        ${renderMovingStaircaseSvg(stair.angleDeg, toDisplay.badge)}
      </button>

      <div class="staircase-controls">
        <button type="button" class="staircase-ctrl-btn" data-action="shift-staircase">摆动楼梯</button>
        <button type="button" class="staircase-ctrl-btn primary" data-action="traverse-staircase" data-target-floor="${esc(stair.toFloor)}">
          登梯前往 ${esc(toDisplay.shortLabel)}
        </button>
      </div>
    </div>
  `;
}

function renderCorridorAxisSvg(leftRooms, rightRooms) {
  const topY = 76;
  const bottomY = 512;
  const spanY = bottomY - topY;
  const beamPaths = [];

  for (const entry of leftRooms) {
    const p = Number(entry.layout.corridorProgress ?? 0.5);
    const y = Math.round(468 - p * 356);
    const t = Math.max(0, Math.min(1, (y - topY) / spanY));
    const xCurb = Math.round(94 - t * 86);
    beamPaths.push(`<path d="M 0 ${y} L ${xCurb} ${y}" stroke="#b38e49" stroke-width="1.7" stroke-dasharray="4 3" stroke-opacity="0.72" />`);
    beamPaths.push(`<circle cx="${xCurb}" cy="${y}" r="3.4" fill="#d4af64" fill-opacity="0.9" stroke="#17191c" stroke-width="1" />`);
  }
  for (const entry of rightRooms) {
    const p = Number(entry.layout.corridorProgress ?? 0.5);
    const y = Math.round(468 - p * 356);
    const t = Math.max(0, Math.min(1, (y - topY) / spanY));
    const xCurb = Math.round(266 + t * 86);
    beamPaths.push(`<path d="M 360 ${y} L ${xCurb} ${y}" stroke="#b38e49" stroke-width="1.7" stroke-dasharray="4 3" stroke-opacity="0.72" />`);
    beamPaths.push(`<circle cx="${xCurb}" cy="${y}" r="3.4" fill="#d4af64" fill-opacity="0.9" stroke="#17191c" stroke-width="1" />`);
  }

  return `
    <svg class="castle-corridor-svg" viewBox="0 0 360 520" preserveAspectRatio="none" aria-hidden="true">
      <!-- Vanishing Threshold Arch Opening Framing Backdrop Scene -->
      <path d="M 94 76 L 94 40 Q 180 4 266 40 L 266 76" fill="none" stroke="#d4af64" stroke-width="1.5" stroke-opacity="0.58" />

      <!-- Trapezoidal Perspective Flagstone Floor (Starts below vanishing arch threshold) -->
      <path d="M 94 76 L 266 76 L 352 512 L 8 512 Z" fill="#22252a" fill-opacity="0.78" stroke="#8a692b" stroke-width="1.5" stroke-opacity="0.65" />
      <path d="M 118 76 L 242 76 L 308 512 L 52 512 Z" fill="none" stroke="#b38e49" stroke-width="0.95" stroke-opacity="0.4" />

      <!-- Converging Perspective Colonnade Ribs -->
      <line x1="180" y1="76" x2="180" y2="512" stroke="#57534d" stroke-width="0.95" stroke-dasharray="6 5" stroke-opacity="0.4" />
      <line x1="138" y1="76" x2="96" y2="512" stroke="#57534d" stroke-width="0.85" stroke-opacity="0.32" />
      <line x1="222" y1="76" x2="264" y2="512" stroke="#57534d" stroke-width="0.85" stroke-opacity="0.32" />

      <!-- Horizontal Flagstone Mortar Courses -->
      <line x1="86" y1="118" x2="274" y2="118" stroke="#57534d" stroke-width="0.85" stroke-opacity="0.36" />
      <line x1="72" y1="186" x2="288" y2="186" stroke="#57534d" stroke-width="0.95" stroke-opacity="0.4" />
      <line x1="56" y1="264" x2="304" y2="264" stroke="#57534d" stroke-width="1.05" stroke-opacity="0.44" />
      <line x1="38" y1="352" x2="322" y2="352" stroke="#57534d" stroke-width="1.15" stroke-opacity="0.48" />
      <line x1="20" y1="444" x2="340" y2="444" stroke="#57534d" stroke-width="1.25" stroke-opacity="0.52" />

      <!-- Doorway Threshold Beams Connecting Left/Right Rooms to Corridor Curbs -->
      ${beamPaths.join("")}
    </svg>
  `;
}

function renderBackdropVaultSvg(archStyle) {
  const archTop = archStyle === "spire" ? "M 80 340 L 80 120 L 240 22 L 400 120 L 400 340" : "M 72 340 L 72 140 Q 240 16 408 140 L 408 340";
  return `
    <svg class="castle-backdrop-vault-svg" viewBox="0 0 480 360" preserveAspectRatio="none" aria-hidden="true">
      <!-- Outer Gothic Perspective Ribs -->
      <path d="M 18 356 L 44 70 Q 240 -10 436 70 L 462 356" fill="none" stroke="#8a692b" stroke-width="1.5" stroke-opacity="0.4" />
      <path d="${archTop}" fill="none" stroke="#d4af64" stroke-width="1.8" stroke-opacity="0.56" />
      <line x1="24" y1="42" x2="108" y2="128" stroke="#8a692b" stroke-width="1.2" stroke-opacity="0.42" />
      <line x1="456" y1="42" x2="372" y2="128" stroke="#8a692b" stroke-width="1.2" stroke-opacity="0.42" />

      <!-- Warm Brass Torch Sconces Flanking the Arch -->
      <circle cx="62" cy="176" r="5" fill="#d4af64" fill-opacity="0.65" />
      <circle cx="62" cy="176" r="11" fill="none" stroke="#8a692b" stroke-width="1.1" stroke-opacity="0.48" />
      <circle cx="418" cy="176" r="5" fill="#d4af64" fill-opacity="0.65" />
      <circle cx="418" cy="176" r="11" fill="none" stroke="#8a692b" stroke-width="1.1" stroke-opacity="0.48" />
    </svg>
  `;
}

function renderCorridorModeStage(state, ctx) {
  const { activeFloor, floorsById, categoriesById, locations, selectedLocationId, effectiveSelectedId, filterOpts } = ctx;
  const floorDisplay = getFloorDisplay(activeFloor, floorsById);
  const adjacent = getAdjacentFloors(activeFloor);
  const aboveDisplay = adjacent.above ? getFloorDisplay(adjacent.above, floorsById) : null;
  const belowDisplay = adjacent.below ? getFloorDisplay(adjacent.below, floorsById) : null;

  const rooms = getCastleRoomsForFloor(activeFloor, locations, filterOpts);
  // Order far-to-near (highest depthTier/progress at top, foreground near bottom)
  const sortFarToNear = (a, b) => {
    if (b.layout.depthTier !== a.layout.depthTier) return b.layout.depthTier - a.layout.depthTier;
    return b.layout.corridorProgress - a.layout.corridorProgress;
  };
  const leftRooms = rooms.filter((r) => r.layout.wing === "left").sort(sortFarToNear);
  const rightRooms = rooms.filter((r) => r.layout.wing === "right").sort(sortFarToNear);
  const centerRooms = rooms.filter((r) => r.layout.wing === "center").sort(sortFarToNear);

  const activeStair = resolveActiveStaircase(state, activeFloor, floorsById);
  const transitionDir =
    state?.floorTransition === "ascend" || state?.floorTransition === "descend"
      ? state.floorTransition
      : "none";

  const roomCtx = {
    categoriesById,
    selectedLocationId,
    effectiveSelectedId,
    floorsById,
    archStyle: floorDisplay.archStyle,
    compact: false,
  };

  const aboveLayerHtml = aboveDisplay
    ? `
      <div class="castle-strata-band is-above" data-floor-layer="above" data-floor="${esc(aboveDisplay.id)}">
        <button type="button" class="strata-band-btn" data-floor="${esc(aboveDisplay.id)}" data-action="step-floor-up" aria-label="上楼前往 ${esc(aboveDisplay.name)}">
          <span class="strata-dir-tag">↑ 上一层</span>
          <span class="strata-floor-badge">${esc(aboveDisplay.badge)}</span>
          <strong class="strata-floor-name">${esc(aboveDisplay.shortLabel)}</strong>
          <span class="strata-floor-theme">${esc(aboveDisplay.corridorTheme)}</span>
        </button>
      </div>`
    : "";

  const belowLayerHtml = belowDisplay
    ? `
      <div class="castle-strata-band is-below" data-floor-layer="below" data-floor="${esc(belowDisplay.id)}">
        <button type="button" class="strata-band-btn" data-floor="${esc(belowDisplay.id)}" data-action="step-floor-down" aria-label="下楼前往 ${esc(belowDisplay.name)}">
          <span class="strata-dir-tag">↓ 下一层</span>
          <span class="strata-floor-badge">${esc(belowDisplay.badge)}</span>
          <strong class="strata-floor-name">${esc(belowDisplay.shortLabel)}</strong>
          <span class="strata-floor-theme">${esc(belowDisplay.corridorTheme)}</span>
        </button>
      </div>`
    : "";

  const centerAnchorHtml = centerRooms.length
    ? `<div class="castle-center-anchors" data-wing="center">${centerRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}</div>`
    : "";

  return `
    <div id="castle-spatial-stage"
      class="castle-spatial-stage mode-corridor arch-${esc(floorDisplay.archStyle)}"
      data-castle-mode="corridor"
      data-active-floor="${esc(activeFloor)}"
      data-floor-transition="${esc(transitionDir)}">
      <!-- Layer 0: Atmospheric Gothic Backdrop & Parchment-Framed Scene Arch -->
      <div class="castle-backdrop-layer" aria-hidden="true">
        ${renderBackdropVaultSvg(floorDisplay.archStyle)}
        <div class="castle-arch-parchment" style="opacity:0.58;margin-top:-36px;width:min(400px,46%);">
          <img class="castle-backdrop-img" src="${esc(floorDisplay.backdropSrc)}" alt="" decoding="async" />
        </div>
      </div>

      <!-- Layer 1 (Top): Upper Floor Stratum -->
      ${aboveLayerHtml}

      <!-- Layer 2 + 3: Active Floor Grand Corridor & Moving Staircase Bay -->
      <div class="castle-active-corridor" data-floor-layer="active" data-floor="${esc(activeFloor)}">
        <header class="corridor-floor-banner">
          <span class="corridor-floor-pill">${esc(floorDisplay.badge)} · ${esc(floorDisplay.ukName)}</span>
          <h2 class="corridor-floor-title">${esc(floorDisplay.name)}</h2>
          <span class="corridor-floor-theme">${esc(floorDisplay.corridorTheme)}</span>
        </header>

        <div class="castle-corridor-grid">
          <div class="castle-wing-col" data-wing="left">
            ${leftRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}
          </div>

          <div id="castle-corridor-axis" class="castle-corridor-axis">
            ${renderCorridorAxisSvg(leftRooms, rightRooms)}
            <div class="corridor-stairwell-bay">
              ${renderMovingStaircaseSystem(activeStair, floorsById, false)}
            </div>
            ${centerAnchorHtml}
          </div>

          <div class="castle-wing-col" data-wing="right">
            ${rightRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}
          </div>
        </div>
      </div>

      <!-- Layer 1 (Bottom): Lower Floor Stratum -->
      ${belowLayerHtml}
    </div>
  `;
}

function renderElevationModeStage(state, ctx) {
  const { activeFloor, floorsById, categoriesById, locations, selectedLocationId, effectiveSelectedId, filterOpts } = ctx;
  const strataOrder = [...CASTLE_FLOOR_ORDER].reverse(); // towers -> deep

  const strataHtml = strataOrder
    .map((fId) => {
      const floorDisplay = getFloorDisplay(fId, floorsById);
      const isCurrentFloor = fId === activeFloor;
      const rooms = getCastleRoomsForFloor(fId, locations, filterOpts);
      const leftRooms = rooms.filter((r) => r.layout.wing === "left");
      const rightRooms = rooms.filter((r) => r.layout.wing === "right");
      const centerRooms = rooms.filter((r) => r.layout.wing === "center");
      const { primary } = getStaircasesForFloor(fId);
      const stair = isCurrentFloor
        ? resolveActiveStaircase(state, fId, floorsById)
        : primary[0]
          ? {
              ...primary[0],
              isSwinging: false,
              toFloorLabel: getFloorDisplay(primary[0].toFloor, floorsById).shortLabel,
            }
          : null;

      const roomCtx = {
        categoriesById,
        selectedLocationId,
        effectiveSelectedId,
        floorsById,
        archStyle: floorDisplay.archStyle,
        compact: true,
      };

      let stairAtriumHtml = "";
      if (isCurrentFloor && stair) {
        stairAtriumHtml = renderMovingStaircaseSystem(stair, floorsById, true);
      } else if (stair) {
        const toDisp = getFloorDisplay(stair.toFloor, floorsById);
        stairAtriumHtml = `
          <div class="elev-stair-connector"
            data-staircase-id="${esc(stair.staircaseId)}"
            data-from-floor="${esc(stair.fromFloor)}"
            data-to-floor="${esc(stair.toFloor)}"
            data-angle="${esc(stair.angleDeg)}">
            <span class="elev-stair-flight" style="transform:rotate(${esc(stair.angleDeg)}deg)" aria-hidden="true">
              <svg viewBox="0 0 64 42" class="elev-stair-mini-svg">
                <path d="M 14 6 L 50 6 L 58 38 L 6 38 Z" fill="#2f3238" stroke="#8a692b" stroke-width="1.3" />
                <line x1="13" y1="14" x2="51" y2="14" stroke="#b8b2a6" stroke-width="1.1" />
                <line x1="11" y1="22" x2="53" y2="22" stroke="#b8b2a6" stroke-width="1.1" />
                <line x1="9" y1="30" x2="55" y2="30" stroke="#b8b2a6" stroke-width="1.1" />
              </svg>
            </span>
            <span class="elev-stair-link">${esc(floorDisplay.badge)} ↔ ${esc(toDisp.badge)}</span>
          </div>`;
      }

      const centerHtml = centerRooms.length
        ? `<div class="elev-center-anchors" data-wing="center">${centerRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}</div>`
        : "";

      return `
        <section class="castle-elevation-stratum arch-${esc(floorDisplay.archStyle)} ${isCurrentFloor ? "is-active" : ""}"
          data-floor-layer="${esc(fId)}"
          data-floor="${esc(fId)}"
          style="position:relative;z-index:1;"
          aria-label="${esc(floorDisplay.name)}">
          <div class="elev-wing" data-wing="left">
            ${leftRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}
          </div>

          <div class="elev-staircase-atrium">
            <button type="button" class="elev-floor-header" data-floor="${esc(fId)}" aria-label="进入${esc(floorDisplay.name)}走廊">
              <span class="elev-floor-badge">${esc(floorDisplay.badge)}</span>
              <span class="elev-floor-titles">
                <strong>${esc(floorDisplay.shortLabel)}</strong>
                <small>${esc(floorDisplay.ukName)}</small>
              </span>
              <span class="elev-enter-hint">进入走廊 →</span>
            </button>
            ${stairAtriumHtml}
            ${centerHtml}
          </div>

          <div class="elev-wing" data-wing="right">
            ${rightRooms.map((r) => renderRoomPortalHtml(r, roomCtx)).join("")}
          </div>
        </section>
      `;
    })
    .join("");

  return `
    <div id="castle-spatial-stage"
      class="castle-spatial-stage mode-elevation"
      data-castle-mode="elevation"
      data-active-floor="${esc(activeFloor)}"
      data-floor-transition="none">
      <header class="elevation-banner">
        <div class="elevation-banner-copy">
          <h2>霍格沃茨全堡立体分层剖面 · 活动楼梯中庭</h2>
          <p>点击任意楼层踏板进入逐层走廊漫游，或直接点击左右翼房间开启考据手记</p>
        </div>
      </header>

      <div class="castle-elevation-stack" style="position:relative;">
        <div class="elev-atrium-rails" aria-hidden="true" style="position:absolute;top:0;bottom:0;left:50%;width:220px;transform:translateX(-50%);pointer-events:none;z-index:0;">
          <svg viewBox="0 0 220 1000" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
            <line x1="22" y1="0" x2="22" y2="1000" stroke="#8a692b" stroke-width="2.2" stroke-opacity="0.48" />
            <line x1="198" y1="0" x2="198" y2="1000" stroke="#8a692b" stroke-width="2.2" stroke-opacity="0.48" />
            <line x1="110" y1="0" x2="110" y2="1000" stroke="#d4af64" stroke-width="1.8" stroke-dasharray="8 6" stroke-opacity="0.45" />
            <path d="M 22 40 L 198 120 M 198 140 L 22 220 M 22 240 L 198 320 M 198 340 L 22 420 M 22 440 L 198 520 M 198 540 L 22 620 M 22 640 L 198 720 M 198 740 L 22 820 M 22 840 L 198 920" fill="none" stroke="#8a692b" stroke-width="1.2" stroke-opacity="0.28" />
          </svg>
        </div>
        ${strataHtml}
      </div>
    </div>
  `;
}

function renderFloorSpineHtml(activeFloor, floorsById) {
  const adjacent = getAdjacentFloors(activeFloor);
  const aboveDisplay = adjacent.above ? getFloorDisplay(adjacent.above, floorsById) : null;
  const belowDisplay = adjacent.below ? getFloorDisplay(adjacent.below, floorsById) : null;

  const upBtn = aboveDisplay
    ? `<button type="button" class="spine-step-btn" data-action="step-floor-up" aria-label="上楼至 ${esc(aboveDisplay.shortLabel)}">↑ 上楼</button>`
    : "";

  const downBtn = belowDisplay
    ? `<button type="button" class="spine-step-btn" data-action="step-floor-down" aria-label="下楼至 ${esc(belowDisplay.shortLabel)}">↓ 下楼</button>`
    : "";

  const floorButtons = [...CASTLE_FLOOR_ORDER]
    .reverse()
    .map((fid) => {
      const disp = getFloorDisplay(fid, floorsById);
      const isActive = fid === activeFloor;
      return `
        <button type="button"
          class="spine-floor-btn ${isActive ? "active" : ""}"
          data-floor="${esc(fid)}"
          ${isActive ? 'aria-current="true"' : ""}
          aria-label="${esc(disp.name)}（${esc(disp.ukName)}）">
          <span class="spine-badge">${esc(disp.badge)}</span>
          <span class="spine-name">${esc(disp.shortLabel)}</span>
        </button>
      `;
    })
    .join("");

  return `
    <div class="castle-spine-inner" role="navigation" aria-label="城堡楼层立体标尺">
      ${upBtn}
      <div class="castle-spine-list">
        ${floorButtons}
      </div>
      ${downBtn}
    </div>
  `;
}

function renderFloorHudHtml(state, activeFloor, floorsById) {
  const floorDisplay = getFloorDisplay(activeFloor, floorsById);
  const stair = resolveActiveStaircase(state, activeFloor, floorsById);
  const toDisplay = getFloorDisplay(stair.toFloor, floorsById);
  const angleText = formatAngle(stair.angleDeg);
  const stateLabel = stair.isSwinging ? "转向中" : "已连通";

  return `
    <div class="castle-hud-inner">
      <div class="castle-hud-left">
        <span class="castle-hud-floor-badge">${esc(floorDisplay.badge)} · ${esc(floorDisplay.ukName)}</span>
        <div class="castle-hud-copy">
          <strong class="castle-hud-title">${esc(floorDisplay.name)}</strong>
          <p class="castle-hud-note">${esc(floorDisplay.sideNote)}</p>
        </div>
      </div>

      <div class="castle-hud-right">
        <div class="castle-hud-stair-readout" aria-live="polite">
          <span>活动楼梯：<strong data-stair-field="label">${esc(stair.label)}</strong></span>
          <span>连通 <strong data-stair-field="toFloorLabel">${esc(stair.toFloorLabel)}</strong></span>
          <span>倾角 <strong data-stair-field="angle">${esc(angleText)}</strong></span>
          <span class="hud-stair-state" data-stair-field="stateText">${stateLabel}</span>
        </div>
        <div class="castle-hud-actions">
          <button type="button" class="hud-stair-btn" data-action="shift-staircase">摆动楼梯</button>
          <button type="button" class="hud-stair-btn primary" data-action="traverse-staircase" data-target-floor="${esc(stair.toFloor)}">
            登梯前往 ${esc(toDisplay.shortLabel)}
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderCastleSpatialHtml(
  state = {},
  { floors = [], categoriesById = new Map(), locations = [], routes = [] } = {}
) {
  const floorsById = new Map((floors || []).map((f) => [f.id, f]));
  const submode = normalizeSubmode(state?.castleSubmode);
  const activeFloor = normalizeFloorId(state?.activeFloor);
  const selectedLocationId = state?.selectedLocationId || null;
  const effectiveSelectedId = resolveEffectiveSelectedId(selectedLocationId);
  const filterOpts = {
    activeCategory: state?.activeCategory || null,
    onlyBookVsFilm: Boolean(state?.onlyBookVsFilm),
    searchQuery: state?.searchQuery || "",
  };

  const ctx = {
    activeFloor,
    floorsById,
    categoriesById,
    locations,
    routes,
    selectedLocationId,
    effectiveSelectedId,
    filterOpts,
  };

  const stageHtml =
    submode === "elevation"
      ? renderElevationModeStage(state, ctx)
      : renderCorridorModeStage(state, ctx);
  const spineHtml = renderFloorSpineHtml(activeFloor, floorsById);
  const hudHtml = renderFloorHudHtml(state, activeFloor, floorsById);

  return { stageHtml, spineHtml, hudHtml };
}

function updateContainerStairFields(root, { label, toFloorLabel, toFloorBadge, angleText, stateText, toFloor }) {
  if (!root || typeof root.querySelectorAll !== "function") return;

  for (const el of root.querySelectorAll('[data-stair-field="label"]')) {
    if (el.textContent !== label) el.textContent = label;
  }
  for (const el of root.querySelectorAll('[data-stair-field="toFloorLabel"]')) {
    if (el.textContent !== toFloorLabel) el.textContent = toFloorLabel;
  }
  for (const el of root.querySelectorAll('[data-stair-field="toFloorBadge"]')) {
    if (el.textContent !== toFloorBadge) el.textContent = toFloorBadge;
  }
  for (const el of root.querySelectorAll('[data-stair-field="angle"]')) {
    if (el.textContent !== angleText) el.textContent = angleText;
  }
  for (const el of root.querySelectorAll('[data-stair-field="stateText"]')) {
    if (el.textContent !== stateText) el.textContent = stateText;
  }
  for (const btn of root.querySelectorAll('[data-action="traverse-staircase"]')) {
    if (typeof btn.setAttribute === "function") {
      btn.setAttribute("data-target-floor", toFloor);
    }
    if (btn.classList?.contains("staircase-ctrl-btn") || btn.classList?.contains("hud-stair-btn")) {
      const nextText = `登梯前往 ${toFloorLabel}`;
      if (btn.textContent !== nextText) btn.textContent = nextText;
    } else if (typeof btn.setAttribute === "function") {
      btn.setAttribute("aria-label", `沿${label}登梯前往${toFloorLabel}（倾角 ${angleText}）`);
    }
  }
}

export function updateStaircaseDomState(stageEl, hudEl, staircaseState) {
  if (!staircaseState) return;

  const activeId = String(staircaseState.activeId || "");
  const fromFloor = String(staircaseState.fromFloor || "");
  const toFloor = String(staircaseState.toFloor || "");
  const angleDeg = Number.isFinite(Number(staircaseState.angleDeg))
    ? Number(staircaseState.angleDeg)
    : 0;
  const isSwinging = Boolean(staircaseState.isSwinging);
  const label = String(staircaseState.label || "活动楼梯");
  const toFloorLabel = String(staircaseState.toFloorLabel || toFloor);
  const toFloorBadge = String(FLOOR_FALLBACK_META[toFloor]?.badge || toFloor);
  const angleText = formatAngle(angleDeg);
  const stateText = isSwinging ? "转向中" : "已连通";
  const stairState = isSwinging ? "swinging" : "connected";

  if (stageEl) {
    const stairSys =
      typeof stageEl.matches === "function" && stageEl.matches(".moving-staircase-system")
        ? stageEl
        : typeof stageEl.querySelector === "function"
          ? stageEl.querySelector(".moving-staircase-system")
          : null;

    if (stairSys) {
      stairSys.setAttribute("data-staircase-id", activeId);
      stairSys.setAttribute("data-from-floor", fromFloor);
      stairSys.setAttribute("data-to-floor", toFloor);
      stairSys.setAttribute("data-angle", String(angleDeg));
      stairSys.setAttribute("data-stair-state", stairState);

      const flight =
        typeof stairSys.querySelector === "function"
          ? stairSys.querySelector(".moving-staircase-flight")
          : null;
      if (flight && flight.style) {
        if (typeof flight.style.setProperty === "function") {
          flight.style.setProperty("--stair-angle", `${angleDeg}deg`);
        }
        flight.style.transform = `rotate(${angleDeg}deg)`;
      }

      updateContainerStairFields(stairSys, {
        label,
        toFloorLabel,
        toFloorBadge,
        angleText,
        stateText,
        toFloor,
      });
    }
  }

  if (hudEl) {
    updateContainerStairFields(hudEl, {
      label,
      toFloorLabel,
      toFloorBadge,
      angleText,
      stateText,
      toFloor,
    });
  }
}
