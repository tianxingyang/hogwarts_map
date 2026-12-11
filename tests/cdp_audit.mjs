#!/usr/bin/env node
/**
 * Zero-dependency Headless Chromium CDP Audit (Node 24 built-in fetch + WebSocket).
 *
 * Usage:
 *   node tests/cdp_audit.mjs <base_url> <screenshot_dir>
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function resolveChromeBin() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const cacheBase = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (fs.existsSync(cacheBase)) {
    const dirs = fs.readdirSync(cacheBase).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const d of dirs) {
      for (const sub of ['chrome-linux64', 'chrome-linux']) {
        const cand = path.join(cacheBase, d, sub, 'chrome');
        if (fs.existsSync(cand)) return cand;
      }
    }
  }
  for (const bin of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) {
    if (fs.existsSync(bin)) return bin;
  }
  return '';
}

const baseUrlArg = process.argv[2];
const screenshotDir = process.argv[3];

if (!baseUrlArg || !screenshotDir) {
  console.error('Usage: node tests/cdp_audit.mjs <base_url> <screenshot_dir>');
  process.exit(2);
}

const baseUrl = baseUrlArg.replace(/\/+$/, '');
const chromeBin = resolveChromeBin();

if (!chromeBin || !fs.existsSync(chromeBin)) {
  console.error('Chromium binary not found. Set CHROME_BIN to a valid Chromium/Chrome executable.');
  process.exit(2);
}

fs.mkdirSync(screenshotDir, { recursive: true });

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve(), { once: true });
      this.ws.addEventListener('error', (err) => reject(err), { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(typeof event.data === 'string' ? event.data : event.data.toString());
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} error: ${msg.error.message} (${msg.error.code})`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) {
          for (const fn of handlers) fn(msg.params || {});
        }
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  async send(method, params = {}, timeoutMs = 15000) {
    await this.ready;
    const id = this.nextId++;
    const payload = JSON.stringify({ id, method, params });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout after ${timeoutMs}ms on ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        method,
        resolve: (res) => {
          clearTimeout(timer);
          resolve(res);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      this.ws.send(payload);
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function launchChrome(userDataDir) {
  const xdgConfigHome = path.join(userDataDir, '.config');
  const xdgCacheHome = path.join(userDataDir, '.cache');
  fs.mkdirSync(xdgConfigHome, { recursive: true });
  fs.mkdirSync(xdgCacheHome, { recursive: true });

  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1440,900',
    'about:blank',
  ];
  const proc = spawn(chromeBin, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      XDG_CONFIG_HOME: xdgConfigHome,
      XDG_CACHE_HOME: xdgCacheHome,
    },
  });

  const wsBrowserUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chromium DevTools URL. Stderr:\n${stderrBuf}`));
    }, 15000);

    const onData = (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        proc.stderr.off('data', onData);
        resolve(match[1]);
      }
    };
    proc.stderr.on('data', onData);
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium exited early with code ${code}. Stderr:\n${stderrBuf}`));
    });
  });

  const parsed = new URL(wsBrowserUrl);
  const httpBase = `http://${parsed.host}`;
  let targets = [];
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${httpBase}/json/list`);
    targets = await res.json();
    if (targets.some((t) => t.type === 'page' && t.webSocketDebuggerUrl)) break;
    await sleep(100);
  }
  let pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  if (!pageTarget) {
    const res = await fetch(`${httpBase}/json/new?about:blank`, { method: 'PUT' });
    pageTarget = await res.json();
  }
  return { proc, pageWsUrl: pageTarget.webSocketDebuggerUrl };
}

async function evalJs(cdp, fnOrExpr) {
  const expression = typeof fnOrExpr === 'function' ? `(${fnOrExpr.toString()})()` : fnOrExpr;
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS evaluation error';
    throw new Error(`Runtime.evaluate exception: ${text}`);
  }
  return res.result?.value;
}

async function evalFn(cdp, fn, ...args) {
  const serialized = args.map((a) => JSON.stringify(a)).join(', ');
  return evalJs(cdp, `(${fn.toString()})(${serialized})`);
}

async function setViewport(cdp, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(150);
}

async function capturePng(cdp, filePath) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
}

async function auditGeometry(cdp, contextLabel, { allowClip = false } = {}) {
  const result = await evalFn(cdp, (label, skipClip) => {
    const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const stage = document.querySelector('#map-stage');
    const inspector = document.querySelector('#inspector');

    const errors = [];
    if (docOverflow) {
      errors.push(
        `[${label}] Horizontal overflow: scrollWidth=${document.documentElement.scrollWidth} > innerWidth=${window.innerWidth}`
      );
    }
    if (!stage) {
      errors.push(`[${label}] Missing #map-stage element`);
      return { errors, textCount: 0 };
    }
    if (!inspector) {
      errors.push(`[${label}] Missing #inspector element`);
      return { errors, textCount: 0 };
    }

    const stageRect = stage.getBoundingClientRect();
    const inspRect = inspector.getBoundingClientRect();
    if (stageRect.width <= 0 || stageRect.height <= 0) {
      errors.push(`[${label}] #map-stage has zero size: ${JSON.stringify(stageRect)}`);
    }
    if (inspRect.width <= 0 || inspRect.height <= 0) {
      errors.push(`[${label}] #inspector has zero size: ${JSON.stringify(inspRect)}`);
    }

    const panelIx = Math.max(0, Math.min(stageRect.right, inspRect.right) - Math.max(stageRect.left, inspRect.left));
    const panelIy = Math.max(0, Math.min(stageRect.bottom, inspRect.bottom) - Math.max(stageRect.top, inspRect.top));
    if (panelIx > 1 && panelIy > 1) {
      errors.push(
        `[${label}] #map-stage and #inspector overlap by ${panelIx.toFixed(1)}x${panelIy.toFixed(1)}px`
      );
    }

    // Find active visible SVG inside #map-stage
    const svgs = Array.from(stage.querySelectorAll('svg')).filter((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 20 && r.height > 20 && cs.display !== 'none' && cs.visibility !== 'hidden';
    });
    if (svgs.length === 0) {
      errors.push(`[${label}] No visible <svg> inside #map-stage`);
      return { errors, textCount: 0 };
    }
    const svg = svgs[svgs.length - 1];
    const svgRect = svg.getBoundingClientRect();

    const isVisibleText = (el) => {
      if (!el.textContent || !el.textContent.trim()) return false;
      if (el.closest('defs, clipPath, mask, pattern, title, desc')) return false;
      let cur = el;
      while (cur && cur !== stage) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.05) {
          return false;
        }
        cur = cur.parentElement;
      }
      return true;
    };

    const textBoxes = [];
    for (const el of svg.querySelectorAll('text')) {
      if (!isVisibleText(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0.5 || r.height <= 0.5) continue;
      const txt = el.textContent.trim().replace(/\s+/g, ' ');
      textBoxes.push({
        text: txt,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });

      if (
        !skipClip &&
        (r.left < svgRect.left - 2 ||
          r.right > svgRect.right + 2 ||
          r.top < svgRect.top - 2 ||
          r.bottom > svgRect.bottom + 2)
      ) {
        errors.push(
          `[${label}] SVG text "${txt}" clips outside SVG viewport: text=${JSON.stringify({
            l: +r.left.toFixed(1),
            r: +r.right.toFixed(1),
            t: +r.top.toFixed(1),
            b: +r.bottom.toFixed(1),
          })} vs svg=${JSON.stringify({
            l: +svgRect.left.toFixed(1),
            r: +svgRect.right.toFixed(1),
            t: +svgRect.top.toFixed(1),
            b: +svgRect.bottom.toFixed(1),
          })}`
        );
      }
    }

    for (let i = 0; i < textBoxes.length; i++) {
      for (let j = i + 1; j < textBoxes.length; j++) {
        const a = textBoxes[i];
        const b = textBoxes[j];
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        const area = ix * iy;
        if (area > 0) {
          errors.push(
            `[${label}] SVG text overlap (area=${area.toFixed(1)}, ${ix.toFixed(1)}x${iy.toFixed(1)}px): "${a.text}" <-> "${b.text}"`
          );
        }
      }
    }

    return { errors, textCount: textBoxes.length };
  }, contextLabel, allowClip);

  if (result.errors.length > 0) {
    throw new Error(`Geometry audit failures in ${contextLabel}:\n  ` + result.errors.join('\n  '));
  }
  return result.textCount;
}

async function auditImages(cdp, contextLabel) {
  const result = await evalFn(cdp, async (label) => {
    const errors = [];
    const htmlImgs = Array.from(document.querySelectorAll('img'));
    if (htmlImgs.length === 0) {
      errors.push(`[${label}] Expected HTML <img> raster assets, found 0`);
    }
    for (const img of htmlImgs) {
      const src = img.getAttribute('src') || '';
      const cs = getComputedStyle(img);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (!img.complete || img.naturalWidth <= 0) {
        errors.push(`[${label}] HTML <img> failed to load: src="${src}" complete=${img.complete} naturalWidth=${img.naturalWidth}`);
      }
    }

    const svgImgs = Array.from(document.querySelectorAll('#map-stage svg image'));
    const hrefs = Array.from(
      new Set(
        svgImgs
          .map((el) => el.href?.baseVal || el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '')
          .filter(Boolean)
      )
    );
    for (const href of hrefs) {
      const probe = await new Promise((resolve) => {
        const probeImg = new Image();
        probeImg.onload = () => resolve({ ok: probeImg.complete && probeImg.naturalWidth > 0, w: probeImg.naturalWidth });
        probeImg.onerror = () => resolve({ ok: false, w: 0 });
        probeImg.src = href;
      });
      if (!probe.ok) {
        errors.push(`[${label}] SVG <image> probe failed: href="${href}" naturalWidth=${probe.w}`);
      }
    }
    return { errors, htmlCount: htmlImgs.length, svgImageHrefs: hrefs };
  }, contextLabel);

  if (result.errors.length > 0) {
    throw new Error(`Image audit failures in ${contextLabel}:\n  ` + result.errors.join('\n  '));
  }
  return result;
}

async function auditInkGeometry(cdp, contextLabel) {
  const result = await evalFn(cdp, (label) => {
    const errors = [];
    const svg = document.querySelector('#map-stage svg');
    if (!svg) {
      return { errors: [`[${label}] Missing #map-stage svg`], silhouetteCount: 0, bezierCount: 0 };
    }

    const silhouettes = svg.querySelectorAll('path.node-shape, path.node-pill');
    if (silhouettes.length === 0) {
      errors.push(`[${label}] Expected non-block <path class="node-shape|node-pill"> silhouettes, found 0`);
    }

    const paths = Array.from(svg.querySelectorAll('path'));
    const bezierPaths = paths.filter((p) => {
      const d = p.getAttribute('d') || '';
      return /[CQcq]/.test(d);
    });
    if (bezierPaths.length === 0) {
      errors.push(`[${label}] Expected organic curved Bezier <path d="...C/Q..."> trajectories, found 0`);
    }

    const polylines = svg.querySelectorAll('polyline');
    if (polylines.length > 0) {
      errors.push(`[${label}] Found ${polylines.length} rigid <polyline> element(s); expected Bezier <path> curves`);
    }

    return {
      errors,
      silhouetteCount: silhouettes.length,
      bezierCount: bezierPaths.length,
    };
  }, contextLabel);

  if (result.errors.length > 0) {
    throw new Error(`Ink/curve audit failures in ${contextLabel}:\n  ` + result.errors.join('\n  '));
  }
  return result;
}

async function dispatchMouseDrag(cdp, x1, y1, x2, y2, steps = 4) {
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: x1,
    y: y1,
    button: 'left',
    clickCount: 1,
  });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t,
      buttons: 1,
    });
    await sleep(16);
  }
  await cdp.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: x2,
    y: y2,
    button: 'left',
    clickCount: 1,
  });
}

async function clickView(cdp, viewName) {
  const clicked = await evalFn(cdp, (v) => {
    const byAttr = document.querySelector(`[data-view="${v}"]`);
    if (byAttr) {
      byAttr.click();
      return true;
    }
    const labels = {
      grounds: ['校园与周边全景', '校园'],
      castle: ['城堡楼层与塔楼', '城堡'],
      routes: ['路线与密道图谱', '路线'],
    };
    const candidates = Array.from(document.querySelectorAll('button, [role="tab"], a'));
    for (const kw of labels[v] || []) {
      const el = candidates.find((c) => c.textContent.includes(kw));
      if (el) {
        el.click();
        return true;
      }
    }
    return false;
  }, viewName);
  if (!clicked) throw new Error(`Could not find view tab for "${viewName}"`);
  await sleep(150);
}

async function setCastleSubmode(cdp, submode) {
  const ok = await evalFn(cdp, (mode) => {
    const byAttr =
      document.querySelector(`[data-submode="${mode}"]`) ||
      document.querySelector(`[data-mode="${mode}"]`) ||
      document.querySelector(`[data-castle-mode="${mode}"]`);
    if (byAttr) {
      byAttr.click();
      return true;
    }
    const kws = mode === 'elevation' ? ['立体纵览', '纵览'] : ['分层平面', '平面'];
    const btn = Array.from(document.querySelectorAll('button, [role="tab"]')).find((el) =>
      kws.some((k) => el.textContent.includes(k))
    );
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }, submode);
  if (!ok) throw new Error(`Could not switch castle submode to "${submode}"`);
  await sleep(150);
}

async function selectFloor(cdp, floorId) {
  const ok = await evalFn(cdp, (fid) => {
    const byAttr = document.querySelector(`[data-floor="${fid}"]`);
    if (byAttr) {
      byAttr.click();
      return true;
    }
    const map = {
      deep: '地下深处',
      dungeon: '地下',
      '1f': '一楼',
      '2f': '二楼',
      '3f': '三楼',
      '4f': '四楼',
      '5f': '五楼',
      '6f': '六楼',
      '7f': '七楼',
      '8f': '八楼',
      towers: '五大塔楼',
    };
    const kw = map[fid];
    if (!kw) return false;
    const btn = Array.from(document.querySelectorAll('button, [role="tab"]')).find((el) =>
      el.textContent.includes(kw)
    );
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }, floorId);
  if (!ok) throw new Error(`Could not find castle floor tab "${floorId}"`);
  await sleep(120);
}

async function runViewportPass(cdp, width, height, captureScreenshots) {
  const vpTag = `${width}x${height}`;
  console.log(`--- Auditing viewport ${vpTag} ---`);
  await setViewport(cdp, width, height);

  // 1. Grounds view
  await clickView(cdp, 'grounds');
  const gTextCount = await auditGeometry(cdp, `${vpTag}/grounds`);
  const gImgs = await auditImages(cdp, `${vpTag}/grounds`);
  const gInk = await auditInkGeometry(cdp, `${vpTag}/grounds`);
  console.log(
    `  [${vpTag}] grounds OK (${gTextCount} SVG labels, ${gImgs.htmlCount} img + ${gImgs.svgImageHrefs.length} svg<image>, ${gInk.silhouetteCount} silhouettes, ${gInk.bezierCount} Bezier paths)`
  );
  if (captureScreenshots) {
    await capturePng(cdp, path.join(screenshotDir, 'grounds.png'));
  }

  // Toggle overlay: 电影/网友补充地标
  const overlayToggled = await evalJs(cdp, () => {
    const candidates = Array.from(document.querySelectorAll('label, button, input[type="checkbox"]'));
    const el = candidates.find(
      (c) =>
        (c.textContent && (c.textContent.includes('补充地标') || c.textContent.includes('电影/网友'))) ||
        c.getAttribute('data-overlay')?.includes('supplement') ||
        c.getAttribute('data-layer')?.includes('supplement')
    );
    if (!el) return false;
    el.click();
    return true;
  });
  if (!overlayToggled) throw new Error(`[${vpTag}] Could not find "电影/网友补充地标" overlay toggle`);
  await sleep(120);
  await auditGeometry(cdp, `${vpTag}/grounds+supplement-overlay`);
  // Toggle back off to keep default state clean
  await evalJs(cdp, () => {
    const candidates = Array.from(document.querySelectorAll('label, button, input[type="checkbox"]'));
    const el = candidates.find(
      (c) =>
        (c.textContent && (c.textContent.includes('补充地标') || c.textContent.includes('电影/网友'))) ||
        c.getAttribute('data-overlay')?.includes('supplement') ||
        c.getAttribute('data-layer')?.includes('supplement')
    );
    if (el) el.click();
  });
  await sleep(100);

  // Click a location in Grounds SVG and check inspector updates
  const clickedLoc = await evalJs(cdp, () => {
    const el = document.querySelector('#map-stage svg [data-location-id], #map-stage svg [data-id]');
    if (!el) return null;
    const id = el.getAttribute('data-location-id') || el.getAttribute('data-id');
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return id;
  });
  if (!clickedLoc) throw new Error(`[${vpTag}] No clickable location element found in grounds SVG`);
  await sleep(100);
  const inspectorText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent?.trim() || '');
  if (!inspectorText) throw new Error(`[${vpTag}] #inspector empty after clicking grounds location "${clickedLoc}"`);

  // On desktop 1440x900 pass: verify real pointer panning drag (> 4px) + subsequent SVG node click
  if (captureScreenshots) {
    const vpCenter = await evalJs(cdp, () => {
      const vp = document.querySelector('#svg-viewport');
      const r = vp.getBoundingClientRect();
      return { x: r.left + r.width * 0.35, y: r.top + r.height * 0.35 };
    });
    await dispatchMouseDrag(cdp, vpCenter.x, vpCenter.y, vpCenter.x + 36, vpCenter.y + 24);
    await sleep(100);
    const panTransform = await evalJs(cdp, () => document.querySelector('#svg-pan-layer')?.style.transform || '');
    if (!panTransform.includes('translate(36px, 24px)')) {
      throw new Error(`[${vpTag}] Pointer drag (>4px) did not pan #svg-pan-layer: transform="${panTransform}"`);
    }
    await evalJs(cdp, () => document.querySelector('#zoom-reset')?.click());
    await sleep(300);

    const targetNode = await evalJs(cdp, () => {
      const nodes = Array.from(document.querySelectorAll('#map-stage svg [data-location-id]'));
      const pick = nodes.find((n) => n.getAttribute('data-location-id') === 'hagrids-hut') || nodes[nodes.length - 1];
      if (!pick) return null;
      const r = pick.getBoundingClientRect();
      return {
        id: pick.getAttribute('data-location-id'),
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      };
    });
    if (!targetNode) throw new Error(`[${vpTag}] Missing target node for post-drag pointer click check`);
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: targetNode.x,
      y: targetNode.y,
      button: 'left',
      clickCount: 1,
    });
    await cdp.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: targetNode.x,
      y: targetNode.y,
      button: 'left',
      clickCount: 1,
    });
    await sleep(140);
    const postClickText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent?.trim() || '');
    if (!postClickText || (targetNode.id === 'hagrids-hut' && !postClickText.includes('海格'))) {
      throw new Error(`[${vpTag}] Post-drag click on "${targetNode.id}" did not update #inspector`);
    }
    console.log(`  [${vpTag}] pointer pan (>4px) & lazy-capture SVG click ("${targetNode.id}") OK`);
  }

  // 2. Castle view - elevation
  await clickView(cdp, 'castle');
  await setCastleSubmode(cdp, 'elevation');
  const elevTextCount = await auditGeometry(cdp, `${vpTag}/castle-elevation`);
  await auditImages(cdp, `${vpTag}/castle-elevation`);
  const elevInk = await auditInkGeometry(cdp, `${vpTag}/castle-elevation`);
  console.log(
    `  [${vpTag}] castle elevation OK (${elevTextCount} SVG labels, ${elevInk.silhouetteCount} silhouettes, ${elevInk.bezierCount} Bezier paths)`
  );
  if (captureScreenshots) {
    await capturePng(cdp, path.join(screenshotDir, 'castle_elevation.png'));
  }

  // 3. Castle view - all floor tabs in floorplan mode
  await setCastleSubmode(cdp, 'floorplan');
  const floors = ['deep', 'dungeon', '1f', '2f', '3f', '4f', '5f', '6f', '7f', '8f', 'towers'];
  let crossRefTested = false;
  for (const fid of floors) {
    await selectFloor(cdp, fid);
    const cnt = await auditGeometry(cdp, `${vpTag}/castle-${fid}`);
    console.log(`  [${vpTag}] castle floor ${fid} OK (${cnt} SVG labels)`);
    if (captureScreenshots && fid === '1f') {
      await auditImages(cdp, `${vpTag}/castle-1f`);
      await auditInkGeometry(cdp, `${vpTag}/castle-1f`);
      await capturePng(cdp, path.join(screenshotDir, 'castle_1f.png'));
    }
    if (!crossRefTested) {
      const portalResult = await evalJs(cdp, () => {
        const portal = document.querySelector(
          '#map-stage svg [data-crossref-floor], #map-stage svg [data-portal-floor], #map-stage svg [data-cross-ref], #map-stage svg .crossref-node'
        );
        if (!portal) return null;
        const targetFloor =
          portal.getAttribute('data-crossref-floor') ||
          portal.getAttribute('data-portal-floor') ||
          portal.getAttribute('data-target-floor') ||
          'portal';
        portal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        return targetFloor;
      });
      if (portalResult) {
        await sleep(120);
        crossRefTested = true;
        console.log(`  [${vpTag}] crossRefs portal clicked on ${fid} -> ${portalResult}`);
        await auditGeometry(cdp, `${vpTag}/after-crossref-${portalResult}`);
      }
    }
  }
  if (!crossRefTested) {
    throw new Error(`[${vpTag}] No clickable crossRefs portal found across castle floors`);
  }

  // 4. Routes view
  await clickView(cdp, 'routes');
  const routesTextCount = await auditGeometry(cdp, `${vpTag}/routes`);
  await auditImages(cdp, `${vpTag}/routes`);
  const routesInk = await auditInkGeometry(cdp, `${vpTag}/routes`);
  console.log(
    `  [${vpTag}] routes OK (${routesTextCount} SVG labels, ${routesInk.silhouetteCount} silhouettes, ${routesInk.bezierCount} Bezier paths)`
  );
  if (captureScreenshots) {
    await capturePng(cdp, path.join(screenshotDir, 'routes.png'));

    // Regression check: iterate through all 12 routes (r1..r12) at 1440x900
    const routeIds = await evalJs(cdp, () =>
      Array.from(document.querySelectorAll('[data-route-id]')).map((el) => el.getAttribute('data-route-id'))
    );
    if (!Array.isArray(routeIds) || routeIds.length < 12) {
      throw new Error(`[${vpTag}] Expected 12 [data-route-id] buttons, found ${routeIds?.length ?? 0}`);
    }
    const seenLower = new Set();
    let capturedR3 = false;
    for (const rid of routeIds) {
      const clicked = await evalFn(cdp, (targetId) => {
        const btn = Array.from(document.querySelectorAll('[data-route-id]')).find(
          (el) => el.getAttribute('data-route-id') === targetId
        );
        if (!btn) return false;
        btn.click();
        return true;
      }, rid);
      if (!clicked) throw new Error(`[${vpTag}] Failed to click route "${rid}"`);
      await sleep(100);
      const cnt = await auditGeometry(cdp, `${vpTag}/routes-${rid}`);
      console.log(`  [${vpTag}] route ${rid} OK (${cnt} SVG labels)`);
      seenLower.add(String(rid).toLowerCase());
      if (String(rid).toLowerCase() === 'r3') {
        await capturePng(cdp, path.join(screenshotDir, 'routes_r3.png'));
        capturedR3 = true;
      }
    }
    for (let i = 1; i <= 12; i++) {
      if (!seenLower.has(`r${i}`)) {
        throw new Error(`[${vpTag}] Missing canonical route r${i} in [data-route-id] buttons`);
      }
    }
    if (!capturedR3) {
      throw new Error(`[${vpTag}] Did not capture routes_r3.png`);
    }
  } else {
    // Click a route item and verify inspector updates
    const routeClicked = await evalJs(cdp, () => {
      const items = Array.from(document.querySelectorAll('[data-route-id]'));
      if (items.length < 2) return null;
      const target = items[items.length - 1];
      const rid = target.getAttribute('data-route-id');
      target.click();
      return rid;
    });
    if (!routeClicked) throw new Error(`[${vpTag}] Could not find clickable [data-route-id] items in routes view`);
    await sleep(120);
    await auditGeometry(cdp, `${vpTag}/routes-${routeClicked}`);
  }

  // 5. Search query (including empty-result & clear), Book-vs-Film drawer (two-way drag guard, Esc focus, screenshot), Guided Tour, Reduced Motion
  if (captureScreenshots) {
    // Search empty-result & clear-filter check on Grounds view
    await clickView(cdp, 'grounds');
    const emptySearchState = await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (!input) return { foundInput: false };
      input.value = '不存在的地点xyz';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return { foundInput: true };
    });
    if (!emptySearchState.foundInput) throw new Error(`[${vpTag}] Search input not found`);
    await sleep(160);
    const emptyCheck = await evalJs(cdp, () => {
      const dropdown = document.querySelector('#search-results');
      const banner = document.querySelector('#empty-filter-banner');
      return {
        dropdownVisible: Boolean(dropdown && !dropdown.classList.contains('hidden')),
        dropdownText: dropdown?.textContent?.trim() || '',
        bannerVisible: Boolean(banner && !banner.classList.contains('hidden')),
        clearBtnExists: Boolean(document.querySelector('[data-clear-filters]')),
      };
    });
    if (!emptyCheck.dropdownVisible || !emptyCheck.dropdownText.includes('未找到') || !emptyCheck.bannerVisible || !emptyCheck.clearBtnExists) {
      throw new Error(`[${vpTag}] Empty-search notice contract failed: ${JSON.stringify(emptyCheck)}`);
    }
    await evalJs(cdp, () => document.querySelector('[data-clear-filters]')?.click());
    await sleep(140);
    const clearedCheck = await evalJs(cdp, () => ({
      val: document.querySelector('#search-input')?.value || '',
      dropdownHidden: document.querySelector('#search-results')?.classList.contains('hidden') ?? false,
      bannerHidden: document.querySelector('#empty-filter-banner')?.classList.contains('hidden') ?? false,
      dimmedCount: document.querySelectorAll('#map-stage svg .svg-node.dimmed').length,
    }));
    if (clearedCheck.val !== '' || !clearedCheck.dropdownHidden || !clearedCheck.bannerHidden || clearedCheck.dimmedCount !== 0) {
      throw new Error(`[${vpTag}] "清除筛选" did not reset clean: ${JSON.stringify(clearedCheck)}`);
    }
    console.log(`  [${vpTag}] empty search ("不存在的地点xyz") & "清除筛选" OK`);

    // Search valid query
    const searchOk = await evalJs(cdp, () => {
      const input = document.querySelector('input[type="search"], input[placeholder*="搜"], #search-input');
      if (!input) return false;
      input.value = '有求必应屋';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    });
    if (!searchOk) throw new Error(`[${vpTag}] Search input not found`);
    await sleep(150);
    // Clear search
    await evalJs(cdp, () => {
      const input = document.querySelector('input[type="search"], input[placeholder*="搜"], #search-input');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await sleep(100);

    // Book vs Film drawer: open, screenshot, two-way backdrop drag guard, Esc focus restore
    const bvfOpened = await evalJs(cdp, () => {
      const btn = document.querySelector('#btn-bvf');
      if (!btn) return false;
      btn.focus();
      btn.click();
      return true;
    });
    if (!bvfOpened) throw new Error(`[${vpTag}] "#btn-bvf" button not found`);
    await sleep(420);
    await capturePng(cdp, path.join(screenshotDir, 'bvf_drawer.png'));

    const bvfCoords = await evalJs(cdp, () => {
      const d = document.querySelector('#bvf-drawer');
      if (!d || d.classList.contains('hidden')) return null;
      const r = d.getBoundingClientRect();
      return {
        insideX: r.left + r.width * 0.5,
        insideY: r.top + 48,
        backdropX: Math.max(20, r.left - 60),
        backdropY: r.top + 120,
      };
    });
    if (!bvfCoords || bvfCoords.backdropX >= bvfCoords.insideX) {
      throw new Error(`[${vpTag}] #bvf-drawer did not open cleanly: ${JSON.stringify(bvfCoords)}`);
    }

    // 1) pointerdown inside drawer -> pointerup on backdrop must NOT close
    await dispatchMouseDrag(cdp, bvfCoords.insideX, bvfCoords.insideY, bvfCoords.backdropX, bvfCoords.backdropY, 2);
    await sleep(120);
    const openAfterInsideToBackdrop = await evalJs(cdp, () => !document.querySelector('#bvf-drawer')?.classList.contains('hidden'));
    if (!openAfterInsideToBackdrop) {
      throw new Error(`[${vpTag}] #bvf-drawer closed on inside->backdrop drag (two-way drag guard failed)`);
    }

    // 2) pointerdown on backdrop -> pointerup inside drawer must NOT close
    await dispatchMouseDrag(cdp, bvfCoords.backdropX, bvfCoords.backdropY, bvfCoords.insideX, bvfCoords.insideY, 2);
    await sleep(120);
    const openAfterBackdropToInside = await evalJs(cdp, () => !document.querySelector('#bvf-drawer')?.classList.contains('hidden'));
    if (!openAfterBackdropToInside) {
      throw new Error(`[${vpTag}] #bvf-drawer closed on backdrop->inside drag (two-way drag guard failed)`);
    }

    // 3) pointerdown + pointerup both on backdrop MUST close
    await dispatchMouseDrag(cdp, bvfCoords.backdropX, bvfCoords.backdropY, bvfCoords.backdropX, bvfCoords.backdropY, 1);
    await sleep(220);
    const closedAfterBackdropClick = await evalJs(cdp, () => document.querySelector('#bvf-drawer')?.classList.contains('hidden') ?? false);
    if (!closedAfterBackdropClick) {
      throw new Error(`[${vpTag}] #bvf-drawer did not close on backdrop->backdrop click`);
    }

    // 4) Re-open from #btn-bvf, press Esc, verify closed + focus restored to #btn-bvf
    await evalJs(cdp, () => {
      const btn = document.querySelector('#btn-bvf');
      btn?.focus();
      btn?.click();
    });
    await sleep(220);
    await cdp.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });
    await cdp.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });
    await sleep(160);
    const escCheck = await evalJs(cdp, () => ({
      closed: document.querySelector('#bvf-drawer')?.classList.contains('hidden') ?? false,
      activeId: document.activeElement?.id || '',
    }));
    if (!escCheck.closed || escCheck.activeId !== 'btn-bvf') {
      throw new Error(`[${vpTag}] Esc close / focus restore failed on #bvf-drawer: ${JSON.stringify(escCheck)}`);
    }
    console.log(`  [${vpTag}] #bvf-drawer two-way backdrop guard & Esc focus restore OK`);

    // Guided tour: start & step through TOUR_STOPS
    const tourStarted = await evalJs(cdp, () => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('导览模式'));
      if (!btn) return false;
      btn.click();
      return true;
    });
    if (!tourStarted) throw new Error(`[${vpTag}] "导览模式" toggle button not found`);
    await sleep(150);

    for (let step = 0; step < 12; step++) {
      await auditGeometry(cdp, `${vpTag}/tour-step-${step + 1}`, { allowClip: true });
      const hasNext = await evalJs(cdp, () => {
        const nextBtn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent.includes('下一步') && !b.disabled
        );
        if (!nextBtn) return false;
        nextBtn.click();
        return true;
      });
      if (!hasNext) break;
      await sleep(140);
    }

    // Exit tour mode
    await evalJs(cdp, () => {
      const btn = Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent.includes('退出导览') || b.textContent.includes('导览模式')
      );
      if (btn) btn.click();
    });
    await sleep(100);

    // Reduced motion check via Emulation.setEmulatedMedia
    await clickView(cdp, 'routes');
    await evalJs(cdp, () => document.querySelector('[data-route-id="r1"]')?.click());
    await sleep(120);
    const animBefore = await evalJs(cdp, () => {
      const el = document.querySelector('#map-stage svg .route-flow-anim');
      if (!el) return null;
      return getComputedStyle(el).animationName;
    });
    if (!animBefore || animBefore === 'none') {
      throw new Error(`[${vpTag}] Expected active .route-flow-anim animation before reduced-motion, got "${animBefore}"`);
    }

    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    try {
      await sleep(120);
      const reducedCheck = await evalJs(cdp, () => {
        const els = Array.from(document.querySelectorAll('#map-stage svg .route-flow-anim'));
        const svg = document.querySelector('#map-stage svg');
        const svgCs = svg ? getComputedStyle(svg) : null;
        const svgRect = svg ? svg.getBoundingClientRect() : null;
        return {
          count: els.length,
          animNames: els.map((e) => getComputedStyle(e).animationName),
          svgVisible: Boolean(svg && svgRect.width > 100 && svgRect.height > 100 && parseFloat(svgCs.opacity) >= 0.99),
        };
      });
      if (
        reducedCheck.count === 0 ||
        reducedCheck.animNames.some((n) => n !== 'none') ||
        !reducedCheck.svgVisible
      ) {
        throw new Error(`[${vpTag}] prefers-reduced-motion check failed: ${JSON.stringify(reducedCheck)}`);
      }
      console.log(`  [${vpTag}] prefers-reduced-motion: reduce OK (animationName=none, SVG visible)`);
    } finally {
      await cdp.send('Emulation.setEmulatedMedia', { features: [] });
      await sleep(80);
    }
  }
}

async function runMobilePass(cdp) {
  const vpTag = '390x844';
  console.log(`--- Auditing mobile viewport ${vpTag} ---`);
  await setViewport(cdp, 390, 844);
  await clickView(cdp, 'grounds');
  await sleep(180);

  const check = await evalJs(cdp, () => {
    const errors = [];
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    if (scrollWidth > innerWidth + 1) {
      errors.push(`Horizontal overflow: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`);
    }

    const svgViewport = document.querySelector('#svg-viewport');
    if (!svgViewport) {
      errors.push('Missing #svg-viewport element');
      return { errors, rect: null, scrollWidth, innerWidth };
    }

    const rect = svgViewport.getBoundingClientRect();
    if (rect.width < 300 || rect.height < 250) {
      errors.push(
        `#svg-viewport collapsed on mobile: width=${rect.width.toFixed(1)} (min 300), height=${rect.height.toFixed(1)} (min 250)`
      );
    }

    const stage = document.querySelector('#map-stage');
    const inspector = document.querySelector('#inspector');
    if (stage && inspector) {
      const sr = stage.getBoundingClientRect();
      const ir = inspector.getBoundingClientRect();
      const ix = Math.max(0, Math.min(sr.right, ir.right) - Math.max(sr.left, ir.left));
      const iy = Math.max(0, Math.min(sr.bottom, ir.bottom) - Math.max(sr.top, ir.top));
      if (ix > 1 && iy > 1) {
        errors.push(`#map-stage and #inspector overlap on mobile by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
      }
    }

    return {
      errors,
      rect: { width: +rect.width.toFixed(1), height: +rect.height.toFixed(1) },
      scrollWidth,
      innerWidth,
    };
  });

  if (check.errors.length > 0) {
    throw new Error(`Mobile audit failures at ${vpTag}:\n  ` + check.errors.join('\n  '));
  }
  console.log(
    `  [${vpTag}] mobile OK (scrollWidth=${check.scrollWidth}/${check.innerWidth}, #svg-viewport=${check.rect.width}x${check.rect.height})`
  );
  await capturePng(cdp, path.join(screenshotDir, 'mobile_390x844.png'));
}

async function main() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hogwarts_cdp_'));
  let chromeProc = null;
  let cdp = null;

  const consoleErrors = [];
  const runtimeExceptions = [];
  const logErrors = [];
  const networkFailures = [];
  const httpErrors = [];
  const externalRequests = [];
  const assetPngStatuses = new Map();

  try {
    const launched = await launchChrome(userDataDir);
    chromeProc = launched.proc;
    cdp = new CdpClient(launched.pageWsUrl);

    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Log.enable');
    await cdp.send('DOM.enable');

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error') {
        consoleErrors.push(p.args?.map((a) => a.value ?? a.description ?? '').join(' ') || 'console.error');
      }
    });
    cdp.on('Runtime.exceptionThrown', (p) => {
      const desc = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'uncaught exception';
      runtimeExceptions.push(desc);
    });
    cdp.on('Log.entryAdded', (p) => {
      if (p.entry?.level === 'error') {
        logErrors.push(`${p.entry.source}: ${p.entry.text}`);
      }
    });
    cdp.on('Network.loadingFailed', (p) => {
      networkFailures.push(`${p.type || 'Unknown'} failed: ${p.errorText || 'unknown'}`);
    });
    cdp.on('Network.responseReceived', (p) => {
      const u = p.response?.url || '';
      const status = p.response?.status;
      if (status >= 400) {
        httpErrors.push(`HTTP ${status} ${u}`);
      }
      if (u.startsWith(baseUrl) && /\/assets\/[^/?#]+\.png(?:$|\?)/.test(u)) {
        const name = new URL(u).pathname.split('/').pop();
        assetPngStatuses.set(name, status);
      }
    });
    cdp.on('Network.requestWillBeSent', (p) => {
      const u = p.request?.url || '';
      if ((u.startsWith('http://') || u.startsWith('https://')) && !u.startsWith(baseUrl)) {
        externalRequests.push(u);
      }
    });

    const loadDone = new Promise((resolve) => {
      cdp.on('Page.loadEventFired', () => resolve());
    });
    await setViewport(cdp, 1440, 900);
    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    await Promise.race([loadDone, sleep(5000)]);
    await sleep(300);

    await runViewportPass(cdp, 1440, 900, true);
    await runViewportPass(cdp, 1024, 768, false);
    await runMobilePass(cdp);

    const expectedPngs = [
      'parchment-bg.png',
      'crest-seal.png',
      'compass-rose.png',
      'grounds-terrain-wash.png',
      'castle-watermark.png',
      'scroll-corner.png',
      'map-hogwarts-castle.png',
      'map-forbidden-forest.png',
      'map-black-lake-squid.png',
      'map-quidditch-pitch.png',
      'map-hagrids-hut.png',
      'map-whomping-willow.png',
      'map-greenhouses.png',
      'map-hogwarts-express.png',
      'map-main-gates.png',
      'map-hogsmeade-village.png',
      'castle-cutaway-bg.png',
      'castle-greathall-plan.png',
      'routes-underground-bg.png',
      'marauder-footprints-strip.png',
      'scene-great-hall.png',
      'scene-grand-staircase.png',
      'scene-gryffindor-tower.png',
      'scene-slytherin-dungeon.png',
      'scene-ravenclaw-astronomy.png',
      'scene-hufflepuff-kitchens.png',
      'scene-headmaster-office.png',
      'scene-library-ror.png',
      'scene-chamber-secrets.png',
      'scene-secret-passages.png',
      'scene-beauxbatons-durmstrang.png',
      'scene-owlery-divination.png',
      'scene-magic-classroom.png',
      'scene-clocktower-courtyard.png',
    ];
    for (const png of expectedPngs) {
      const st = assetPngStatuses.get(png);
      if (st !== 200) {
        throw new Error(`Expected Network.responseReceived HTTP 200 for assets/${png}, got ${st ?? 'never requested'}`);
      }
    }

    const allRuntimeFailures = [
      ...consoleErrors.map((e) => `console.error: ${e}`),
      ...runtimeExceptions.map((e) => `exception: ${e}`),
      ...logErrors.map((e) => `log.error: ${e}`),
      ...networkFailures.map((e) => `network.failed: ${e}`),
      ...httpErrors.map((e) => `http.error: ${e}`),
      ...externalRequests.map((e) => `external.request: ${e}`),
    ];

    if (allRuntimeFailures.length > 0) {
      throw new Error('Runtime / Network errors detected:\n  ' + allRuntimeFailures.join('\n  '));
    }

    console.log('CDP AUDIT PASSED: zero console/network/external errors, all views/floors/geometry checks clean.');
  } finally {
    if (cdp) cdp.close();
    if (chromeProc && chromeProc.exitCode === null) {
      chromeProc.kill('SIGTERM');
      await sleep(200);
      if (chromeProc.exitCode === null) chromeProc.kill('SIGKILL');
    }
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
