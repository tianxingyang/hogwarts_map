/**
 * SVG Renderer for View 0: Unified Hogwarts & Hogsmeade Overview Atlas
 * viewBox="0 0 1400 900"
 */

import { t } from './i18n.js';
import {
  esc,
  approxPillWidth,
  catmullRomToBezierPath,
  curvedArcPath,
  sharedInkDefs,
  scrollCartouchePath,
  chamberSilhouettePath,
} from "./svg_ink.js";

function renderOverviewCompass() {
  return `
    <g id="overview-compass" pointer-events="none">
      <circle cx="1318" cy="82" r="36" fill="#faf8f4" fill-opacity="0.72" stroke="#8a692b" stroke-width="1" stroke-dasharray="2.5 2.5" />
      <image href="assets/compass-rose.png" x="1281" y="45" width="74" height="74" style="mix-blend-mode:multiply" />
      <text x="1318" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="#6b2724">${esc(t('N 北'))}</text>
      <text x="1318" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('S 南'))}</text>
      <text x="1370" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('E 东'))}</text>
      <text x="1266" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#57534d">${esc(t('W 西'))}</text>
    </g>
  `;
}

function renderOverviewBorder() {
  return `
    <g pointer-events="none">
      <rect x="10" y="10" width="1380" height="880" rx="4" fill="none" stroke="#8a692b" stroke-width="1.8" opacity="0.78" />
      <rect x="16" y="16" width="1368" height="868" rx="3" fill="none" stroke="#b4ab9d" stroke-width="0.9" />
      <path d="M 700 8 L 705 13 L 700 18 L 695 13 Z M 700 882 L 705 887 L 700 892 L 695 887 Z M 8 450 L 13 455 L 18 450 L 13 445 Z M 1382 450 L 1387 455 L 1392 450 L 1387 445 Z"
        fill="#8a692b" opacity="0.65" />
    </g>
  `;
}

function renderOverviewTrajectories() {
  const lakeRoute = catmullRomToBezierPath(
    [
      [620, 725],
      [530, 560],
      [485, 435],
      [635, 310],
      [760, 225],
    ],
    0.42
  );
  const carriageRoute = catmullRomToBezierPath(
    [
      [1015, 575],
      [785, 650],
      [475, 580],
      [330, 440],
      [455, 290],
      [740, 215],
    ],
    0.42
  );
  const passageCastleHogsmeade = curvedArcPath([795, 235], [1030, 550], -0.22);
  const passageGroundsRoutes = curvedArcPath([345, 468], [600, 720], 0.18);
  const passageRoutesHogsmeade = curvedArcPath([645, 738], [1015, 602], -0.14);

  return `
    <g id="overview-trajectories" fill="none" pointer-events="none">
      <path d="${lakeRoute}" stroke="#1f4e5f" stroke-width="4.5" stroke-opacity="0.14" stroke-linecap="round" />
      <path d="${lakeRoute}" stroke="#1f4e5f" stroke-width="1.9" stroke-dasharray="8 5" stroke-opacity="0.68" stroke-linecap="round" class="route-flow-anim" />

      <path d="${carriageRoute}" stroke="#8a692b" stroke-width="4" stroke-opacity="0.14" stroke-linecap="round" />
      <path d="${carriageRoute}" stroke="#8a692b" stroke-width="1.7" stroke-dasharray="10 6" stroke-opacity="0.64" stroke-linecap="round" />

      <path d="${passageCastleHogsmeade}" stroke="#7a2c38" stroke-width="1.6" stroke-dasharray="5 5" stroke-opacity="0.58" stroke-linecap="round" />
      <path d="${passageGroundsRoutes}" stroke="#265336" stroke-width="1.6" stroke-dasharray="5 5" stroke-opacity="0.54" stroke-linecap="round" />
      <path d="${passageRoutesHogsmeade}" stroke="#6b2724" stroke-width="1.6" stroke-dasharray="4 5" stroke-opacity="0.56" stroke-linecap="round" />
    </g>
  `;
}

export function renderOverviewSvg(state = {}, { locations = [], routes = [] } = {}) {
  const groundsCount = locations.filter((l) => l.groundsPos && l.floorId !== "hogsmeade").length;
  const castleCount = locations.filter((l) => l.floorId !== "grounds" && l.floorId !== "hogsmeade").length;
  const hogsmeadeCount = locations.filter((l) => l.floorId === "hogsmeade").length;
  const routesCount = routes.length;

  const portals = [
    {
      id: "castle",
      cx: 780,
      cy: 215,
      color: "#1f4e5f",
      img: "assets/portal-castle-vignette.png",
      title: t('霍格沃茨城堡与塔楼'),
      subtitle: t('{0} 处空间 · 十层与五大塔楼', castleCount),
      tag: t('立体剖面与平面'),
      aria: t('进入霍格沃茨城堡与塔楼（{0} 处空间）', castleCount),
    },
    {
      id: "grounds",
      cx: 330,
      cy: 450,
      color: "#265336",
      img: "assets/portal-grounds-vignette.png",
      title: t('校园高地与黑湖禁林'),
      subtitle: t('{0} 处场地 · 渡口、球场与温室', groundsCount),
      tag: t('全境场地考据'),
      aria: t('进入校园高地与黑湖禁林（{0} 处场地）', groundsCount),
    },
    {
      id: "hogsmeade",
      cx: 1040,
      cy: 590,
      color: "#8c4a27",
      img: "assets/portal-hogsmeade-vignette.png",
      title: t('霍格莫德村与列车驿站'),
      subtitle: t('{0} 处村落 · 大街店铺与尖叫棚屋', hogsmeadeCount),
      tag: t('全巫师村落'),
      aria: t('进入霍格莫德村与列车驿站（{0} 处村落）', hogsmeadeCount),
    },
    {
      id: "routes",
      cx: 620,
      cy: 745,
      color: "#7a2c38",
      img: "assets/portal-routes-vignette.png",
      title: t('隐秘通道与地下脉络'),
      subtitle: t('{0} 条路线 · 活板门、密室与密道', routesCount),
      tag: t('十二条交通网'),
      aria: t('进入隐秘通道与地下脉络（{0} 条路线）', routesCount),
    },
  ];

  const clipDefs = portals
    .map(
      (p) => `
      <clipPath id="overview-clip-${p.id}">
        <circle cx="${p.cx}" cy="${p.cy - 22}" r="43" />
      </clipPath>`
    )
    .join("");

  const portalsSvg = portals
    .map((p) => {
      const isHovered = state.hoveredRegionId === p.id;
      const medY = p.cy - 22;
      const plaqueW = Math.max(204, approxPillWidth(p.title, 13) + 22, approxPillWidth(p.subtitle, 11) + 18);
      const plaqueH = 56;
      const plaqueY = p.cy + 55;
      const plaquePath = chamberSilhouettePath(p.cx - plaqueW / 2, plaqueY - plaqueH / 2, plaqueW, plaqueH, "chamber");
      const tagW = approxPillWidth(p.tag, 10.5) + 8;
      const tagPath = scrollCartouchePath(p.cx, medY - 48, tagW, 20, 4);
      const strokeCol = isHovered ? "#6b2724" : p.color;

      return `
        <g class="svg-node region-portal ${isHovered ? "is-hovered selected" : ""}"
           data-region="${p.id}" tabindex="0" role="button" aria-label="${esc(p.aria)}">
          ${
            isHovered
              ? `<circle class="node-halo" cx="${p.cx}" cy="${medY}" r="53" fill="none" stroke="#8a692b" stroke-width="2.6" opacity="0.65" />`
              : ""
          }
          <circle cx="${p.cx}" cy="${medY}" r="47" fill="#faf8f4" fill-opacity="0.94" stroke="${strokeCol}" stroke-width="${isHovered ? 2.6 : 1.8}" />
          <circle cx="${p.cx}" cy="${medY}" r="43" fill="#ede7dc" />
          <image href="${p.img}" x="${p.cx - 48}" y="${medY - 46}" width="96" height="92"
            preserveAspectRatio="xMidYMid slice" clip-path="url(#overview-clip-${p.id})" />
          <circle cx="${p.cx}" cy="${medY}" r="43" fill="none" stroke="#8a692b" stroke-width="1" stroke-dasharray="3 2.5" opacity="0.72" />

          <path class="node-shape" d="${tagPath}" fill="${strokeCol}" stroke="#faf8f4" stroke-width="1.2" />
          <text x="${p.cx}" y="${medY - 44.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#faf8f4">${esc(p.tag)}</text>

          <path class="node-shape node-pill" d="${plaquePath}" fill="#faf8f4" fill-opacity="0.96" stroke="${strokeCol}" stroke-width="${isHovered ? 2.4 : 1.6}" />
          <text x="${p.cx}" y="${plaqueY - 7}" text-anchor="middle" font-size="13" font-weight="700" fill="#1a1917">${esc(p.title)}</text>
          <text x="${p.cx}" y="${plaqueY + 17}" text-anchor="middle" font-size="11" font-weight="600" fill="#57534d">${esc(p.subtitle)}</text>
        </g>`;
    })
    .join("");

  const titleW = 310;
  const titleOuter = scrollCartouchePath(192, 56, titleW, 58, 8);
  const titleInner = scrollCartouchePath(192, 56, titleW - 10, 48, 6);

  return `
    <svg viewBox="0 0 1400 900" role="img" aria-label="${esc(t('霍格沃茨全境立体总览图卷'))}">
      ${sharedInkDefs("overview")}
      <defs>
        ${clipDefs}
      </defs>

      <rect x="0" y="0" width="1400" height="900" fill="url(#overview-parchment)" />
      <image href="assets/overview-world-atlas.png" x="0" y="0" width="1400" height="900"
        preserveAspectRatio="xMidYMid slice" opacity="0.92" style="mix-blend-mode:multiply" pointer-events="none" />
      <rect x="0" y="0" width="1400" height="900" fill="url(#overview-vignette)" pointer-events="none" />

      ${renderOverviewBorder()}
      ${renderOverviewCompass()}
      ${renderOverviewTrajectories()}

      <g id="overview-title-cartouche" pointer-events="none">
        <path d="${titleOuter}" fill="#faf8f4" fill-opacity="0.94" stroke="#8a692b" stroke-width="1.5" />
        <path d="${titleInner}" fill="none" stroke="#b4ab9d" stroke-width="0.9" stroke-dasharray="4 3" />
        <text x="192" y="48" text-anchor="middle" font-size="13.5" font-weight="700" fill="#1a1917">${esc(t('霍格沃茨全境立体图卷'))}</text>
        <text x="192" y="72" text-anchor="middle" font-size="10.5" fill="#57534d">${esc(t('选择任一区域展开精细地图 · {0} 处空间与 {1} 条脉络', locations.length, routesCount))}</text>
      </g>

      <g id="overview-portals">${portalsSvg}</g>
    </svg>
  `;
}
