/**
 * SVG Renderer for View 3: 12 Canonical Routes, Shortcuts & Secret Passages
 * viewBox="0 0 1200 760"
 */

const STRATA = [
  { labelTop: "八楼·塔楼", labelSub: "7th F", y: 58, h: 114, fill: "#f7eed7" },
  { labelTop: "五至七楼", labelSub: "4th-6th F", y: 180, h: 126, fill: "#fbf5e4" },
  { labelTop: "三至四楼", labelSub: "2nd-3rd F", y: 314, h: 96, fill: "#f7eed7" },
  { labelTop: "一至二楼", labelSub: "GF-1st F", y: 418, h: 96, fill: "#f3e4c2" },
  { labelTop: "地下·黑湖", labelSub: "Dungeon/Lake", y: 522, h: 112, fill: "#e8dec7" },
  { labelTop: "深处·车站", labelSub: "Deep/Station", y: 642, h: 92, fill: "#dfd4be" },
];

const KIND_STYLE = {
  arrival: { color: "#1d4ed8", label: "入校路线" },
  internal_stair: { color: "#b45309", label: "校内梯道" },
  shortcut: { color: "#0f766e", label: "快捷近路" },
  secret_passage: { color: "#7c3aed", label: "校外密道" },
  danger: { color: "#be123c", label: "禁区/深层" },
};

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function approxPillWidth(text, fontSize = 11) {
  let units = 0;
  for (const ch of text) {
    units += /[\u4e00-\u9fff（）《》·、]/.test(ch) ? 1.02 : 0.6;
  }
  return Math.max(66, Math.ceil(units * fontSize + 18));
}

function getStepPoints(route) {
  const pts = route.routeDiagramPoints || [];
  // Routes with 2 steps whose polyline has a bend waypoint
  if (route.steps.length === 2 && pts.length >= 3) {
    return [pts[0], pts[pts.length - 1]];
  }
  return route.steps.map((_, i) => pts[Math.min(i, pts.length - 1)]);
}

const ROUTE_STEP_OFFSETS = {
  r1: [
    { dx: 52, dy: 28 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 28 },
    { dx: 0, dy: 28 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r2: [
    { dx: 56, dy: -24 },
    { dx: 52, dy: 24 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r3: [
    { dx: 0, dy: -26 },
    { dx: -24, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 24, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r4: [
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r5: [
    { dx: -16, dy: 26 },
    { dx: -16, dy: -26 },
    { dx: 24, dy: 26 },
    { dx: 24, dy: -26 },
  ],
  r6: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: 26 },
  ],
  r7: [
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
    { dx: 0, dy: -26 },
  ],
  r8: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r9: [
    { dx: -24, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r10: [
    { dx: 36, dy: -26 },
    { dx: 0, dy: 26 },
  ],
  r11: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
  ],
  r12: [
    { dx: 0, dy: -26 },
    { dx: 0, dy: 26 },
    { dx: 0, dy: -26 },
  ],
};

function getLabelOffset(routeId, idx, pt) {
  const custom = ROUTE_STEP_OFFSETS[routeId];
  if (custom && custom[idx]) return custom[idx];
  if (pt[0] <= 120) {
    return { dx: 50, dy: pt[1] > 670 ? -24 : 24 };
  }
  return { dx: 0, dy: idx % 2 === 0 ? -26 : 26 };
}

function buildRoutePathSvg(route, color, isActive) {
  const pts = route.routeDiagramPoints || [];
  if (route.id === "r3" && pts.length === 5) {
    // Branching left (Dungeons) and right (Kitchens/Hufflepuff) from Entrance Hall
    const leftPts = `${pts[0].join(",")} ${pts[1].join(",")} ${pts[2].join(",")}`;
    const rightPts = `${pts[0].join(",")} ${pts[3].join(",")} ${pts[4].join(",")}`;
    const cls = isActive ? "route-flow-anim" : "";
    const sw = isActive ? 4 : 1.6;
    const op = isActive ? 0.95 : 0.2;
    const dash = isActive ? "8 5" : "4 4";
    return `
      <polyline points="${leftPts}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${dash}" opacity="${op}" class="${cls}" />
      <polyline points="${rightPts}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${dash}" opacity="${op}" class="${cls}" />
    `;
  }
  if (route.id === "r5" && pts.length === 4) {
    const sw = isActive ? 4 : 1.6;
    const op = isActive ? 0.95 : 0.2;
    const dash = isActive ? "7 4" : "4 4";
    const cls = isActive ? "route-flow-anim" : "";
    return `
      <line x1="${pts[0][0]}" y1="${pts[0][1]}" x2="${pts[1][0]}" y2="${pts[1][1]}" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${dash}" opacity="${op}" class="${cls}" />
      <line x1="${pts[2][0]}" y1="${pts[2][1]}" x2="${pts[3][0]}" y2="${pts[3][1]}" stroke="${color}" stroke-width="${sw}" stroke-dasharray="${dash}" opacity="${op}" class="${cls}" />
    `;
  }
  const ptsStr = pts.map((p) => p.join(",")).join(" ");
  return `
    <polyline points="${ptsStr}" fill="none" stroke="${color}"
      stroke-width="${isActive ? 4.2 : 1.6}"
      stroke-dasharray="${route.status === "blocked" ? "4 6" : isActive ? "9 5" : "3 4"}"
      stroke-linecap="round" stroke-linejoin="round"
      opacity="${isActive ? 0.95 : 0.22}"
      class="${isActive && route.status !== "blocked" ? "route-flow-anim" : ""}" />
  `;
}

export function renderRoutesSvg(state, { routes }) {
  const activeRoute = routes.find((r) => r.id === state.selectedRouteId) || routes[0];
  const activeStyle = KIND_STYLE[activeRoute.kind] || KIND_STYLE.arrival;

  const strataSvg = STRATA.map(
    (s) => `
      <g>
        <rect x="86" y="${s.y}" width="902" height="${s.h}" rx="6" fill="${s.fill}" stroke="#d3be91" stroke-width="1.1" />
        <rect x="14" y="${s.y}" width="66" height="${s.h}" rx="5" fill="#5a4232" />
        <text x="47" y="${s.y + s.h / 2 - 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#fbf6e8">${esc(s.labelTop)}</text>
        <text x="47" y="${s.y + s.h / 2 + 12}" text-anchor="middle" font-size="9" fill="#e8d4ac">${esc(s.labelSub)}</text>
      </g>`
  ).join("");

  const hogsmeadeColSvg = `
    <g>
      <rect x="998" y="180" width="186" height="454" rx="8" fill="#f7e8d4" stroke="#c2410c" stroke-width="1.5" stroke-dasharray="5 3" />
      <text x="1091" y="202" text-anchor="middle" font-size="12" font-weight="700" fill="#9a3412">霍格莫德村出口</text>
    </g>
  `;

  // Background faint routes + active route path
  const bgRoutesSvg = routes
    .filter((r) => r.id !== activeRoute.id)
    .map((r) => buildRoutePathSvg(r, (KIND_STYLE[r.kind] || KIND_STYLE.arrival).color, false))
    .join("");

  const activePathSvg = buildRoutePathSvg(activeRoute, activeStyle.color, true);

  // Active route step markers & non-overlapping step labels
  const stepPts = getStepPoints(activeRoute);
  const stepsSvg = activeRoute.steps
    .map((step, idx) => {
      const pt = stepPts[idx];
      if (!pt) return "";
      const [x, y] = pt;
      const off = getLabelOffset(activeRoute.id, idx, pt);
      const shortLabel = step.label.length > 15 ? step.label.slice(0, 14) + "…" : step.label;
      const text = `${idx + 1}. ${shortLabel}`;
      const pw = approxPillWidth(text, 11);
      // Clamp lx inside [92 + pw/2, 1184 - pw/2] so never overlaps left margin or clips right edge
      const lx = Math.max(92 + pw / 2, Math.min(1184 - pw / 2, x + off.dx));
      const ly = Math.max(68, Math.min(724, y + off.dy));

      return `
        <g class="svg-node ${step.locationId ? "" : "dimmed"}"
           ${step.locationId ? `data-location-id="${esc(step.locationId)}"` : ""}
           tabindex="0" role="button" aria-label="${esc(step.label)}">
          <line x1="${x}" y1="${y}" x2="${lx}" y2="${ly > y ? ly - 11 : ly + 11}" stroke="${activeStyle.color}" stroke-width="1.3" opacity="0.65" />
          <circle class="node-shape" cx="${x}" cy="${y}" r="11" fill="${activeStyle.color}" stroke="#fbf6e8" stroke-width="2.4" />
          <rect class="node-pill" x="${lx - pw / 2}" y="${ly - 11}" width="${pw}" height="22" rx="6"
            fill="#fffcf4" stroke="${activeStyle.color}" stroke-width="1.6" />
          <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#2a1d14">${esc(text)}</text>
        </g>`;
    })
    .join("");

  const bannerText = `${activeRoute.code} · ${activeRoute.name}${activeRoute.triggerOrPassword ? `（机关/口令：${activeRoute.triggerOrPassword}）` : ""}`;

  return `
    <svg viewBox="0 0 1200 760" role="img" aria-label="霍格沃茨 12 条路线与密道图谱">
      <rect x="0" y="0" width="1200" height="760" fill="#f5edd9" />
      <rect x="6" y="6" width="1188" height="748" rx="8" fill="none" stroke="#b99c6b" stroke-width="1.5" />

      <text x="600" y="34" text-anchor="middle" font-size="14" font-weight="700" fill="#2a1d14">
        ${esc(bannerText)}
      </text>

      ${strataSvg}
      ${hogsmeadeColSvg}
      ${bgRoutesSvg}
      ${activePathSvg}
      ${stepsSvg}
    </svg>
  `;
}
