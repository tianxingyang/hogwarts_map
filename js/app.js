import {
  META,
  CATEGORIES,
  FLOORS,
  LOCATIONS,
  ROUTES,
  BOOK_VS_FILM,
  TOUR_STOPS,
} from "../data/hogwarts_data.js";
import { renderOverviewSvg } from "./svg_overview.js";
import { renderGroundsSvg } from "./svg_grounds.js";
import { renderCastleElevationSvg, renderCastleFloorplanSvg } from "./svg_castle.js";
import { renderHogsmeadeSvg } from "./svg_hogsmeade.js";
import { renderRoutesSvg } from "./svg_routes.js";
import {
  CHRONICLE_CREST_SRC,
  FOOTPRINTS_STRIP_SRC,
  getLocationArtwork,
  getRouteArtwork,
  getBvfArtwork,
  getOverviewArtwork,
  getRegionArtwork,
} from "./art_catalog.js";

const DISPLAY_CATEGORY_COLORS = {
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

const SOURCE_LABELS = {
  article: "文章正文考据",
  rowling_map: "罗琳手绘草图 (img01)",
  grounds_map: "@snapeonly 场地图 (img02)",
  movie_layout: "电影29点布局图 (img15)",
  img16: "《混血王子》蓝图 (img16)",
  entrance_diagram: "一楼门厅平面图 (img20)",
};

const ROUTE_GROUPS = [
  { kind: "arrival", title: "入校路线" },
  { kind: "internal_stair", title: "校内梯道" },
  { kind: "shortcut", title: "快捷近路" },
  { kind: "secret_passage", title: "校外密道" },
  { kind: "danger", title: "禁区与深层" },
];

const REGION_LINKS = [
  { id: "grounds", label: "校园高地" },
  { id: "castle", label: "城堡纵览" },
  { id: "hogsmeade", label: "霍格莫德" },
  { id: "routes", label: "路线密道" },
];

const categoriesById = new Map(CATEGORIES.map((c) => [c.id, c]));
const locationsById = new Map(LOCATIONS.map((l) => [l.id, l]));
const routesById = new Map(ROUTES.map((r) => [r.id, r]));

const state = {
  activeView: "overview", // "overview" | "grounds" | "castle" | "hogsmeade" | "routes"
  castleSubmode: "elevation", // "elevation" | "floorplan"
  activeFloor: "1f", // "all" | "deep" | "dungeon" | "1f".."8f" | "towers"
  selectedType: "location", // "location" | "route"
  selectedLocationId: "entrance-hall",
  selectedRouteId: "r1",
  hoveredRegionId: null, // "grounds" | "castle" | "hogsmeade" | "routes" | null
  inspectorOpen: false,
  inspectorDetailsExpanded: false,
  mobileFiltersOpen: false,
  activeCategory: null, // null | category id
  onlyBookVsFilm: false,
  searchQuery: "",
  overlays: {
    r1: true,
    r2: true,
    r8: false,
    r10: false,
    supplement: false,
  },
  legendOpen: false,
  bvfOpen: false,
  tourActive: false,
  tourIndex: 0,
  panZoom: { scale: 1, tx: 0, ty: 0 },
};

const dom = {
  workspace: document.getElementById("workspace"),
  searchInput: document.getElementById("search-input"),
  searchResults: document.getElementById("search-results"),
  btnBvf: document.getElementById("btn-bvf"),
  btnLegend: document.getElementById("btn-legend"),
  btnTour: document.getElementById("btn-tour"),
  stageSubbar: document.getElementById("stage-subbar"),
  filterStrip: document.getElementById("filter-strip"),
  svgViewport: document.getElementById("svg-viewport"),
  svgPanLayer: document.getElementById("svg-pan-layer"),
  emptyFilterBanner: document.getElementById("empty-filter-banner"),
  emptyFilterText: document.getElementById("empty-filter-text"),
  zoomIn: document.getElementById("zoom-in"),
  zoomOut: document.getElementById("zoom-out"),
  zoomReset: document.getElementById("zoom-reset"),
  zoomReadout: document.getElementById("zoom-readout"),
  legendPanel: document.getElementById("legend-panel"),
  legendBody: document.getElementById("legend-body"),
  btnCloseLegend: document.getElementById("btn-close-legend"),
  overviewChronicleBar: document.getElementById("overview-chronicle-bar"),
  tourBar: document.getElementById("tour-bar"),
  tourStepBadge: document.getElementById("tour-step-badge"),
  tourTitle: document.getElementById("tour-title"),
  tourCaption: document.getElementById("tour-caption"),
  tourPrev: document.getElementById("tour-prev"),
  tourNext: document.getElementById("tour-next"),
  tourExit: document.getElementById("tour-exit"),
  inspector: document.getElementById("inspector"),
  inspectorContent: document.getElementById("inspector-content"),
  bvfBackdrop: document.getElementById("bvf-backdrop"),
  bvfDrawer: document.getElementById("bvf-drawer"),
  bvfBody: document.getElementById("bvf-body"),
  btnCloseBvf: document.getElementById("btn-close-bvf"),
};

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getCategoryColor(catOrId) {
  const id = typeof catOrId === "string" ? catOrId : catOrId?.id;
  return DISPLAY_CATEGORY_COLORS[id] || "#57534d";
}

function readMotionTokenMs(tokenName, fallbackMs) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
  if (!raw) return fallbackMs;
  if (raw.endsWith("ms")) return parseFloat(raw) || fallbackMs;
  if (raw.endsWith("s")) return (parseFloat(raw) || 0) * 1000 || fallbackMs;
  return parseFloat(raw) || fallbackMs;
}

function isReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isMobileViewport() {
  return window.matchMedia && window.matchMedia("(max-width: 860px)").matches;
}

function computeRegionSummaries() {
  const groundsAll = LOCATIONS.filter((l) => l.groundsPos && l.floorId !== "hogsmeade");
  const groundsCore = groundsAll.filter((l) => l.category !== "movie_landmark");
  const castleLocs = LOCATIONS.filter((l) => l.floorId !== "grounds" && l.floorId !== "hogsmeade");
  const hogsmeadeLocs = LOCATIONS.filter((l) => l.floorId === "hogsmeade");

  const buildRegionEntry = (id, countLabel, fallbackTitle, fallbackHook) => {
    const art = typeof getRegionArtwork === "function" ? getRegionArtwork(id) : null;
    return {
      id,
      title: art?.title || fallbackTitle,
      countLabel,
      hook: art?.subtitle || art?.caption || fallbackHook,
    };
  };

  return {
    grounds: buildRegionEntry(
      "grounds",
      `${groundsCore.length} 核心地标 · 含补充共 ${groundsAll.length} 处`,
      "校园高地与黑湖禁林",
      "渡口、禁林、魁地奇球场、草药温室与外围夜骐马车坡道"
    ),
    castle: buildRegionEntry(
      "castle",
      `${castleLocs.length} 处室内空间 · ${FLOORS.length} 个楼层纵览`,
      "霍格沃茨城堡与塔楼",
      "由地下深处密室至八楼校长室与五大高耸塔楼的立体结构"
    ),
    hogsmeade: buildRegionEntry(
      "hogsmeade",
      `${hogsmeadeLocs.length} 处村落店铺与山洞`,
      "霍格莫德村与列车驿站",
      "雪覆屋脊下的糖果店地窖、三把扫帚酒吧与山崖尖叫棚屋"
    ),
    routes: buildRegionEntry(
      "routes",
      `${ROUTES.length} 条入校路线与地下密道`,
      "隐秘通道与地下脉络",
      "贯穿活板门、蛇语滑道、挂毯近路与校外密道的立体轨迹"
    ),
  };
}

const REGION_SUMMARIES = computeRegionSummaries();

function resetPanZoom({ animate = false } = {}) {
  if (animate && !isReducedMotion()) {
    dom.svgPanLayer.classList.add("is-resetting");
    const clearReset = () => dom.svgPanLayer.classList.remove("is-resetting");
    dom.svgPanLayer.addEventListener("transitionend", clearReset, { once: true });
    setTimeout(clearReset, readMotionTokenMs("--t-base", 240) + 40);
  } else {
    dom.svgPanLayer.classList.remove("is-resetting");
  }
  state.panZoom = { scale: 1, tx: 0, ty: 0 };
  applyPanZoomTransform();
}

function applyPanZoomTransform() {
  const { scale, tx, ty } = state.panZoom;
  dom.svgPanLayer.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  dom.zoomReadout.textContent = `${Math.round(scale * 100)}%`;
}

let lastFocusBeforeInspector = null;
let renderedInspectorOpen = false;

function restoreFocusAfterInspectorClose() {
  if (lastFocusBeforeInspector && lastFocusBeforeInspector.isConnected) {
    if (typeof lastFocusBeforeInspector.focus === "function") {
      lastFocusBeforeInspector.focus({ preventScroll: true });
    }
    lastFocusBeforeInspector = null;
    return;
  }
  lastFocusBeforeInspector = null;

  let fallback = null;
  if (state.selectedType === "location" && state.selectedLocationId) {
    fallback = dom.svgPanLayer.querySelector(
      `[data-location-id="${CSS.escape(state.selectedLocationId)}"]`
    );
  } else if (state.selectedType === "route" && state.selectedRouteId) {
    fallback = dom.svgPanLayer.querySelector(
      `[data-route-id="${CSS.escape(state.selectedRouteId)}"]`
    );
  }

  if (!fallback) {
    fallback =
      document.getElementById("btn-return-overview") ||
      dom.overviewChronicleBar.querySelector("button") ||
      dom.btnTour;
  }
  if (fallback && typeof fallback.focus === "function") {
    fallback.focus({ preventScroll: true });
  }
}

function setInspectorOpen(open, { restoreFocus = false, scrollOnMobile = false } = {}) {
  const wasOpen = renderedInspectorOpen;
  renderedInspectorOpen = open;
  state.inspectorOpen = open;
  dom.workspace.classList.toggle("has-inspector", open);
  dom.inspector.classList.toggle("hidden", !open);
  dom.inspector.setAttribute("data-open", open ? "true" : "false");
  dom.inspector.setAttribute("aria-hidden", open ? "false" : "true");

  if (open && !wasOpen) {
    if (!lastFocusBeforeInspector || !lastFocusBeforeInspector.isConnected) {
      lastFocusBeforeInspector =
        document.activeElement instanceof Element ? document.activeElement : null;
    }
  } else if (!open && wasOpen && restoreFocus) {
    restoreFocusAfterInspectorClose();
  } else if (!open) {
    lastFocusBeforeInspector = null;
  }

  if (open && scrollOnMobile && isMobileViewport()) {
    requestAnimationFrame(() => {
      if (state.inspectorOpen) {
        dom.inspector.scrollIntoView({
          behavior: isReducedMotion() ? "auto" : "smooth",
          block: "nearest",
        });
      }
    });
  }
}

function renderFilters() {
  const showFilters =
    state.activeView === "grounds" ||
    state.activeView === "castle" ||
    state.activeView === "hogsmeade";

  dom.filterStrip.classList.toggle("hidden", !showFilters);
  dom.filterStrip.classList.toggle("is-mobile-open", showFilters && state.mobileFiltersOpen);

  if (!showFilters) {
    dom.filterStrip.innerHTML = "";
    return;
  }

  const chips = [
    `<button type="button" class="filter-chip ${state.activeCategory === null ? "active" : ""}" data-cat="all">全部类别</button>`,
    ...CATEGORIES.map(
      (cat) => `
      <button type="button" class="filter-chip ${state.activeCategory === cat.id ? "active" : ""}" data-cat="${esc(cat.id)}">
        <span class="chip-dot" style="background:${esc(getCategoryColor(cat))}"></span>
        <span>${esc(cat.label)}</span>
      </button>`
    ),
    `<button type="button" class="filter-chip ${state.onlyBookVsFilm ? "active" : ""}" data-bvf-filter="true">仅看书影差异</button>`,
  ];
  dom.filterStrip.innerHTML = chips.join("");
}

function renderSubbar({ animateEntrance = false } = {}) {
  if (state.activeView === "overview") {
    dom.stageSubbar.classList.add("hidden");
    dom.stageSubbar.classList.remove("is-subbar-entering");
    dom.stageSubbar.innerHTML = "";
    return;
  }

  dom.stageSubbar.classList.remove("hidden");

  const navAnchorHtml = `
    <div class="subbar-nav-anchor">
      <button id="btn-return-overview" type="button" class="return-overview-btn" data-action="return-overview">← 返回全境总览</button>
      <div class="region-switchers" role="navigation" aria-label="区域图卷快速切换">
        ${REGION_LINKS.map(
          (reg) => `
          <button type="button" class="region-switch-btn ${state.activeView === reg.id ? "active" : ""}" data-view="${esc(reg.id)}">
            ${esc(reg.label)}
          </button>`
        ).join("")}
      </div>
    </div>
  `;

  const mobileFilterBtnHtml =
    state.activeView !== "routes"
      ? `<button type="button" class="mobile-filter-toggle filter-toggle-btn ${state.mobileFiltersOpen ? "active" : ""}" data-action="toggle-mobile-filters" aria-expanded="${state.mobileFiltersOpen ? "true" : "false"}">筛选条件</button>`
      : "";

  let regionControlsHtml = "";

  if (state.activeView === "grounds") {
    regionControlsHtml = `
      <div class="subbar-controls">
        <div class="subbar-group">
          <span class="subbar-label">路线叠加</span>
          <button type="button" class="overlay-toggle ${state.overlays.r1 ? "active" : ""}" data-overlay="r1">新生水路 R1</button>
          <button type="button" class="overlay-toggle ${state.overlays.r2 ? "active" : ""}" data-overlay="r2">老生马车路 R2</button>
          <button type="button" class="overlay-toggle ${state.overlays.r8 ? "active" : ""}" data-overlay="r8">独眼女巫密道 R8</button>
          <button type="button" class="overlay-toggle ${state.overlays.r10 ? "active" : ""}" data-overlay="r10">打人柳密道 R10</button>
        </div>
        <div class="subbar-group">
          <button type="button" class="overlay-toggle ${state.overlays.supplement ? "active" : ""}" data-overlay="supplement">
            电影/网友补充地标${state.overlays.supplement ? "（已开启）" : ""}
          </button>
          ${mobileFilterBtnHtml}
        </div>
      </div>
    `;
  } else if (state.activeView === "castle") {
    const floorTabsHtml = [
      `<button type="button" class="floor-tab ${state.castleSubmode === "elevation" && state.activeFloor === "all" ? "active" : ""}" data-floor="all">全部纵览</button>`,
      ...FLOORS.map(
        (f) => `
        <button type="button" class="floor-tab ${state.activeFloor === f.id && (state.castleSubmode === "floorplan" || state.activeFloor !== "all") ? "active" : ""}" data-floor="${esc(f.id)}">
          ${esc(f.shortLabel)}
        </button>`
      ),
    ].join("");

    regionControlsHtml = `
      <div class="subbar-controls">
        <div class="subbar-group">
          <button type="button" class="sub-btn ${state.castleSubmode === "elevation" ? "active" : ""}" data-submode="elevation">立体纵览与塔楼索引</button>
          <button type="button" class="sub-btn ${state.castleSubmode === "floorplan" ? "active" : ""}" data-submode="floorplan">分层平面细节</button>
          ${mobileFilterBtnHtml}
        </div>
        <div class="floor-tab-strip" role="tablist" aria-label="城堡楼层选择">
          ${floorTabsHtml}
        </div>
      </div>
    `;
  } else if (state.activeView === "hogsmeade") {
    regionControlsHtml = `
      <div class="subbar-controls">
        <div class="subbar-group">
          <span class="subbar-label">村落连通</span>
          <button type="button" class="sub-btn" data-jump-route="r8">独眼女巫密道 R8</button>
          <button type="button" class="sub-btn" data-jump-route="r10">打人柳地道 R10</button>
          <button type="button" class="sub-btn" data-jump-location="hogsmeade-station">前往霍格莫德车站</button>
          ${mobileFilterBtnHtml}
        </div>
      </div>
    `;
  } else if (state.activeView === "routes") {
    const groupedHtml = ROUTE_GROUPS.map((grp) => {
      const grpRoutes = ROUTES.filter((r) => r.kind === grp.kind);
      return grpRoutes
        .map(
          (r) => `
          <button type="button" class="route-pill-btn ${state.selectedRouteId === r.id ? "active" : ""}" data-route-id="${esc(r.id)}" title="${esc(grp.title)}">
            <span class="route-code-tag">${esc(r.code)}</span>
            <span>${esc(r.name)}</span>
          </button>`
        )
        .join("");
    }).join("");

    regionControlsHtml = `
      <div class="subbar-controls">
        <div class="routes-panel-strip" aria-label="霍格沃茨 12 条路线切换">
          ${groupedHtml}
        </div>
      </div>
    `;
  }

  dom.stageSubbar.innerHTML = `${navAnchorHtml}${regionControlsHtml}`;

  if (animateEntrance && !isReducedMotion()) {
    dom.stageSubbar.classList.remove("is-subbar-entering");
    void dom.stageSubbar.offsetWidth;
    dom.stageSubbar.classList.add("is-subbar-entering");
    const clearSubbar = () => dom.stageSubbar.classList.remove("is-subbar-entering");
    dom.stageSubbar.addEventListener("animationend", clearSubbar, { once: true });
    setTimeout(clearSubbar, readMotionTokenMs("--t-base", 240) + 60);
  }
}

function renderOverviewChronicleBar() {
  const showBar = state.activeView === "overview" && !state.tourActive;
  dom.overviewChronicleBar.classList.toggle("hidden", !showBar);
  if (!showBar) return;

  const preview = state.hoveredRegionId ? REGION_SUMMARIES[state.hoveredRegionId] : null;
  const overviewArt = typeof getOverviewArtwork === "function" ? getOverviewArtwork() : null;
  const titleText = preview ? preview.title : overviewArt?.title || "霍格沃茨全境立体图卷";
  const countText = preview
    ? preview.countLabel
    : `共收录 ${LOCATIONS.length} 处考据坐标 · ${FLOORS.length} 层城堡空间 · ${ROUTES.length} 条秘道轨迹`;
  const promptText = preview
    ? preview.hook
    : "点击地图任一区域展开考据图卷，或开启九站导览深入每处细节";

  dom.overviewChronicleBar.innerHTML = `
    <div class="chronicle-lead">
      <div class="chronicle-seal" aria-hidden="true">
        <img src="${esc(CHRONICLE_CREST_SRC)}" alt="" decoding="async">
      </div>
      <div class="chronicle-copy">
        <div class="chronicle-title-row">
          <strong class="chronicle-title">${esc(titleText)}</strong>
          <span class="chronicle-count">${esc(countText)}</span>
        </div>
        <p class="chronicle-prompt">${esc(promptText)}</p>
      </div>
    </div>
    <div class="chronicle-actions">
      ${REGION_LINKS.map(
        (reg) => `
        <button type="button" class="chronicle-region-btn ${state.hoveredRegionId === reg.id ? "is-previewed" : ""}" data-enter-region="${esc(reg.id)}">
          ${esc(reg.label)}
        </button>`
      ).join("")}
      <button type="button" class="chronicle-open-btn" data-action="open-chronicle">方位考据手记</button>
    </div>
  `;
}

function renderEmptyFilterNotice() {
  const hasFilter = Boolean(
    state.activeCategory || state.onlyBookVsFilm || state.searchQuery.trim()
  );
  if (!hasFilter || state.activeView === "overview" || state.activeView === "routes") {
    dom.emptyFilterBanner.classList.add("hidden");
    return;
  }
  const allNodes = dom.svgPanLayer.querySelectorAll(".svg-node:not(.region-portal)");
  const visibleNodes = dom.svgPanLayer.querySelectorAll(
    ".svg-node:not(.region-portal):not(.dimmed)"
  );
  if (allNodes.length > 0 && visibleNodes.length === 0) {
    dom.emptyFilterText.textContent = "当前筛选或搜索条件下没有匹配地点";
    dom.emptyFilterBanner.classList.remove("hidden");
  } else {
    dom.emptyFilterBanner.classList.add("hidden");
  }
}

let renderedView = null;
let transitionToken = 0;
let activeGhostCleanup = null;

function cancelActiveTransitions() {
  transitionToken += 1;
  if (typeof activeGhostCleanup === "function") {
    activeGhostCleanup();
    activeGhostCleanup = null;
  }
  const leftoverGhosts = dom.svgViewport.querySelectorAll(".svg-ghost-exit");
  for (const ghost of leftoverGhosts) {
    ghost.remove();
  }
}

function buildSvgMarkupForState() {
  if (state.activeView === "overview") {
    return renderOverviewSvg(state, {
      categoriesById,
      locations: LOCATIONS,
      routes: ROUTES,
    });
  }
  if (state.activeView === "grounds") {
    return renderGroundsSvg(state, {
      categoriesById,
      locations: LOCATIONS,
      routes: ROUTES,
    });
  }
  if (state.activeView === "hogsmeade") {
    return renderHogsmeadeSvg(state, {
      categoriesById,
      locations: LOCATIONS,
      routes: ROUTES,
    });
  }
  if (state.activeView === "castle") {
    if (state.castleSubmode === "elevation") {
      return renderCastleElevationSvg(state, {
        categoriesById,
        locations: LOCATIONS,
      });
    }
    return renderCastleFloorplanSvg(state, {
      floors: FLOORS,
      categoriesById,
      locations: LOCATIONS,
    });
  }
  return renderRoutesSvg(state, { routes: ROUTES });
}

function renderMapSvg({ transition = "none", resetZoom = false } = {}) {
  const prevView = renderedView;
  const nextView = state.activeView;
  const isViewSwitch = Boolean(prevView && prevView !== nextView);
  const outgoingSvg = isViewSwitch ? dom.svgPanLayer.querySelector("svg") : null;
  const outgoingTransform = dom.svgPanLayer.style.transform;

  cancelActiveTransitions();
  const token = transitionToken;

  let ghostClass = "";
  let enterClass = "";

  if (isViewSwitch) {
    if (prevView === "overview") {
      ghostClass = "ghost-zoom-in-exit";
      enterClass = "is-entering-region";
    } else if (nextView === "overview") {
      ghostClass = "ghost-zoom-out-exit";
      enterClass = "is-entering-overview";
    } else {
      ghostClass = "ghost-cross-exit";
      enterClass = "is-entering-cross";
    }
  } else if (transition === "region-swap") {
    enterClass = "is-region-swapping";
  }

  if (outgoingSvg && ghostClass) {
    const ghostWrap = document.createElement("div");
    ghostWrap.className = `svg-ghost-exit ${ghostClass}`;
    ghostWrap.setAttribute("aria-hidden", "true");
    if (outgoingTransform) {
      ghostWrap.style.transform = outgoingTransform;
    }
    const clonedSvg = outgoingSvg.cloneNode(true);
    ghostWrap.appendChild(clonedSvg);
    dom.svgViewport.appendChild(ghostWrap);

    const removeGhost = () => {
      if (ghostWrap.isConnected) ghostWrap.remove();
    };
    const ghostTimer = setTimeout(() => {
      if (token === transitionToken) removeGhost();
    }, readMotionTokenMs("--t-fast", 160) + 90);

    clonedSvg.addEventListener(
      "animationend",
      () => {
        clearTimeout(ghostTimer);
        removeGhost();
      },
      { once: true }
    );

    activeGhostCleanup = () => {
      clearTimeout(ghostTimer);
      removeGhost();
    };
  }

  if (resetZoom) {
    resetPanZoom();
  }

  dom.svgPanLayer.innerHTML = buildSvgMarkupForState();
  renderedView = nextView;

  const incomingSvg = dom.svgPanLayer.querySelector("svg");
  if (incomingSvg && enterClass) {
    incomingSvg.classList.add(enterClass);
    const clearEnter = () => {
      if (token === transitionToken && incomingSvg.isConnected) {
        incomingSvg.classList.remove(enterClass);
      }
    };
    const enterTimeoutMs =
      enterClass === "is-entering-region"
        ? readMotionTokenMs("--t-stage", 420)
        : enterClass === "is-region-swapping"
          ? readMotionTokenMs("--t-base", 240)
          : readMotionTokenMs("--t-nav", 360);
    const enterTimer = setTimeout(clearEnter, enterTimeoutMs + 90);
    incomingSvg.addEventListener(
      "animationend",
      () => {
        clearTimeout(enterTimer);
        clearEnter();
      },
      { once: true }
    );
  }

  renderEmptyFilterNotice();
}

let lastInspectorKey = "";

function triggerInspectorSwap(nextKey) {
  if (lastInspectorKey && lastInspectorKey !== nextKey && !isReducedMotion()) {
    dom.inspectorContent.classList.remove("is-swapping");
    void dom.inspectorContent.offsetWidth;
    dom.inspectorContent.classList.add("is-swapping");
  }
  lastInspectorKey = nextKey;
}

function renderInspector() {
  if (state.selectedType === "route") {
    const route = routesById.get(state.selectedRouteId) || ROUTES[0];
    triggerInspectorSwap(`route:${route.id}`);
    const kindObj = ROUTE_GROUPS.find((g) => g.kind === route.kind) || { title: route.kind };
    const statusLabel =
      {
        open: "畅通",
        password: "需口令或机关",
        blocked: "已塌陷堵死",
        restricted: "禁区危险",
      }[route.status] || route.status;

    const stepsHtml = route.steps
      .map((step, idx) =>
        step.locationId
          ? `<li class="step-item">
               <button type="button" class="step-card clickable" data-jump-location="${esc(step.locationId)}">
                 <span class="step-card-title">${idx + 1}. ${esc(step.label)}</span>
                 <span class="step-card-note">${esc(step.note)}</span>
               </button>
             </li>`
          : `<li class="step-item">
               <div class="step-card">
                 <div class="step-card-title">${idx + 1}. ${esc(step.label)}</div>
                 <div class="step-card-note">${esc(step.note)}</div>
               </div>
             </li>`
      )
      .join("");

    const routeArt = getRouteArtwork(route);

    dom.inspectorContent.innerHTML = `
      <header class="vn-header">
        <div class="vn-header-top">
          <div class="vn-identity">
            <div class="vn-seal-frame" aria-hidden="true">
              <img src="${esc(CHRONICLE_CREST_SRC)}" alt="" decoding="async">
            </div>
            <div class="vn-meta-line">
              <span class="vn-cat-dot" style="background:var(--accent)"></span>
              <span>${esc(route.code)} · ${esc(kindObj.title)}</span>
              <span>· ${esc(statusLabel)}</span>
            </div>
          </div>
          <button type="button" class="vn-close-btn" data-action="close-inspector" aria-label="收起考据手记">收起手记 ×</button>
        </div>
        <h2 class="insp-title">${esc(route.name)}</h2>
      </header>

      <div class="vn-body">
        <figure class="insp-art-plate">
          <div class="insp-art-frame">
            <img class="insp-art-img" src="${esc(routeArt.src)}" alt="${esc(routeArt.caption)}" decoding="async">
          </div>
          <figcaption class="insp-art-caption">${esc(routeArt.caption)}</figcaption>
        </figure>

        <p class="vn-narrative">${esc(route.summary)}</p>
        <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">

        <details class="vn-archive" ${state.inspectorDetailsExpanded ? "open" : ""}>
          <summary class="vn-archive-toggle" data-action="toggle-details">考据档案与沿途节点</summary>
          <div class="vn-archive-body">
            ${
              route.triggerOrPassword
                ? `<div class="insp-section">
                     <h3>通行机关与口令</h3>
                     <div class="insp-meta-box">${esc(route.triggerOrPassword)}</div>
                   </div>`
                : ""
            }
            <div class="insp-section">
              <h3>沿途节点（点击跳转地点）</h3>
              <ol class="step-list">${stepsHtml}</ol>
            </div>
            ${
              route.bookVsFilm
                ? `<div class="insp-section">
                     <h3>书影对照说明</h3>
                     <div class="insp-bvf-box">${esc(route.bookVsFilm)}</div>
                   </div>`
                : ""
            }
          </div>
        </details>
      </div>
    `;
    return;
  }

  const loc = locationsById.get(state.selectedLocationId) || LOCATIONS[0];
  triggerInspectorSwap(`loc:${loc.id}`);
  const cat = categoriesById.get(loc.category) || { id: loc.category, label: loc.category };
  const displayColor = getCategoryColor(cat);

  const connectedHtml = (loc.connectedIds || [])
    .map((cid) => locationsById.get(cid))
    .filter(Boolean)
    .map(
      (target) => `
      <button type="button" class="nav-chip" data-jump-location="${esc(target.id)}">
        → ${esc(target.name)}
      </button>`
    )
    .join("");

  const routeChipsHtml = (loc.routeIds || [])
    .map((rid) => routesById.get(rid))
    .filter(Boolean)
    .map(
      (r) => `
      <button type="button" class="nav-chip route-chip" data-jump-route="${esc(r.id)}">
        ${esc(r.code)} · ${esc(r.name)}
      </button>`
    )
    .join("");

  const sourcesHtml = (loc.sources || [])
    .map((s) => `<span class="source-tag">${esc(SOURCE_LABELS[s] || s)}</span>`)
    .join("");

  const locArt = getLocationArtwork(loc);

  dom.inspectorContent.innerHTML = `
    <header class="vn-header">
      <div class="vn-header-top">
        <div class="vn-identity">
          <div class="vn-seal-frame" aria-hidden="true">
            <img src="${esc(CHRONICLE_CREST_SRC)}" alt="" decoding="async">
          </div>
          <div class="vn-meta-line">
            <span class="vn-cat-dot" style="background:${esc(displayColor)}"></span>
            <span>${esc(cat.label)}</span>
            <span>· ${esc(loc.floorLabel)}</span>
          </div>
        </div>
        <button type="button" class="vn-close-btn" data-action="close-inspector" aria-label="收起考据手记">收起手记 ×</button>
      </div>
      <h2 class="insp-title">${esc(loc.name)}</h2>
      <p class="insp-subtitle">${esc(loc.enName)}</p>
    </header>

    <div class="vn-body">
      <figure class="insp-art-plate">
        <div class="insp-art-frame">
          <img class="insp-art-img" src="${esc(locArt.src)}" alt="${esc(locArt.caption)}" decoding="async">
        </div>
        <figcaption class="insp-art-caption">${esc(locArt.caption)}</figcaption>
      </figure>

      <p class="vn-narrative">${esc(loc.summary)}</p>
      <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">

      <details class="vn-archive" ${state.inspectorDetailsExpanded ? "open" : ""}>
        <summary class="vn-archive-toggle" data-action="toggle-details">考据档案与空间连通</summary>
        <div class="vn-archive-body">
          <div class="insp-section">
            <h3>空间方位</h3>
            <div class="insp-meta-box">${esc(loc.orientation)}</div>
          </div>

          <div class="insp-section">
            <h3>文章与地图考据细节</h3>
            <ul class="insp-details-list">
              ${(loc.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}
            </ul>
          </div>

          ${
            loc.bookVsFilm
              ? `<div class="insp-section">
                   <h3>书影差异考据</h3>
                   <div class="insp-bvf-box">${esc(loc.bookVsFilm)}</div>
                 </div>`
              : ""
          }

          ${
            connectedHtml
              ? `<div class="insp-section">
                   <h3>空间连通地点</h3>
                   <div class="chip-list">${connectedHtml}</div>
                 </div>`
              : ""
          }

          ${
            routeChipsHtml
              ? `<div class="insp-section">
                   <h3>关联路线与密道</h3>
                   <div class="chip-list">${routeChipsHtml}</div>
                 </div>`
              : ""
          }

          <div class="insp-section">
            <h3>考据来源依据</h3>
            <div class="source-tags">${sourcesHtml}</div>
          </div>
        </div>
      </details>
    </div>
  `;
}

function parseOrientationParagraphs(note) {
  const cleaned = String(note || "").replace(/^【方位考据说明】/, "").trim();
  const segments = cleaned.split(/\s*\(\d+\)\s*/).filter(Boolean);
  if (segments.length <= 1) {
    return [cleaned];
  }
  const paragraphs = [];
  for (let i = 1; i < segments.length; i++) {
    let text = segments[i].trim().replace(/；$/, "。");
    if (i === segments.length - 1) {
      paragraphs.push(text);
    } else {
      paragraphs.push(text);
    }
  }
  return paragraphs;
}

function renderLegend() {
  const catHtml = CATEGORIES.map(
    (c) => `
    <div class="legend-cat">
      <span class="chip-dot" style="background:${esc(getCategoryColor(c))}"></span>
      <span>${esc(c.label)}</span>
    </div>`
  ).join("");

  const mappingRows = META.floorMapping
    .map(
      (m) => `
      <tr>
        <td>${esc(m.cn)}</td>
        <td>${esc(m.uk)}</td>
      </tr>`
    )
    .join("");

  const orientationParas = parseOrientationParagraphs(META.orientationNote);
  const orientationHtml = orientationParas
    .map((para) => {
      const colonIdx = para.indexOf("：");
      if (colonIdx > 0 && colonIdx < 28) {
        const head = para.slice(0, colonIdx + 1);
        const rest = para.slice(colonIdx + 1);
        return `<p class="chronicle-para"><strong>${esc(head)}</strong>${esc(rest)}</p>`;
      }
      return `<p class="chronicle-para">${esc(para)}</p>`;
    })
    .join("");

  dom.legendBody.innerHTML = `
    <div>
      <h3 class="legend-subhead">地标类别图例</h3>
      <div class="legend-grid">${catHtml}</div>
    </div>

    <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">

    <div>
      <h3 class="legend-subhead">英制 vs 中译楼层对照</h3>
      <table class="floor-map-table">
        <thead>
          <tr>
            <th>中译楼层</th>
            <th>英制原文</th>
          </tr>
        </thead>
        <tbody>${mappingRows}</tbody>
      </table>
    </div>

    <div>
      <h3 class="legend-subhead">方位考据手记</h3>
      <div class="chronicle-paragraphs">
        ${orientationHtml}
      </div>
    </div>

    <div class="legend-note-box">
      <strong>文献考据来源：</strong>${esc(META.attribution)}
    </div>
  `;
}

function renderBvfDrawer() {
  dom.bvfBody.innerHTML = BOOK_VS_FILM.map((card) => {
    const locChips = (card.locationIds || [])
      .map((lid) => locationsById.get(lid))
      .filter(Boolean)
      .map(
        (loc) => `
        <button type="button" class="nav-chip" data-jump-location="${esc(loc.id)}">
          查看：${esc(loc.name)}
        </button>`
      )
      .join("");
    const bvfArt = getBvfArtwork(card.id);
    return `
      <article class="bvf-card">
        <div class="bvf-card-head">
          <h3>${esc(card.topic)}</h3>
          <figure class="bvf-art-banner">
            <img class="bvf-art-img" src="${esc(bvfArt.src)}" alt="${esc(bvfArt.caption)}" decoding="async">
            <figcaption class="bvf-art-caption">${esc(bvfArt.caption)}</figcaption>
          </figure>
        </div>
        <div class="bvf-cols">
          <div class="bvf-col book">
            <strong>原著考据（文章与人文社）</strong>
            <div>${esc(card.book)}</div>
          </div>
          <div class="bvf-col film">
            <strong>电影与图源演进</strong>
            <div>${esc(card.film)}</div>
          </div>
        </div>
        ${locChips ? `<div class="chip-list">${locChips}</div>` : ""}
      </article>
    `;
  }).join("");
}

function renderTourBar() {
  if (!state.tourActive) {
    dom.tourBar.classList.add("hidden");
    dom.btnTour.classList.remove("active");
    dom.btnTour.setAttribute("aria-pressed", "false");
    renderOverviewChronicleBar();
    return;
  }
  const stop = TOUR_STOPS[state.tourIndex] || TOUR_STOPS[0];
  dom.tourBar.classList.remove("hidden");
  dom.btnTour.classList.add("active");
  dom.btnTour.setAttribute("aria-pressed", "true");
  dom.tourStepBadge.textContent = `${state.tourIndex + 1} / ${TOUR_STOPS.length}`;
  dom.tourTitle.textContent = stop.title;
  dom.tourCaption.textContent = stop.caption;
  dom.tourPrev.disabled = state.tourIndex <= 0;
  dom.tourNext.disabled = state.tourIndex >= TOUR_STOPS.length - 1;
  renderOverviewChronicleBar();
}

function fullRender({ resetZoom = false, transition = "none", animateSubbar = false, scrollInspectorOnMobile = false } = {}) {
  renderSubbar({ animateEntrance: animateSubbar });
  renderFilters();
  renderMapSvg({ transition, resetZoom });
  setInspectorOpen(state.inspectorOpen, { scrollOnMobile: scrollInspectorOnMobile });
  if (state.inspectorOpen) {
    renderInspector();
  }
  renderTourBar();
}

function shouldRestoreFocusAfterRegionRender(prevActive) {
  return (
    !prevActive ||
    prevActive === document.body ||
    dom.svgPanLayer.contains(prevActive) ||
    dom.stageSubbar.contains(prevActive) ||
    dom.overviewChronicleBar.contains(prevActive) ||
    dom.inspector.contains(prevActive)
  );
}

function enterRegion(regionId) {
  if (!regionId || !["grounds", "castle", "hogsmeade", "routes"].includes(regionId)) return;
  const comingFromOverview = state.activeView === "overview";
  if (state.activeView === regionId) return;

  const prevActive = document.activeElement;
  const moveFocus = shouldRestoreFocusAfterRegionRender(prevActive);

  state.activeView = regionId;
  state.hoveredRegionId = null;
  if (regionId === "routes") {
    state.selectedType = "route";
  } else {
    state.selectedType = "location";
  }

  fullRender({ resetZoom: true, animateSubbar: comingFromOverview });

  if (moveFocus) {
    const returnBtn = document.getElementById("btn-return-overview");
    if (returnBtn && typeof returnBtn.focus === "function") {
      returnBtn.focus({ preventScroll: true });
    }
  }
}

function returnToOverview() {
  if (state.activeView === "overview") return;
  const prevRegion = state.activeView;
  const prevActive = document.activeElement;
  const moveFocus = shouldRestoreFocusAfterRegionRender(prevActive);

  state.activeView = "overview";
  state.hoveredRegionId = null;
  state.inspectorOpen = false;
  fullRender({ resetZoom: true });

  if (moveFocus) {
    const target =
      dom.overviewChronicleBar.querySelector(`[data-enter-region="${CSS.escape(prevRegion)}"]`) ||
      dom.overviewChronicleBar.querySelector("button") ||
      dom.svgPanLayer.querySelector(`[data-region="${CSS.escape(prevRegion)}"]`);
    if (target && typeof target.focus === "function") {
      target.focus({ preventScroll: true });
    }
  }
}

function navigateToLocation(locId, { closeDrawers = true, openInspector = true } = {}) {
  const loc = locationsById.get(locId);
  if (!loc) return;

  const prevActive = document.activeElement;
  const wasInInspector = Boolean(prevActive && dom.inspector.contains(prevActive));
  const wasInSvg = Boolean(prevActive && dom.svgPanLayer.contains(prevActive));
  const comingFromOverview = state.activeView === "overview";
  const prevView = state.activeView;
  const prevFloor = state.activeFloor;
  const prevSubmode = state.castleSubmode;

  state.selectedType = "location";
  state.selectedLocationId = loc.id;
  state.hoveredRegionId = null;

  if (loc.floorId === "hogsmeade") {
    state.activeView = "hogsmeade";
  } else if (loc.floorId === "grounds") {
    state.activeView = "grounds";
    if (loc.category === "movie_landmark") {
      state.overlays.supplement = true;
    }
  } else {
    state.activeView = "castle";
    state.castleSubmode = "floorplan";
    state.activeFloor = loc.floorId;
  }

  if (openInspector) {
    state.inspectorOpen = true;
  }

  if (closeDrawers) {
    setBvfOpen(false);
    dom.searchResults.classList.add("hidden");
  }

  const sameRegionFloorSwap =
    prevView === state.activeView &&
    state.activeView === "castle" &&
    (prevFloor !== state.activeFloor || prevSubmode !== state.castleSubmode);

  fullRender({
    resetZoom: prevView !== state.activeView || sameRegionFloorSwap,
    transition: sameRegionFloorSwap ? "region-swap" : "none",
    animateSubbar: comingFromOverview,
    scrollInspectorOnMobile: openInspector,
  });

  if (wasInInspector && state.inspectorOpen) {
    const closeBtn = dom.inspector.querySelector(".vn-close-btn");
    if (closeBtn && typeof closeBtn.focus === "function") {
      closeBtn.focus({ preventScroll: true });
    }
  } else if (wasInSvg) {
    const newNode =
      dom.svgPanLayer.querySelector(`[data-location-id="${CSS.escape(loc.id)}"]`) ||
      document.getElementById("btn-return-overview");
    if (newNode && typeof newNode.focus === "function") {
      newNode.focus({ preventScroll: true });
      lastFocusBeforeInspector = newNode;
    }
  }
}

function navigateToRoute(routeId, { closeDrawers = true, openInspector = true } = {}) {
  const route = routesById.get(routeId);
  if (!route) return;

  const prevActive = document.activeElement;
  const wasInInspector = Boolean(prevActive && dom.inspector.contains(prevActive));
  const wasInSvg = Boolean(prevActive && dom.svgPanLayer.contains(prevActive));
  const comingFromOverview = state.activeView === "overview";
  const prevView = state.activeView;
  const prevRoute = state.selectedRouteId;

  state.selectedType = "route";
  state.selectedRouteId = route.id;
  state.activeView = "routes";
  state.hoveredRegionId = null;

  if (openInspector) {
    state.inspectorOpen = true;
  }

  if (closeDrawers) {
    setBvfOpen(false);
    dom.searchResults.classList.add("hidden");
  }

  const sameRegionRouteSwap = prevView === "routes" && prevRoute !== route.id;

  fullRender({
    resetZoom: prevView !== state.activeView,
    transition: sameRegionRouteSwap ? "region-swap" : "none",
    animateSubbar: comingFromOverview,
    scrollInspectorOnMobile: openInspector,
  });

  if (wasInInspector && state.inspectorOpen) {
    const closeBtn = dom.inspector.querySelector(".vn-close-btn");
    if (closeBtn && typeof closeBtn.focus === "function") {
      closeBtn.focus({ preventScroll: true });
    }
  } else if (wasInSvg) {
    const newNode =
      dom.svgPanLayer.querySelector(`[data-route-id="${CSS.escape(route.id)}"]`) ||
      document.getElementById("btn-return-overview");
    if (newNode && typeof newNode.focus === "function") {
      newNode.focus({ preventScroll: true });
      lastFocusBeforeInspector = newNode;
    }
  }
}

function applyTourStop(idx) {
  const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, idx));
  state.tourIndex = clamped;
  const stop = TOUR_STOPS[clamped];

  const comingFromOverview = state.activeView === "overview";
  const prevView = state.activeView;

  state.hoveredRegionId = null;

  // Stop 3 compatibility: route floorId === "hogsmeade" to dedicated hogsmeade view
  if (stop.floorId === "hogsmeade") {
    state.activeView = "hogsmeade";
  } else {
    state.activeView = stop.view;
  }

  if (state.activeView === "castle") {
    state.castleSubmode = "floorplan";
    state.activeFloor = stop.floorId || "1f";
  }
  if (stop.routeId) {
    state.selectedRouteId = stop.routeId;
    if (state.activeView === "grounds" && stop.routeId in state.overlays) {
      state.overlays[stop.routeId] = true;
    }
  }
  if (stop.locationId) {
    state.selectedType = "location";
    state.selectedLocationId = stop.locationId;
    const loc = locationsById.get(stop.locationId);
    if (loc && loc.category === "movie_landmark") {
      state.overlays.supplement = true;
    }
  } else if (stop.routeId) {
    state.selectedType = "route";
  }

  state.inspectorOpen = true;

  const sameViewSwap = prevView === state.activeView && (state.activeView === "castle" || state.activeView === "routes");
  fullRender({
    resetZoom: true,
    transition: sameViewSwap ? "region-swap" : "none",
    animateSubbar: comingFromOverview,
    scrollInspectorOnMobile: false,
  });
}

let lastFocusBeforeBvf = null;
let lastFocusBeforeLegend = null;

function setBvfOpen(open) {
  const wasOpen = state.bvfOpen;
  state.bvfOpen = open;
  dom.bvfDrawer.classList.toggle("hidden", !open);
  dom.bvfBackdrop.classList.toggle("hidden", !open);
  dom.btnBvf.classList.toggle("active", open);
  dom.bvfDrawer.setAttribute("aria-hidden", open ? "false" : "true");

  if (open && !wasOpen) {
    lastFocusBeforeBvf =
      document.activeElement instanceof HTMLElement ? document.activeElement : dom.btnBvf;
    requestAnimationFrame(() => {
      if (state.bvfOpen) dom.btnCloseBvf.focus({ preventScroll: true });
    });
  } else if (!open && wasOpen) {
    const returnTarget =
      lastFocusBeforeBvf && lastFocusBeforeBvf.isConnected ? lastFocusBeforeBvf : dom.btnBvf;
    lastFocusBeforeBvf = null;
    returnTarget.focus({ preventScroll: true });
  }
}

function setLegendOpen(open, { restoreFocus = false } = {}) {
  const wasOpen = state.legendOpen;
  state.legendOpen = open;
  dom.legendPanel.classList.toggle("hidden", !open);
  dom.btnLegend.classList.toggle("active", open);
  dom.btnLegend.setAttribute("aria-expanded", open ? "true" : "false");

  if (open && !wasOpen) {
    lastFocusBeforeLegend =
      document.activeElement instanceof HTMLElement ? document.activeElement : dom.btnLegend;
    requestAnimationFrame(() => {
      if (state.legendOpen) dom.btnCloseLegend.focus({ preventScroll: true });
    });
  } else if (!open && wasOpen && restoreFocus) {
    const returnTarget =
      lastFocusBeforeLegend && lastFocusBeforeLegend.isConnected ? lastFocusBeforeLegend : dom.btnLegend;
    lastFocusBeforeLegend = null;
    returnTarget.focus({ preventScroll: true });
  } else if (!open) {
    lastFocusBeforeLegend = null;
  }
}

function clearFilters() {
  state.activeCategory = null;
  state.onlyBookVsFilm = false;
  state.searchQuery = "";
  dom.searchInput.value = "";
  dom.searchResults.classList.add("hidden");
  dom.searchResults.innerHTML = "";
  fullRender();
}

function updateSearchDropdown() {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) {
    dom.searchResults.classList.add("hidden");
    dom.searchResults.innerHTML = "";
    return;
  }

  const matchedLocs = LOCATIONS.filter((l) =>
    `${l.name} ${l.enName} ${l.floorLabel} ${l.summary}`.toLowerCase().includes(q)
  ).slice(0, 8);

  const matchedRoutes = ROUTES.filter((r) =>
    `${r.code} ${r.name} ${r.summary}`.toLowerCase().includes(q)
  ).slice(0, 4);

  if (matchedLocs.length === 0 && matchedRoutes.length === 0) {
    dom.searchResults.innerHTML = `
      <div class="search-empty" role="status">
        <span class="search-item-meta">未找到匹配地点或路线；检查关键词或清除筛选</span>
        <button type="button" class="search-clear-btn" data-clear-filters>清除筛选</button>
      </div>`;
    dom.searchResults.classList.remove("hidden");
    return;
  }

  const items = [
    ...matchedLocs.map(
      (l) => `
      <button type="button" class="search-item" data-search-loc="${esc(l.id)}">
        <span class="search-item-title">${esc(l.name)}</span>
        <span class="search-item-meta">${esc(l.floorLabel)} · ${esc(l.enName)}</span>
      </button>`
    ),
    ...matchedRoutes.map(
      (r) => `
      <button type="button" class="search-item" data-search-route="${esc(r.id)}">
        <span class="search-item-title">${esc(r.code)} · ${esc(r.name)}</span>
        <span class="search-item-meta">路线与密道</span>
      </button>`
    ),
  ];

  dom.searchResults.innerHTML = items.join("");
  dom.searchResults.classList.remove("hidden");
}

function initEvents() {
  // Filter chips
  dom.filterStrip.addEventListener("click", (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      const cat = catBtn.dataset.cat;
      state.activeCategory = cat === "all" ? null : state.activeCategory === cat ? null : cat;
      fullRender();
      return;
    }
    const bvfBtn = e.target.closest("[data-bvf-filter]");
    if (bvfBtn) {
      state.onlyBookVsFilm = !state.onlyBookVsFilm;
      fullRender();
    }
  });

  // Contextual sub-bar clicks (return-overview, region switchers, overlays, floors, routes)
  dom.stageSubbar.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const btn = e.target.closest("button:not(:disabled)");
    if (!btn) return;
    e.preventDefault();
    btn.click();
  });

  dom.stageSubbar.addEventListener("click", (e) => {
    const returnBtn = e.target.closest('[data-action="return-overview"]');
    if (returnBtn) {
      returnToOverview();
      return;
    }

    const regionBtn = e.target.closest("[data-view]");
    if (regionBtn) {
      enterRegion(regionBtn.dataset.view);
      return;
    }

    const toggleMobileFilters = e.target.closest('[data-action="toggle-mobile-filters"]');
    if (toggleMobileFilters) {
      state.mobileFiltersOpen = !state.mobileFiltersOpen;
      renderSubbar();
      renderFilters();
      return;
    }

    const overlayBtn = e.target.closest("[data-overlay]");
    if (overlayBtn) {
      const key = overlayBtn.dataset.overlay;
      state.overlays[key] = !state.overlays[key];
      fullRender();
      return;
    }

    const subBtn = e.target.closest("[data-submode]");
    if (subBtn) {
      const mode = subBtn.dataset.submode;
      state.castleSubmode = mode;
      if (mode === "floorplan" && (!state.activeFloor || state.activeFloor === "all")) {
        state.activeFloor = "1f";
      }
      fullRender({ resetZoom: true, transition: "region-swap" });
      return;
    }

    const floorBtn = e.target.closest("[data-floor]");
    if (floorBtn) {
      const fid = floorBtn.dataset.floor;
      state.activeFloor = fid;
      if (fid === "all") {
        state.castleSubmode = "elevation";
      } else if (state.castleSubmode === "elevation") {
        state.castleSubmode = "floorplan";
      }
      fullRender({ resetZoom: true, transition: "region-swap" });
      return;
    }

    const routeBtn = e.target.closest("[data-route-id]");
    if (routeBtn) {
      state.selectedType = "route";
      state.selectedRouteId = routeBtn.dataset.routeId;
      state.inspectorOpen = true;
      fullRender({ transition: "region-swap", scrollInspectorOnMobile: true });
    }
  });

  // Persist <details> open/close state in inspector
  dom.inspectorContent.addEventListener(
    "toggle",
    (e) => {
      const details = e.target.closest("details.vn-archive");
      if (details) {
        state.inspectorDetailsExpanded = details.open;
      }
    },
    true
  );

  // Unified SVG activation (regions, portals, crossRefs, routes, locations)
  let dragMoved = false;

  const handleSvgActivate = (target) => {
    const regionEl = target.closest("[data-region], [data-enter-region]");
    if (regionEl) {
      const regionId = regionEl.getAttribute("data-region") || regionEl.getAttribute("data-enter-region");
      if (regionId) {
        enterRegion(regionId);
        return true;
      }
    }

    const crossrefPortal = target.closest("[data-crossref-floor], .crossref-node");
    if (crossrefPortal) {
      const wasFocusedInSvg = dom.svgPanLayer.contains(document.activeElement);
      const targetFloor = crossrefPortal.getAttribute("data-crossref-floor");
      const targetLocId =
        crossrefPortal.getAttribute("data-location-id") ||
        crossrefPortal.getAttribute("data-loc-id");
      if (targetFloor) {
        state.activeView = "castle";
        state.castleSubmode = "floorplan";
        state.activeFloor = targetFloor;
      }
      if (targetLocId && locationsById.has(targetLocId)) {
        state.selectedType = "location";
        state.selectedLocationId = targetLocId;
      }
      state.inspectorOpen = true;
      fullRender({ resetZoom: true, transition: "region-swap", scrollInspectorOnMobile: true });
      if (wasFocusedInSvg) {
        const nextNode =
          dom.svgPanLayer.querySelector(
            `[data-location-id="${CSS.escape(state.selectedLocationId)}"]`
          ) || document.getElementById("btn-return-overview");
        if (nextNode && typeof nextNode.focus === "function") {
          nextNode.focus({ preventScroll: true });
          lastFocusBeforeInspector = nextNode;
        }
      }
      return true;
    }

    const jumpRouteEl = target.closest("[data-jump-route]");
    if (jumpRouteEl) {
      const rid = jumpRouteEl.getAttribute("data-jump-route");
      if (rid) {
        navigateToRoute(rid, { openInspector: true });
        return true;
      }
    }

    const jumpLocEl = target.closest("[data-jump-location]");
    if (jumpLocEl) {
      const lid = jumpLocEl.getAttribute("data-jump-location");
      if (lid) {
        navigateToLocation(lid, { openInspector: true });
        return true;
      }
    }

    const locNode = target.closest("[data-location-id], [data-loc-id]");
    if (locNode) {
      const locId =
        locNode.getAttribute("data-location-id") || locNode.getAttribute("data-loc-id");
      if (locId && locationsById.has(locId)) {
        const wasFocusedInSvg = dom.svgPanLayer.contains(document.activeElement);
        const focusAnchorBeforeRender = document.activeElement instanceof Element ? document.activeElement : null;
        if (!state.inspectorOpen && focusAnchorBeforeRender) {
          lastFocusBeforeInspector = focusAnchorBeforeRender;
        }
        state.selectedType = "location";
        state.selectedLocationId = locId;
        state.inspectorOpen = true;
        renderMapSvg();
        setInspectorOpen(true, { scrollOnMobile: true });
        renderInspector();
        if (wasFocusedInSvg) {
          const newNode = dom.svgPanLayer.querySelector(
            `[data-location-id="${CSS.escape(locId)}"]`
          );
          if (newNode && typeof newNode.focus === "function") {
            newNode.focus({ preventScroll: true });
            lastFocusBeforeInspector = newNode;
          }
        }
      }
      return true;
    }

    const routeNode = target.closest("[data-route-id]");
    if (routeNode) {
      const rid = routeNode.getAttribute("data-route-id");
      if (rid && routesById.has(rid)) {
        const wasFocusedInSvg = dom.svgPanLayer.contains(document.activeElement);
        const focusAnchorBeforeRender = document.activeElement instanceof Element ? document.activeElement : null;
        if (!state.inspectorOpen && focusAnchorBeforeRender) {
          lastFocusBeforeInspector = focusAnchorBeforeRender;
        }
        state.selectedType = "route";
        state.selectedRouteId = rid;
        state.inspectorOpen = true;
        if (state.activeView === "routes") {
          renderSubbar();
        }
        renderMapSvg();
        setInspectorOpen(true, { scrollOnMobile: true });
        renderInspector();
        if (wasFocusedInSvg) {
          const newNode = dom.svgPanLayer.querySelector(
            `[data-route-id="${CSS.escape(rid)}"]`
          );
          if (newNode && typeof newNode.focus === "function") {
            newNode.focus({ preventScroll: true });
            lastFocusBeforeInspector = newNode;
          }
        }
      }
      return true;
    }

    return false;
  };

  dom.svgPanLayer.addEventListener("click", (e) => {
    if (dragMoved) return;
    handleSvgActivate(e.target);
  });

  dom.svgPanLayer.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (handleSvgActivate(e.target)) {
      e.preventDefault();
    }
  });

  // Overview portal hover/focus syncs #overview-chronicle-bar without re-rendering SVG
  const setHoveredRegion = (regionId) => {
    const normalized = regionId || null;
    if (state.hoveredRegionId === normalized) return;
    state.hoveredRegionId = normalized;
    renderOverviewChronicleBar();
  };

  dom.svgPanLayer.addEventListener("pointerover", (e) => {
    if (state.activeView !== "overview") return;
    const portal = e.target.closest("[data-region]");
    if (portal) {
      setHoveredRegion(portal.getAttribute("data-region"));
    }
  });

  dom.svgPanLayer.addEventListener("pointerout", (e) => {
    if (state.activeView !== "overview") return;
    const portal = e.target.closest("[data-region]");
    if (!portal) return;
    const nextPortal = e.relatedTarget instanceof Element ? e.relatedTarget.closest("[data-region]") : null;
    if (!nextPortal) {
      setHoveredRegion(null);
    }
  });

  dom.svgPanLayer.addEventListener("focusin", (e) => {
    if (state.activeView !== "overview") return;
    const portal = e.target.closest("[data-region]");
    if (portal) {
      setHoveredRegion(portal.getAttribute("data-region"));
    }
  });

  dom.svgPanLayer.addEventListener("focusout", (e) => {
    if (state.activeView !== "overview") return;
    const nextPortal = e.relatedTarget instanceof Element ? e.relatedTarget.closest("[data-region]") : null;
    if (!nextPortal) {
      setHoveredRegion(null);
    }
  });

  dom.overviewChronicleBar.addEventListener("pointerover", (e) => {
    const btn = e.target.closest("[data-enter-region]");
    if (btn) setHoveredRegion(btn.getAttribute("data-enter-region"));
  });

  dom.overviewChronicleBar.addEventListener("pointerout", (e) => {
    const btn = e.target.closest("[data-enter-region]");
    if (!btn) return;
    const nextBtn =
      e.relatedTarget instanceof Element ? e.relatedTarget.closest("[data-enter-region]") : null;
    if (!nextBtn) setHoveredRegion(null);
  });

  // Global document click delegation (ignoring #svg-pan-layer for jump/enter actions)
  document.addEventListener("click", (e) => {
    const clearBtn = e.target.closest("[data-clear-filters]");
    if (clearBtn) {
      clearFilters();
      return;
    }

    const closeInspectorBtn = e.target.closest('[data-action="close-inspector"]');
    if (closeInspectorBtn) {
      setInspectorOpen(false, { restoreFocus: true });
      return;
    }

    const openChronicleBtn = e.target.closest('[data-action="open-chronicle"]');
    if (openChronicleBtn) {
      setLegendOpen(!state.legendOpen, { restoreFocus: state.legendOpen });
      return;
    }

    if (e.target.closest("#svg-pan-layer")) return;

    const enterRegionEl = e.target.closest("[data-enter-region]");
    if (enterRegionEl) {
      enterRegion(enterRegionEl.getAttribute("data-enter-region"));
      return;
    }

    const jumpLoc = e.target.closest("[data-jump-location]");
    if (jumpLoc) {
      navigateToLocation(jumpLoc.getAttribute("data-jump-location"), { openInspector: true });
      return;
    }

    const jumpRoute = e.target.closest("[data-jump-route]");
    if (jumpRoute) {
      navigateToRoute(jumpRoute.getAttribute("data-jump-route"), { openInspector: true });
    }
  });

  // Search input (with IME composition guard) & dropdown
  let isComposing = false;

  dom.searchInput.addEventListener("compositionstart", () => {
    isComposing = true;
  });

  dom.searchInput.addEventListener("input", () => {
    if (isComposing) return;
    state.searchQuery = dom.searchInput.value;
    updateSearchDropdown();
    renderMapSvg();
  });

  dom.searchInput.addEventListener("compositionend", () => {
    isComposing = false;
    state.searchQuery = dom.searchInput.value;
    updateSearchDropdown();
    renderMapSvg();
  });

  dom.searchResults.addEventListener("click", (e) => {
    const locBtn = e.target.closest("[data-search-loc]");
    if (locBtn) {
      navigateToLocation(locBtn.getAttribute("data-search-loc"), { openInspector: true });
      return;
    }
    const routeBtn = e.target.closest("[data-search-route]");
    if (routeBtn) {
      navigateToRoute(routeBtn.getAttribute("data-search-route"), { openInspector: true });
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) {
      dom.searchResults.classList.add("hidden");
    }
  });

  // Legend & BVF drawer (with two-way backdrop drag guard, Esc & focus trap)
  dom.btnLegend.addEventListener("click", () =>
    setLegendOpen(!state.legendOpen, { restoreFocus: state.legendOpen })
  );
  dom.btnCloseLegend.addEventListener("click", () =>
    setLegendOpen(false, { restoreFocus: true })
  );
  dom.btnBvf.addEventListener("click", () => setBvfOpen(!state.bvfOpen));
  dom.btnCloseBvf.addEventListener("click", () => setBvfOpen(false));

  let bvfBackdropPointerDown = false;
  document.addEventListener("pointerdown", (e) => {
    bvfBackdropPointerDown = state.bvfOpen && e.target === dom.bvfBackdrop;
  });
  document.addEventListener("pointerup", (e) => {
    if (state.bvfOpen && bvfBackdropPointerDown && e.target === dom.bvfBackdrop) {
      setBvfOpen(false);
    }
    bvfBackdropPointerDown = false;
  });
  document.addEventListener("pointercancel", () => {
    bvfBackdropPointerDown = false;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.bvfOpen) {
        e.preventDefault();
        setBvfOpen(false);
        return;
      }
      if (!dom.searchResults.classList.contains("hidden")) {
        e.preventDefault();
        dom.searchResults.classList.add("hidden");
        dom.searchInput.focus({ preventScroll: true });
        return;
      }
      if (state.legendOpen) {
        e.preventDefault();
        setLegendOpen(false, { restoreFocus: true });
        return;
      }
      if (state.inspectorOpen) {
        e.preventDefault();
        setInspectorOpen(false, { restoreFocus: true });
      }
      return;
    }

    if (e.key === "Tab" && state.bvfOpen) {
      const focusables = Array.from(
        dom.bvfDrawer.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!dom.bvfDrawer.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Guided tour
  dom.btnTour.addEventListener("click", () => {
    state.tourActive = !state.tourActive;
    if (state.tourActive) {
      applyTourStop(0);
    } else {
      renderTourBar();
    }
  });
  dom.tourPrev.addEventListener("click", () => applyTourStop(state.tourIndex - 1));
  dom.tourNext.addEventListener("click", () => applyTourStop(state.tourIndex + 1));
  dom.tourExit.addEventListener("click", () => {
    state.tourActive = false;
    renderTourBar();
  });

  // Pan & Zoom
  dom.zoomIn.addEventListener("click", () => {
    state.panZoom.scale = Math.min(2.6, +(state.panZoom.scale + 0.2).toFixed(2));
    applyPanZoomTransform();
  });
  dom.zoomOut.addEventListener("click", () => {
    state.panZoom.scale = Math.max(0.7, +(state.panZoom.scale - 0.2).toFixed(2));
    applyPanZoomTransform();
  });
  dom.zoomReset.addEventListener("click", () => resetPanZoom({ animate: true }));

  dom.svgViewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      state.panZoom.scale = Math.max(
        0.7,
        Math.min(2.6, +(state.panZoom.scale + delta).toFixed(2))
      );
      applyPanZoomTransform();
    },
    { passive: false }
  );

  // Pointer Events panning with lazy setPointerCapture (> 4px drag threshold)
  let activePointerId = null;
  let isDragging = false;
  let hasPointerCapture = false;
  let startX = 0;
  let startY = 0;
  let startTx = 0;
  let startTy = 0;

  dom.svgViewport.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.target.closest(".zoom-bar, .legend-panel, .empty-filter-banner")) return;
    activePointerId = e.pointerId;
    isDragging = true;
    hasPointerCapture = false;
    dragMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    startTx = state.panZoom.tx;
    startTy = state.panZoom.ty;
  });

  dom.svgViewport.addEventListener("pointermove", (e) => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragMoved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      dragMoved = true;
      dom.svgViewport.classList.add("dragging");
      if (!hasPointerCapture) {
        try {
          dom.svgViewport.setPointerCapture(e.pointerId);
          hasPointerCapture = true;
        } catch {
          // Ignore if pointer already released
        }
      }
    }
    if (dragMoved) {
      state.panZoom.tx = startTx + dx;
      state.panZoom.ty = startTy + dy;
      applyPanZoomTransform();
    }
  });

  const endPointerDrag = (e) => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
    dom.svgViewport.classList.remove("dragging");
    if (hasPointerCapture) {
      try {
        if (dom.svgViewport.hasPointerCapture(e.pointerId)) {
          dom.svgViewport.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      hasPointerCapture = false;
    }
    setTimeout(() => {
      dragMoved = false;
    }, 0);
  };

  dom.svgViewport.addEventListener("pointerup", endPointerDrag);
  dom.svgViewport.addEventListener("pointercancel", endPointerDrag);
}

function syncPageVisibility() {
  document.documentElement.classList.toggle("is-page-hidden", document.hidden);
}

function init() {
  syncPageVisibility();
  document.addEventListener("visibilitychange", syncPageVisibility);
  renderLegend();
  renderBvfDrawer();
  initEvents();
  fullRender({ resetZoom: true });
}

init();
