import {
  META,
  CATEGORIES,
  FLOORS,
  LOCATIONS,
  ROUTES,
  BOOK_VS_FILM,
  TOUR_STOPS,
} from "../data/hogwarts_data.js";
import { renderGroundsSvg } from "./svg_grounds.js";
import { renderCastleElevationSvg, renderCastleFloorplanSvg } from "./svg_castle.js";
import { renderRoutesSvg } from "./svg_routes.js";
import {
  FOOTPRINTS_STRIP_SRC,
  getLocationArtwork,
  getRouteArtwork,
  getBvfArtwork,
} from "./art_catalog.js";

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

const categoriesById = new Map(CATEGORIES.map((c) => [c.id, c]));
const locationsById = new Map(LOCATIONS.map((l) => [l.id, l]));
const routesById = new Map(ROUTES.map((r) => [r.id, r]));

const state = {
  activeView: "grounds", // "grounds" | "castle" | "routes"
  castleSubmode: "elevation", // "elevation" | "floorplan"
  activeFloor: "1f", // "all" | "deep" | "dungeon" | "1f".."8f" | "towers"
  selectedType: "location", // "location" | "route"
  selectedLocationId: "entrance-hall",
  selectedRouteId: "r1",
  activeCategory: null, // null or category id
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

// DOM References
const dom = {
  subtitle: document.getElementById("app-subtitle"),
  searchInput: document.getElementById("search-input"),
  searchResults: document.getElementById("search-results"),
  btnBvf: document.getElementById("btn-bvf"),
  btnLegend: document.getElementById("btn-legend"),
  btnTour: document.getElementById("btn-tour"),
  viewTabs: Array.from(document.querySelectorAll(".view-tab")),
  filterStrip: document.getElementById("filter-strip"),
  stageSubbar: document.getElementById("stage-subbar"),
  orientationStrip: document.getElementById("orientation-strip"),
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
  tourBar: document.getElementById("tour-bar"),
  tourStepBadge: document.getElementById("tour-step-badge"),
  tourTitle: document.getElementById("tour-title"),
  tourCaption: document.getElementById("tour-caption"),
  tourPrev: document.getElementById("tour-prev"),
  tourNext: document.getElementById("tour-next"),
  tourExit: document.getElementById("tour-exit"),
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

function readMotionTokenMs(tokenName, fallbackMs) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
  if (!raw) return fallbackMs;
  if (raw.endsWith("ms")) return parseFloat(raw) || fallbackMs;
  if (raw.endsWith("s")) return (parseFloat(raw) || 0) * 1000 || fallbackMs;
  return parseFloat(raw) || fallbackMs;
}

function resetPanZoom({ animate = false } = {}) {
  if (animate) {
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

function renderFilters() {
  const chips = [
    `<button type="button" class="filter-chip ${state.activeCategory === null ? "active" : ""}" data-cat="all">全部类别</button>`,
    ...CATEGORIES.map(
      (cat) => `
      <button type="button" class="filter-chip ${state.activeCategory === cat.id ? "active" : ""}" data-cat="${esc(cat.id)}">
        <span class="chip-dot" style="background:${esc(cat.color)}"></span>
        <span>${esc(cat.label)}</span>
      </button>`
    ),
    `<button type="button" class="filter-chip ${state.onlyBookVsFilm ? "active" : ""}" data-bvf-filter="true">仅看书影差异</button>`,
  ];
  dom.filterStrip.innerHTML = chips.join("");
}

function renderSubbar() {
  if (state.activeView === "grounds") {
    dom.orientationStrip.classList.remove("hidden");
    dom.orientationStrip.innerHTML = `<strong>方位考据：</strong>${esc(META.orientationNote)}`;
    dom.stageSubbar.innerHTML = `
      <div class="subbar-group">
        <span class="subbar-label">路线叠加：</span>
        <button type="button" class="overlay-toggle ${state.overlays.r1 ? "active" : ""}" data-overlay="r1">新生水路 R1</button>
        <button type="button" class="overlay-toggle ${state.overlays.r2 ? "active" : ""}" data-overlay="r2">老生马车路 R2</button>
        <button type="button" class="overlay-toggle ${state.overlays.r8 ? "active" : ""}" data-overlay="r8">独眼女巫密道 R8</button>
        <button type="button" class="overlay-toggle ${state.overlays.r10 ? "active" : ""}" data-overlay="r10">打人柳密道 R10</button>
      </div>
      <div class="subbar-group">
        <button type="button" class="overlay-toggle ${state.overlays.supplement ? "active" : ""}" data-overlay="supplement">
          电影/网友补充地标 ${state.overlays.supplement ? "（已开启）" : "（点击显示）"}
        </button>
      </div>
    `;
    return;
  }

  dom.orientationStrip.classList.add("hidden");

  if (state.activeView === "castle") {
    const floorTabsHtml = [
      `<button type="button" class="floor-tab ${state.castleSubmode === "elevation" && state.activeFloor === "all" ? "active" : ""}" data-floor="all">全部纵览</button>`,
      ...FLOORS.map(
        (f) => `
        <button type="button" class="floor-tab ${state.activeFloor === f.id && (state.castleSubmode === "floorplan" || state.activeFloor !== "all") ? "active" : ""}" data-floor="${esc(f.id)}">
          ${esc(f.shortLabel)}
        </button>`
      ),
    ].join("");

    dom.stageSubbar.innerHTML = `
      <div class="subbar-group">
        <button type="button" class="sub-btn ${state.castleSubmode === "elevation" ? "active" : ""}" data-submode="elevation">立体纵览与塔楼索引</button>
        <button type="button" class="sub-btn ${state.castleSubmode === "floorplan" ? "active" : ""}" data-submode="floorplan">分层平面细节</button>
      </div>
      <div class="floor-tab-strip" role="tablist" aria-label="城堡楼层选择">
        ${floorTabsHtml}
      </div>
    `;
    return;
  }

  if (state.activeView === "routes") {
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

    dom.stageSubbar.innerHTML = `
      <div class="routes-panel-strip" aria-label="霍格沃茨 12 条路线切换">
        ${groupedHtml}
      </div>
    `;
  }
}

function renderEmptyFilterNotice() {
  const hasFilter = Boolean(state.activeCategory || state.onlyBookVsFilm || state.searchQuery.trim());
  if (!hasFilter || state.activeView === "routes") {
    dom.emptyFilterBanner.classList.add("hidden");
    return;
  }
  const allNodes = dom.svgPanLayer.querySelectorAll(".svg-node");
  const visibleNodes = dom.svgPanLayer.querySelectorAll(".svg-node:not(.dimmed)");
  if (allNodes.length > 0 && visibleNodes.length === 0) {
    dom.emptyFilterText.textContent = "当前筛选或搜索条件下没有匹配地点";
    dom.emptyFilterBanner.classList.remove("hidden");
  } else {
    dom.emptyFilterBanner.classList.add("hidden");
  }
}

function renderMapSvg() {
  let svgMarkup = "";
  if (state.activeView === "grounds") {
    svgMarkup = renderGroundsSvg(state, {
      categoriesById,
      locations: LOCATIONS,
      routes: ROUTES,
    });
  } else if (state.activeView === "castle") {
    if (state.castleSubmode === "elevation") {
      svgMarkup = renderCastleElevationSvg(state, {
        categoriesById,
        locations: LOCATIONS,
      });
    } else {
      svgMarkup = renderCastleFloorplanSvg(state, {
        floors: FLOORS,
        categoriesById,
        locations: LOCATIONS,
      });
    }
  } else {
    svgMarkup = renderRoutesSvg(state, { routes: ROUTES });
  }
  dom.svgPanLayer.innerHTML = svgMarkup;
  renderEmptyFilterNotice();
}

let lastInspectorKey = "";

function triggerInspectorSwap(nextKey) {
  if (lastInspectorKey && lastInspectorKey !== nextKey) {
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
    const statusLabel = {
      open: "畅通",
      password: "需口令/机关",
      blocked: "已塌陷堵死",
      restricted: "禁区危险",
    }[route.status] || route.status;

    const stepsHtml = route.steps
      .map(
        (step, idx) => `
        <li class="step-card ${step.locationId ? "clickable" : ""}" ${step.locationId ? `data-jump-location="${esc(step.locationId)}"` : ""}>
          <div class="step-card-title">${idx + 1}. ${esc(step.label)}</div>
          <div class="step-card-note">${esc(step.note)}</div>
        </li>`
      )
      .join("");

    const routeArt = getRouteArtwork(route);

    dom.inspectorContent.innerHTML = `
      <div class="insp-badge-row">
        <span class="cat-badge" style="background:#7a2320">${esc(route.code)} · ${esc(kindObj.title)}</span>
        <span class="floor-badge">状态：${esc(statusLabel)}</span>
      </div>
      <h2 class="insp-title">${esc(route.name)}</h2>
      <figure class="insp-art-plate">
        <div class="insp-art-frame">
          <img class="insp-art-img" src="${esc(routeArt.src)}" alt="${esc(routeArt.caption)}" decoding="async">
        </div>
        <figcaption class="insp-art-caption">${esc(routeArt.caption)}</figcaption>
      </figure>
      <p class="insp-summary">${esc(route.summary)}</p>
      <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">
      ${
        route.triggerOrPassword
          ? `<div class="insp-section">
               <h3>通行机关 / 口令</h3>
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
    `;
    return;
  }

  const loc = locationsById.get(state.selectedLocationId) || LOCATIONS[0];
  triggerInspectorSwap(`loc:${loc.id}`);
  const cat = categoriesById.get(loc.category) || { label: loc.category, color: "#475569" };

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
    <div class="insp-badge-row">
      <span class="cat-badge" style="background:${esc(cat.color)}">${esc(cat.label)}</span>
      <span class="floor-badge">${esc(loc.floorLabel)}</span>
    </div>
    <h2 class="insp-title">${esc(loc.name)}</h2>
    <p class="insp-subtitle">${esc(loc.enName)}</p>
    <figure class="insp-art-plate">
      <div class="insp-art-frame">
        <img class="insp-art-img" src="${esc(locArt.src)}" alt="${esc(locArt.caption)}" decoding="async">
      </div>
      <figcaption class="insp-art-caption">${esc(locArt.caption)}</figcaption>
    </figure>
    <p class="insp-summary">${esc(loc.summary)}</p>
    <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">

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
             <h3>关联路线 / 密道</h3>
             <div class="chip-list">${routeChipsHtml}</div>
           </div>`
        : ""
    }

    <div class="insp-section">
      <h3>考据来源依据</h3>
      <div class="source-tags">${sourcesHtml}</div>
    </div>
  `;
}

function renderLegend() {
  const catHtml = CATEGORIES.map(
    (c) => `
    <div class="legend-cat">
      <span class="chip-dot" style="background:${esc(c.color)}"></span>
      <span>${esc(c.label)}</span>
    </div>`
  ).join("");

  const mappingRows = META.floorMapping
    .map((m) => `<span>${esc(m.cn)} = ${esc(m.uk)}</span>`)
    .join(" · ");

  dom.legendBody.innerHTML = `
    <div class="legend-grid">${catHtml}</div>
    <img class="marauder-divider" src="${esc(FOOTPRINTS_STRIP_SRC)}" alt="" aria-hidden="true">
    <div class="legend-note-box" style="margin-bottom:8px;">
      <strong>人文社楼层对照：</strong><br>${mappingRows}
    </div>
    <div class="legend-note-box">
      <strong>文献考据来源：</strong><br>${esc(META.attribution)}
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
}

function syncViewTabs() {
  for (const tab of dom.viewTabs) {
    const active = tab.dataset.view === state.activeView;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  }
}

function fullRender({ resetZoom = false } = {}) {
  syncViewTabs();
  renderFilters();
  renderSubbar();
  renderMapSvg();
  renderInspector();
  renderTourBar();
  if (resetZoom) resetPanZoom();
}

function navigateToLocation(locId, { closeDrawers = true } = {}) {
  const loc = locationsById.get(locId);
  if (!loc) return;

  state.selectedType = "location";
  state.selectedLocationId = loc.id;

  if (loc.floorId === "grounds" || loc.floorId === "hogsmeade") {
    state.activeView = "grounds";
    if (loc.category === "movie_landmark") {
      state.overlays.supplement = true;
    }
  } else {
    state.activeView = "castle";
    state.castleSubmode = "floorplan";
    state.activeFloor = loc.floorId;
  }

  if (closeDrawers) {
    setBvfOpen(false);
    dom.searchResults.classList.add("hidden");
  }
  fullRender({ resetZoom: true });
}

function navigateToRoute(routeId) {
  const route = routesById.get(routeId);
  if (!route) return;
  state.selectedType = "route";
  state.selectedRouteId = route.id;
  state.activeView = "routes";
  dom.searchResults.classList.add("hidden");
  fullRender({ resetZoom: true });
}

function applyTourStop(idx) {
  const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, idx));
  state.tourIndex = clamped;
  const stop = TOUR_STOPS[clamped];

  state.activeView = stop.view;
  if (stop.view === "castle") {
    state.castleSubmode = "floorplan";
    state.activeFloor = stop.floorId || "1f";
  }
  if (stop.routeId) {
    state.selectedRouteId = stop.routeId;
    if (stop.view === "grounds" && stop.routeId in state.overlays) {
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
  fullRender({ resetZoom: true });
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
    lastFocusBeforeBvf = document.activeElement instanceof HTMLElement ? document.activeElement : dom.btnBvf;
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
    lastFocusBeforeLegend = document.activeElement instanceof HTMLElement ? document.activeElement : dom.btnLegend;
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
  // Top view tabs
  for (const tab of dom.viewTabs) {
    tab.addEventListener("click", () => {
      const v = tab.dataset.view;
      if (!v || v === state.activeView) return;
      state.activeView = v;
      if (v === "routes") {
        state.selectedType = "route";
      } else {
        state.selectedType = "location";
      }
      fullRender({ resetZoom: true });
    });
  }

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

  // Contextual sub-bar clicks
  dom.stageSubbar.addEventListener("click", (e) => {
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
      fullRender({ resetZoom: true });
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
      fullRender({ resetZoom: true });
      return;
    }
    const routeBtn = e.target.closest("[data-route-id]");
    if (routeBtn) {
      state.selectedType = "route";
      state.selectedRouteId = routeBtn.dataset.routeId;
      fullRender();
    }
  });

  // SVG click delegation (locations, crossRefs portals, routes)
  let dragMoved = false;

  const handleSvgActivate = (target) => {
    const portal = target.closest("[data-crossref-floor], .crossref-node");
    if (portal) {
      const targetFloor = portal.getAttribute("data-crossref-floor");
      const targetLocId = portal.getAttribute("data-location-id") || portal.getAttribute("data-loc-id");
      if (targetFloor) {
        state.activeView = "castle";
        state.castleSubmode = "floorplan";
        state.activeFloor = targetFloor;
      }
      if (targetLocId && locationsById.has(targetLocId)) {
        state.selectedType = "location";
        state.selectedLocationId = targetLocId;
      }
      fullRender({ resetZoom: true });
      return true;
    }

    const locNode = target.closest("[data-location-id], [data-loc-id]");
    if (locNode) {
      const locId = locNode.getAttribute("data-location-id") || locNode.getAttribute("data-loc-id");
      if (locId && locationsById.has(locId)) {
        state.selectedType = "location";
        state.selectedLocationId = locId;
        renderMapSvg();
        renderInspector();
      }
      return true;
    }

    const routeNode = target.closest("[data-route-id]");
    if (routeNode) {
      const rid = routeNode.getAttribute("data-route-id");
      if (rid && routesById.has(rid)) {
        state.selectedType = "route";
        state.selectedRouteId = rid;
        renderMapSvg();
        renderInspector();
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

  // Inspector, BVF drawer navigation chips & clear filters
  document.addEventListener("click", (e) => {
    const clearBtn = e.target.closest("[data-clear-filters]");
    if (clearBtn) {
      clearFilters();
      return;
    }
    const jumpLoc = e.target.closest("[data-jump-location]");
    if (jumpLoc) {
      navigateToLocation(jumpLoc.getAttribute("data-jump-location"));
      return;
    }
    const jumpRoute = e.target.closest("[data-jump-route]");
    if (jumpRoute) {
      navigateToRoute(jumpRoute.getAttribute("data-jump-route"));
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
      navigateToLocation(locBtn.getAttribute("data-search-loc"));
      return;
    }
    const routeBtn = e.target.closest("[data-search-route]");
    if (routeBtn) {
      navigateToRoute(routeBtn.getAttribute("data-search-route"));
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) {
      dom.searchResults.classList.add("hidden");
    }
  });

  // Legend & BVF drawer (with two-way backdrop drag guard, Esc & focus trap)
  dom.btnLegend.addEventListener("click", () => setLegendOpen(!state.legendOpen, { restoreFocus: state.legendOpen }));
  dom.btnCloseLegend.addEventListener("click", () => setLegendOpen(false, { restoreFocus: true }));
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
      state.panZoom.scale = Math.max(0.7, Math.min(2.6, +(state.panZoom.scale + delta).toFixed(2)));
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
  dom.subtitle.textContent = META.subtitle;
  syncPageVisibility();
  document.addEventListener("visibilitychange", syncPageVisibility);
  renderLegend();
  renderBvfDrawer();
  initEvents();
  fullRender({ resetZoom: true });
}

init();
