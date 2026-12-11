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
  await sleep(160);
}

async function capturePng(cdp, filePath) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
}

async function sendKey(cdp, key, code, virtualKeyCode) {
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: virtualKeyCode,
    nativeVirtualKeyCode: virtualKeyCode,
  });
  await cdp.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: virtualKeyCode,
    nativeVirtualKeyCode: virtualKeyCode,
  });
}

async function waitForSettle(cdp, contextLabel, { expectInspectorOpen = null, timeoutMs = 1500 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastState = null;
  while (Date.now() < deadline) {
    lastState = await evalFn(cdp, (wantInsp) => {
      const ghosts = document.querySelectorAll('.svg-ghost-exit').length;
      const stage = document.querySelector('#map-stage');
      const svgs = stage
        ? Array.from(stage.querySelectorAll('svg:not(.svg-ghost-exit)')).filter((el) => {
            const cs = getComputedStyle(el);
            return cs.display !== 'none' && cs.visibility !== 'hidden';
          })
        : [];
      const activeSvg = svgs[svgs.length - 1] || null;
      const svgOpacity = activeSvg ? parseFloat(getComputedStyle(activeSvg).opacity) : 0;
      const svgSettled = Boolean(activeSvg && svgOpacity >= 0.99);

      const inspector = document.querySelector('#inspector');
      const inspCs = inspector ? getComputedStyle(inspector) : null;
      const inspOpen = Boolean(
        inspector &&
          !inspector.classList.contains('hidden') &&
          inspector.getAttribute('data-open') !== 'false' &&
          inspCs?.display !== 'none'
      );
      const inspOpacity = inspector && inspCs ? parseFloat(inspCs.opacity) : 0;

      let inspOk = true;
      if (wantInsp === true) {
        inspOk = inspOpen && inspOpacity >= 0.99;
      } else if (wantInsp === false) {
        inspOk = !inspOpen || inspCs?.display === 'none' || inspOpacity <= 0.01;
      }

      return {
        ghosts,
        svgCount: svgs.length,
        svgOpacity,
        svgSettled,
        inspOpen,
        inspOpacity,
        inspOk,
      };
    }, expectInspectorOpen);

    if (lastState.ghosts === 0 && lastState.svgSettled && lastState.inspOk) {
      return lastState;
    }
    await sleep(45);
  }
  throw new Error(`[${contextLabel}] Transition failed to settle within ${timeoutMs}ms: ${JSON.stringify(lastState)}`);
}

async function triggerAndMeasureTransition(
  cdp,
  triggerFn,
  triggerArgs,
  targetSelectors,
  contextLabel,
  { expectInspectorOpen = null } = {}
) {
  const probe = await evalJs(
    cdp,
    `(() => {
      const fn = ${triggerFn.toString()};
      const args = ${JSON.stringify(triggerArgs)};
      const selectors = ${JSON.stringify(targetSelectors)};
      const parseDurationListMs = (str) => {
        if (!str) return 0;
        let maxMs = 0;
        for (const part of String(str).split(',')) {
          const s = part.trim();
          if (!s) continue;
          if (s.endsWith('ms')) {
            const v = parseFloat(s);
            if (Number.isFinite(v)) maxMs = Math.max(maxMs, v);
          } else if (s.endsWith('s')) {
            const v = parseFloat(s) * 1000;
            if (Number.isFinite(v)) maxMs = Math.max(maxMs, v);
          }
        }
        return maxMs;
      };

      const triggered = fn(...args);
      if (!triggered) return { triggered: false, maxMs: 0, details: [] };

      return new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            let maxMs = 0;
            const details = [];
            for (const sel of selectors) {
              for (const el of document.querySelectorAll(sel)) {
                const cs = getComputedStyle(el);
                const animMs = cs.animationName !== 'none' ? parseDurationListMs(cs.animationDuration) : 0;
                const transMs = cs.transitionProperty !== 'none' ? parseDurationListMs(cs.transitionDuration) : 0;
                const elMax = Math.max(animMs, transMs);
                if (elMax > 0) {
                  maxMs = Math.max(maxMs, elMax);
                  details.push({ sel, animMs, transMs, animName: cs.animationName });
                }
              }
            }
            for (const anim of document.getAnimations({ subtree: true })) {
              const dur = anim.effect?.getComputedTiming?.().duration;
              if (typeof dur === 'number' && Number.isFinite(dur) && dur > 0) {
                maxMs = Math.max(maxMs, dur);
              }
            }
            resolve({ triggered: true, maxMs, details });
          });
        });
      });
    })()`
  );

  if (!probe || !probe.triggered) {
    throw new Error(`[${contextLabel}] Trigger action did not find or activate target element`);
  }
  if (!(probe.maxMs > 0)) {
    throw new Error(`[${contextLabel}] Expected measurable transition/animation duration (> 0ms), got ${JSON.stringify(probe)}`);
  }

  await sleep(160);
  await waitForSettle(cdp, contextLabel, { expectInspectorOpen });
  return probe.maxMs;
}

async function auditGeometry(cdp, contextLabel, { allowClip = false } = {}) {
  const result = await evalFn(cdp, (label, skipClip) => {
    const docOverflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const stage = document.querySelector('#map-stage');
    const inspector = document.querySelector('#inspector');
    const zoomBar = document.querySelector('.zoom-bar');
    const chronicleBar = document.querySelector('#overview-chronicle-bar');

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
    if (stageRect.width <= 0 || stageRect.height <= 0) {
      errors.push(`[${label}] #map-stage has zero size: ${JSON.stringify(stageRect)}`);
    }

    const inspCs = getComputedStyle(inspector);
    const inspectorOpen =
      !inspector.classList.contains('hidden') &&
      inspector.getAttribute('data-open') !== 'false' &&
      inspCs.display !== 'none';

    if (inspectorOpen) {
      const inspRect = inspector.getBoundingClientRect();
      if (inspRect.width <= 0 || inspRect.height <= 0) {
        errors.push(`[${label}] Open #inspector has zero size: ${JSON.stringify(inspRect)}`);
      }
      const panelIx = Math.max(0, Math.min(stageRect.right, inspRect.right) - Math.max(stageRect.left, inspRect.left));
      const panelIy = Math.max(0, Math.min(stageRect.bottom, inspRect.bottom) - Math.max(stageRect.top, inspRect.top));
      if (panelIx > 1 && panelIy > 1) {
        errors.push(`[${label}] #map-stage and #inspector overlap by ${panelIx.toFixed(1)}x${panelIy.toFixed(1)}px`);
      }
      if (zoomBar && !zoomBar.classList.contains('hidden') && getComputedStyle(zoomBar).display !== 'none') {
        const zbRect = zoomBar.getBoundingClientRect();
        const zbIx = Math.max(0, Math.min(zbRect.right, inspRect.right) - Math.max(zbRect.left, inspRect.left));
        const zbIy = Math.max(0, Math.min(zbRect.bottom, inspRect.bottom) - Math.max(zbRect.top, inspRect.top));
        if (zbIx > 1 && zbIy > 1) {
          errors.push(`[${label}] .zoom-bar and #inspector overlap by ${zbIx.toFixed(1)}x${zbIy.toFixed(1)}px`);
        }
      }
    }

    // Active visible SVG inside #map-stage
    const svgs = Array.from(stage.querySelectorAll('svg:not(.svg-ghost-exit)')).filter((el) => {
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

    // Check #overview-chronicle-bar non-overlap when visible
    if (
      chronicleBar &&
      !chronicleBar.classList.contains('hidden') &&
      getComputedStyle(chronicleBar).display !== 'none'
    ) {
      const cbRect = chronicleBar.getBoundingClientRect();
      if (cbRect.width <= 0 || cbRect.height <= 0) {
        errors.push(`[${label}] Visible #overview-chronicle-bar has zero size`);
      } else {
        const svgViewport = document.querySelector('#svg-viewport');
        if (svgViewport) {
          const vpRect = svgViewport.getBoundingClientRect();
          const ix = Math.max(0, Math.min(cbRect.right, vpRect.right) - Math.max(cbRect.left, vpRect.left));
          const iy = Math.max(0, Math.min(cbRect.bottom, vpRect.bottom) - Math.max(cbRect.top, vpRect.top));
          if (ix > 1 && iy > 1) {
            errors.push(`[${label}] #overview-chronicle-bar overlaps #svg-viewport by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
          }
        }
        if (zoomBar && !zoomBar.classList.contains('hidden') && getComputedStyle(zoomBar).display !== 'none') {
          const zbRect = zoomBar.getBoundingClientRect();
          const ix = Math.max(0, Math.min(cbRect.right, zbRect.right) - Math.max(cbRect.left, zbRect.left));
          const iy = Math.max(0, Math.min(cbRect.bottom, zbRect.bottom) - Math.max(cbRect.top, zbRect.top));
          if (ix > 1 && iy > 1) {
            errors.push(`[${label}] #overview-chronicle-bar overlaps .zoom-bar by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
          }
        }
        for (const tb of textBoxes) {
          const ix = Math.max(0, Math.min(cbRect.right, tb.right) - Math.max(cbRect.left, tb.left));
          const iy = Math.max(0, Math.min(cbRect.bottom, tb.bottom) - Math.max(cbRect.top, tb.top));
          if (ix > 1 && iy > 1) {
            errors.push(`[${label}] #overview-chronicle-bar overlaps SVG text "${tb.text}"`);
          }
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
    const isElementVisible = (el) => {
      if (el.closest('.hidden')) return false;
      let cur = el;
      while (cur && cur !== document.documentElement) {
        const cs = getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        cur = cur.parentElement;
      }
      return true;
    };

    const htmlImgs = Array.from(document.querySelectorAll('img')).filter(isElementVisible);
    for (const img of htmlImgs) {
      const src = img.getAttribute('src') || '';
      if (!img.complete || img.naturalWidth <= 0) {
        errors.push(`[${label}] HTML <img> failed to load: src="${src}" complete=${img.complete} naturalWidth=${img.naturalWidth}`);
      }
    }

    const svgImgs = Array.from(document.querySelectorAll('#map-stage svg:not(.svg-ghost-exit) image'));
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

    if (htmlImgs.length === 0 && hrefs.length === 0) {
      errors.push(`[${label}] Expected visible HTML <img> or SVG <image> raster assets, found 0`);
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
    const svg = document.querySelector('#map-stage svg:not(.svg-ghost-exit)');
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

async function clickOverviewPortal(cdp, regionId, contextLabel) {
  const durMs = await triggerAndMeasureTransition(
    cdp,
    (reg) => {
      const portal = document.querySelector(`#map-stage svg [data-region="${reg}"]`);
      if (!portal) return false;
      portal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [regionId],
    ['#svg-pan-layer > svg', '.svg-ghost-exit', '#stage-subbar'],
    `${contextLabel}/enter-${regionId}`
  );

  const check = await evalFn(cdp, (reg) => {
    const retBtn = document.querySelector('[data-action="return-overview"]');
    const retVisible = Boolean(retBtn && !retBtn.closest('.hidden') && getComputedStyle(retBtn).display !== 'none');
    const chronicleBar = document.querySelector('#overview-chronicle-bar');
    const chronicleHidden = !chronicleBar || chronicleBar.classList.contains('hidden') || getComputedStyle(chronicleBar).display === 'none';
    const activeTab = document.querySelector(`[data-view="${reg}"]`);
    const tabActive = activeTab ? activeTab.classList.contains('active') || activeTab.getAttribute('aria-pressed') === 'true' : true;
    return { retVisible, chronicleHidden, tabActive };
  }, regionId);

  if (!check.retVisible || !check.chronicleHidden) {
    throw new Error(`[${contextLabel}] Entered "${regionId}" in unexpected shell state: ${JSON.stringify(check)}`);
  }
  return durMs;
}

async function returnToOverview(cdp, contextLabel) {
  const durMs = await triggerAndMeasureTransition(
    cdp,
    () => {
      const btn = document.querySelector('[data-action="return-overview"]');
      if (!btn) return false;
      btn.click();
      return true;
    },
    [],
    ['#svg-pan-layer > svg', '.svg-ghost-exit', '#overview-chronicle-bar'],
    `${contextLabel}/return-overview`
  );

  await assertOverviewLandingState(cdp, `${contextLabel}/after-return-overview`);
  return durMs;
}

async function switchRegionView(cdp, viewName, contextLabel) {
  const already = await evalFn(cdp, (v) => {
    const inOverview = document.querySelectorAll('#map-stage svg [data-region]').length === 4;
    if (v === 'overview') return inOverview;
    if (inOverview) return false;
    const btn = document.querySelector(`#stage-subbar [data-view="${v}"]`);
    return Boolean(btn && (btn.classList.contains('active') || btn.getAttribute('aria-pressed') === 'true'));
  }, viewName);
  if (already) return;

  const inOverview = await evalJs(cdp, () => document.querySelectorAll('#map-stage svg [data-region]').length === 4);
  if (inOverview && viewName !== 'overview') {
    await clickOverviewPortal(cdp, viewName, contextLabel);
    return;
  }

  if (viewName === 'overview') {
    await returnToOverview(cdp, contextLabel);
    return;
  }

  await triggerAndMeasureTransition(
    cdp,
    (v) => {
      const btn = document.querySelector(`#stage-subbar [data-view="${v}"], [data-view="${v}"]`);
      if (!btn) return false;
      btn.click();
      return true;
    },
    [viewName],
    ['#svg-pan-layer > svg', '.svg-ghost-exit', '#stage-subbar'],
    `${contextLabel}/switch-${viewName}`
  );
}

async function closeInspectorIfOpen(cdp, contextLabel) {
  const isOpen = await evalJs(cdp, () => {
    const inspector = document.querySelector('#inspector');
    return Boolean(
      inspector &&
        !inspector.classList.contains('hidden') &&
        inspector.getAttribute('data-open') !== 'false' &&
        getComputedStyle(inspector).display !== 'none'
    );
  });
  if (!isOpen) return 0;

  const durMs = await triggerAndMeasureTransition(
    cdp,
    () => {
      const btn = document.querySelector('[data-action="close-inspector"]');
      if (!btn) return false;
      btn.click();
      return true;
    },
    [],
    ['#inspector'],
    `${contextLabel}/close-inspector`,
    { expectInspectorOpen: false }
  );
  return durMs;
}

async function assertOverviewLandingState(cdp, contextLabel, { requireInspectorCollapsed = false } = {}) {
  const check = await evalFn(cdp, (checkInspClosed) => {
    const errors = [];
    if (document.querySelector('#orientation-strip')) {
      errors.push('Found forbidden #orientation-strip fixed text wall above the map');
    }

    const portals = ['grounds', 'castle', 'hogsmeade', 'routes'];
    const rects = [];
    for (const reg of portals) {
      const el = document.querySelector(`#map-stage svg [data-region="${reg}"]`);
      if (!el) {
        errors.push(`Missing [data-region="${reg}"] portal in Overview SVG`);
        continue;
      }
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.05 || r.width <= 10 || r.height <= 10) {
        errors.push(`Overview portal [data-region="${reg}"] is hidden or collapsed`);
        continue;
      }
      rects.push({ reg, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }

    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (ix > 2 && iy > 2) {
          errors.push(`Overview portals overlap (${ix.toFixed(1)}x${iy.toFixed(1)}px): ${a.reg} <-> ${b.reg}`);
        }
      }
    }

    const bar = document.querySelector('#overview-chronicle-bar');
    if (!bar || bar.classList.contains('hidden') || getComputedStyle(bar).display === 'none') {
      errors.push('#overview-chronicle-bar must be visible on Overview landing');
    }

    const filterStrip = document.querySelector('#filter-strip');
    if (filterStrip && !filterStrip.classList.contains('hidden') && getComputedStyle(filterStrip).display !== 'none') {
      errors.push('#filter-strip must be hidden on Overview');
    }

    if (checkInspClosed) {
      const inspector = document.querySelector('#inspector');
      const ws = document.querySelector('#workspace');
      const inspVisible =
        inspector &&
        !inspector.classList.contains('hidden') &&
        inspector.getAttribute('data-open') !== 'false' &&
        getComputedStyle(inspector).display !== 'none';
      if (inspVisible || ws?.classList.contains('has-inspector')) {
        errors.push('#inspector must be collapsed/hidden initially on Overview landing');
      }
    }

    return { errors, portalCount: rects.length };
  }, requireInspectorCollapsed);

  if (check.errors.length > 0) {
    throw new Error(`[${contextLabel}] Overview landing check failed:\n  ` + check.errors.join('\n  '));
  }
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
  await sleep(220);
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
  await sleep(180);
}

async function runViewportPass(cdp, width, height, isPrimaryDesktop) {
  const vpTag = `${width}x${height}`;
  console.log(`--- Auditing viewport ${vpTag} ---`);
  await setViewport(cdp, width, height);

  // Ensure clean Overview starting state (with #inspector collapsed)
  await closeInspectorIfOpen(cdp, vpTag);
  await switchRegionView(cdp, 'overview', vpTag);
  await assertOverviewLandingState(cdp, `${vpTag}/initial-overview`, { requireInspectorCollapsed: true });

  const ovTextCount = await auditGeometry(cdp, `${vpTag}/overview`);
  const ovImgs = await auditImages(cdp, `${vpTag}/overview`);
  const ovInk = await auditInkGeometry(cdp, `${vpTag}/overview`);
  console.log(
    `  [${vpTag}] overview landing OK (${ovTextCount} SVG labels, ${ovImgs.htmlCount} img + ${ovImgs.svgImageHrefs.length} svg<image>, ${ovInk.silhouetteCount} silhouettes)`
  );
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'overview.png'));
  }

  // 1. Full Drill-Down & Return Loop across all 4 region portals with transition duration verification
  for (const region of ['grounds', 'castle', 'hogsmeade', 'routes']) {
    const enterMs = await clickOverviewPortal(cdp, region, vpTag);
    await auditGeometry(cdp, `${vpTag}/drill-${region}`);
    await auditImages(cdp, `${vpTag}/drill-${region}`);
    await auditInkGeometry(cdp, `${vpTag}/drill-${region}`);
    const returnMs = await returnToOverview(cdp, `${vpTag}/drill-${region}`);
    console.log(`  [${vpTag}] drill-down loop "${region}" OK (enter=${enterMs.toFixed(0)}ms, return=${returnMs.toFixed(0)}ms)`);
  }

  // 2. Grounds view + VN Inspector open/close + Orientation Chronicle + Supplement + Pointer Drag + Hogsmeade Portal
  await clickOverviewPortal(cdp, 'grounds', vpTag);
  const gTextCount = await auditGeometry(cdp, `${vpTag}/grounds`);
  const gImgs = await auditImages(cdp, `${vpTag}/grounds`);
  const gInk = await auditInkGeometry(cdp, `${vpTag}/grounds`);
  console.log(
    `  [${vpTag}] grounds OK (${gTextCount} SVG labels, ${gImgs.htmlCount} img + ${gImgs.svgImageHrefs.length} svg<image>, ${gInk.silhouetteCount} silhouettes, ${gInk.bezierCount} Bezier paths)`
  );
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'grounds.png'));
  }

  // Open VN Inspector by clicking a landmark in Grounds SVG, measure transition, check geometry & images
  const inspOpenMs = await triggerAndMeasureTransition(
    cdp,
    () => {
      const el = document.querySelector('#map-stage svg [data-location-id]');
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [],
    ['#inspector', '#inspector-content'],
    `${vpTag}/open-vn-inspector`,
    { expectInspectorOpen: true }
  );
  await auditGeometry(cdp, `${vpTag}/grounds+inspector`);
  await auditImages(cdp, `${vpTag}/grounds+inspector`);
  const inspText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent?.trim() || '');
  if (!inspText) throw new Error(`[${vpTag}] #inspector empty after clicking grounds location`);
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'inspector_vn.png'));
  }

  // Verify <details.vn-archive> starts collapsed and toggles cleanly via [data-action="toggle-details"]
  const archiveInit = await evalJs(cdp, () => {
    const details = document.querySelector('#inspector details.vn-archive');
    return details ? { exists: true, open: Boolean(details.open) } : { exists: false, open: false };
  });
  if (!archiveInit.exists || archiveInit.open) {
    throw new Error(`[${vpTag}] Expected <details.vn-archive> to start collapsed (!details.open), got ${JSON.stringify(archiveInit)}`);
  }
  await evalJs(cdp, () => document.querySelector('#inspector [data-action="toggle-details"]')?.click());
  await sleep(80);
  const archiveOpened = await evalJs(cdp, () => Boolean(document.querySelector('#inspector details.vn-archive')?.open));
  if (!archiveOpened) {
    throw new Error(`[${vpTag}] Clicking [data-action="toggle-details"] did not open <details.vn-archive>`);
  }
  await evalJs(cdp, () => document.querySelector('#inspector [data-action="toggle-details"]')?.click());
  await sleep(80);
  const archiveReclosed = await evalJs(cdp, () => !document.querySelector('#inspector details.vn-archive')?.open);
  if (!archiveReclosed) {
    throw new Error(`[${vpTag}] Clicking [data-action="toggle-details"] again did not collapse <details.vn-archive>`);
  }

  const inspCloseMs = await closeInspectorIfOpen(cdp, vpTag);
  await auditGeometry(cdp, `${vpTag}/grounds-after-close-inspector`);
  console.log(`  [${vpTag}] VN Inspector open (${inspOpenMs.toFixed(0)}ms), archive toggle & close (${inspCloseMs.toFixed(0)}ms) OK`);

  // Toggle Legend & Orientation Chronicle (#btn-legend)
  const legendOk = await evalJs(cdp, () => {
    const btn = document.querySelector('#btn-legend');
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!legendOk) throw new Error(`[${vpTag}] #btn-legend button not found`);
  await sleep(240);
  const legendState = await evalJs(cdp, () => {
    const panel = document.querySelector('#legend-panel');
    const txt = panel?.textContent || '';
    return {
      open: Boolean(panel && !panel.classList.contains('hidden') && getComputedStyle(panel).display !== 'none'),
      hasChronicle: txt.includes('方位考据手记') || txt.includes('方位考据'),
    };
  });
  if (!legendState.open || !legendState.hasChronicle) {
    throw new Error(`[${vpTag}] Legend & Orientation Chronicle failed to open cleanly: ${JSON.stringify(legendState)}`);
  }
  await evalJs(cdp, () => document.querySelector('#btn-legend')?.click());
  await sleep(200);
  console.log(`  [${vpTag}] Legend & Orientation Chronicle ("方位考据手记") toggle OK`);

  // Toggle overlay: 电影/网友补充地标 (supplement)
  const toggleSupplement = () => {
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
  };
  if (!(await evalJs(cdp, toggleSupplement))) {
    throw new Error(`[${vpTag}] Could not find "电影/网友补充地标" overlay toggle`);
  }
  await sleep(160);
  await auditGeometry(cdp, `${vpTag}/grounds+supplement-overlay`);
  if (isPrimaryDesktop) {
    // Ensure supplement artwork (scene-beauxbatons-durmstrang.png) is rendered in VN Inspector and verified
    const clickedSupplementLoc = await evalJs(cdp, () => {
      const el = document.querySelector('#map-stage svg [data-location-id="beauxbatons-carriage"]');
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    });
    if (clickedSupplementLoc) {
      await waitForSettle(cdp, `${vpTag}/beauxbatons-inspector`, { expectInspectorOpen: true });
      await auditImages(cdp, `${vpTag}/beauxbatons-inspector`);
      await closeInspectorIfOpen(cdp, vpTag);
    }
  }
  await evalJs(cdp, toggleSupplement);
  await sleep(140);

  // Desktop 1440x900: pointer panning drag (> 4px) + post-drag SVG node click
  if (isPrimaryDesktop) {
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
    await sleep(320);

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
    await waitForSettle(cdp, `${vpTag}/post-drag-click`, { expectInspectorOpen: true });
    const postClickText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent?.trim() || '');
    if (!postClickText || (targetNode.id === 'hagrids-hut' && !postClickText.includes('海格'))) {
      throw new Error(`[${vpTag}] Post-drag click on "${targetNode.id}" did not update #inspector`);
    }
    await closeInspectorIfOpen(cdp, vpTag);
    console.log(`  [${vpTag}] pointer pan (>4px) & lazy-capture SVG click ("${targetNode.id}") OK`);
  }

  // Click [data-enter-region="hogsmeade"] portal inside Grounds SVG -> enters Hogsmeade view
  await triggerAndMeasureTransition(
    cdp,
    () => {
      const portal = document.querySelector('#map-stage svg [data-enter-region="hogsmeade"]');
      if (!portal) return false;
      portal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [],
    ['#svg-pan-layer > svg', '.svg-ghost-exit', '#stage-subbar'],
    `${vpTag}/grounds-portal-to-hogsmeade`
  );

  // 3. Dedicated Hogsmeade view: 13 locations, zero overlap, honeydukes -> VN Inspector, r8 jump -> routes
  const hogsmeadeCheck = await evalJs(cdp, () => {
    const nodes = Array.from(document.querySelectorAll('#map-stage svg [data-location-id]'));
    return {
      count: nodes.length,
      ids: nodes.map((n) => n.getAttribute('data-location-id')),
      hasHoneydukes: nodes.some((n) => n.getAttribute('data-location-id') === 'honeydukes'),
    };
  });
  if (hogsmeadeCheck.count < 13 || !hogsmeadeCheck.hasHoneydukes) {
    throw new Error(`[${vpTag}] Expected 13 Hogsmeade locations including honeydukes, got ${JSON.stringify(hogsmeadeCheck)}`);
  }
  const hmTextCount = await auditGeometry(cdp, `${vpTag}/hogsmeade`);
  await auditImages(cdp, `${vpTag}/hogsmeade`);
  await auditInkGeometry(cdp, `${vpTag}/hogsmeade`);
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'hogsmeade.png'));
  }

  // Click honeydukes -> opens VN Inspector
  await triggerAndMeasureTransition(
    cdp,
    () => {
      const el = document.querySelector('#map-stage svg [data-location-id="honeydukes"]');
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [],
    ['#inspector', '#inspector-content'],
    `${vpTag}/hogsmeade-honeydukes`,
    { expectInspectorOpen: true }
  );
  const honeydukesText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent || '');
  if (!honeydukesText.includes('蜂蜜公爵')) {
    throw new Error(`[${vpTag}] Clicking honeydukes did not open VN Inspector with "蜂蜜公爵"`);
  }
  await auditGeometry(cdp, `${vpTag}/hogsmeade+honeydukes-inspector`);
  await auditImages(cdp, `${vpTag}/hogsmeade+honeydukes-inspector`);
  await closeInspectorIfOpen(cdp, vpTag);

  // Test [data-jump-route="r8"] portal jump in Hogsmeade SVG -> routes view (r8)
  await triggerAndMeasureTransition(
    cdp,
    () => {
      const portal = document.querySelector('#map-stage svg [data-jump-route="r8"]');
      if (!portal) return false;
      portal.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [],
    ['#svg-pan-layer > svg', '.svg-ghost-exit', '#stage-subbar'],
    `${vpTag}/hogsmeade-jump-r8`
  );
  const r8Active = await evalJs(cdp, () => {
    const r8Btn = document.querySelector('[data-route-id="r8"]');
    return Boolean(r8Btn && (r8Btn.classList.contains('active') || r8Btn.getAttribute('aria-pressed') === 'true'));
  });
  if (!r8Active) {
    throw new Error(`[${vpTag}] Jumping via [data-jump-route="r8"] did not activate route r8 in routes view`);
  }
  await closeInspectorIfOpen(cdp, vpTag);
  console.log(`  [${vpTag}] hogsmeade OK (${hogsmeadeCheck.count} nodes, ${hmTextCount} SVG labels, honeydukes + r8 jump OK)`);

  // 4. Castle view - elevation + all 11 floor tabs + crossRefs portal jump
  await switchRegionView(cdp, 'castle', vpTag);
  await setCastleSubmode(cdp, 'elevation');
  const elevTextCount = await auditGeometry(cdp, `${vpTag}/castle-elevation`);
  await auditImages(cdp, `${vpTag}/castle-elevation`);
  const elevInk = await auditInkGeometry(cdp, `${vpTag}/castle-elevation`);
  console.log(
    `  [${vpTag}] castle elevation OK (${elevTextCount} SVG labels, ${elevInk.silhouetteCount} silhouettes, ${elevInk.bezierCount} Bezier paths)`
  );
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'castle_elevation.png'));
  }

  await setCastleSubmode(cdp, 'floorplan');
  const floors = ['deep', 'dungeon', '1f', '2f', '3f', '4f', '5f', '6f', '7f', '8f', 'towers'];
  let crossRefTested = false;
  for (const fid of floors) {
    await selectFloor(cdp, fid);
    const cnt = await auditGeometry(cdp, `${vpTag}/castle-${fid}`);
    console.log(`  [${vpTag}] castle floor ${fid} OK (${cnt} SVG labels)`);
    if (isPrimaryDesktop && fid === '1f') {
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
        await sleep(240);
        crossRefTested = true;
        console.log(`  [${vpTag}] crossRefs portal clicked on ${fid} -> ${portalResult}`);
        await auditGeometry(cdp, `${vpTag}/after-crossref-${portalResult}`);
        await closeInspectorIfOpen(cdp, vpTag);
      }
    }
  }
  if (!crossRefTested) {
    throw new Error(`[${vpTag}] No clickable crossRefs portal found across castle floors`);
  }

  // 5. Routes view - all 12 routes (r1..r12) + route-flow-anim
  await switchRegionView(cdp, 'routes', vpTag);
  const filterHiddenOnRoutes = await evalJs(cdp, () => {
    const fsEl = document.querySelector('#filter-strip');
    return !fsEl || fsEl.classList.contains('hidden') || getComputedStyle(fsEl).display === 'none';
  });
  if (!filterHiddenOnRoutes) {
    throw new Error(`[${vpTag}] #filter-strip should be hidden in routes view`);
  }

  const routesTextCount = await auditGeometry(cdp, `${vpTag}/routes`);
  await auditImages(cdp, `${vpTag}/routes`);
  const routesInk = await auditInkGeometry(cdp, `${vpTag}/routes`);
  console.log(
    `  [${vpTag}] routes OK (${routesTextCount} SVG labels, ${routesInk.silhouetteCount} silhouettes, ${routesInk.bezierCount} Bezier paths)`
  );
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'routes.png'));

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
      await sleep(160);
      const cnt = await auditGeometry(cdp, `${vpTag}/routes-${rid}`);
      await auditImages(cdp, `${vpTag}/routes-${rid}`);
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
    const routeClicked = await evalJs(cdp, () => {
      const items = Array.from(document.querySelectorAll('[data-route-id]'));
      if (items.length < 2) return null;
      const target = items[items.length - 1];
      const rid = target.getAttribute('data-route-id');
      target.click();
      return rid;
    });
    if (!routeClicked) throw new Error(`[${vpTag}] Could not find clickable [data-route-id] items in routes view`);
    await sleep(180);
    await auditGeometry(cdp, `${vpTag}/routes-${routeClicked}`);
  }
  await closeInspectorIfOpen(cdp, vpTag);

  // 6. Primary Desktop Global Flows: Search, Book-vs-Film drawer, Guided Tour (all 9 stops), Reduced Motion
  if (isPrimaryDesktop) {
    // Search empty-result & clear-filter check on Grounds view
    await switchRegionView(cdp, 'grounds', vpTag);
    const emptySearchState = await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (!input) return { foundInput: false };
      input.value = '不存在的地点xyz';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return { foundInput: true };
    });
    if (!emptySearchState.foundInput) throw new Error(`[${vpTag}] Search input not found`);
    await sleep(180);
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
    await sleep(160);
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

    // Cross-region empty filter check: Castle [data-cat="classroom"] -> Hogsmeade -> #empty-filter-banner visible -> clear
    await switchRegionView(cdp, 'castle', vpTag);
    const catClicked = await evalJs(cdp, () => {
      const chip = document.querySelector('#filter-strip [data-cat="classroom"]');
      if (!chip) return false;
      chip.click();
      return true;
    });
    if (!catClicked) throw new Error(`[${vpTag}] Missing [data-cat="classroom"] filter chip in Castle`);
    await sleep(140);
    await switchRegionView(cdp, 'hogsmeade', vpTag);
    const crossRegionBanner = await evalJs(cdp, () => {
      const banner = document.querySelector('#empty-filter-banner');
      return {
        visible: Boolean(banner && !banner.classList.contains('hidden') && getComputedStyle(banner).display !== 'none'),
        clearBtn: Boolean(document.querySelector('[data-clear-filters]')),
      };
    });
    if (!crossRegionBanner.visible || !crossRegionBanner.clearBtn) {
      throw new Error(`[${vpTag}] Cross-region empty filter banner did not appear in Hogsmeade: ${JSON.stringify(crossRegionBanner)}`);
    }
    await evalJs(cdp, () => document.querySelector('[data-clear-filters]')?.click());
    await sleep(140);
    const crossCleared = await evalJs(cdp, () => ({
      bannerHidden: document.querySelector('#empty-filter-banner')?.classList.contains('hidden') ?? false,
      allActive: document.querySelector('#filter-strip [data-cat="all"]')?.classList.contains('active') ?? false,
      dimmedCount: document.querySelectorAll('#map-stage svg .svg-node.dimmed').length,
    }));
    if (!crossCleared.bannerHidden || !crossCleared.allActive || crossCleared.dimmedCount !== 0) {
      throw new Error(`[${vpTag}] Cross-region [data-clear-filters] failed: ${JSON.stringify(crossCleared)}`);
    }
    console.log(`  [${vpTag}] cross-region empty filter (Castle classroom -> Hogsmeade -> clear) OK`);

    // Keyboard focus regression: Hogsmeade Enter/Esc focus restore + Overview -> Castle Enter/Tab/Return
    const hmFocused = await evalJs(cdp, () => {
      const node = document.querySelector('#map-stage svg [data-location-id="honeydukes"]');
      if (!node) return false;
      node.focus();
      return document.activeElement?.getAttribute('data-location-id') === 'honeydukes';
    });
    if (!hmFocused) throw new Error(`[${vpTag}] Could not focus [data-location-id="honeydukes"]`);
    await sendKey(cdp, 'Enter', 'Enter', 13);
    await waitForSettle(cdp, `${vpTag}/kbd-honeydukes-enter`, { expectInspectorOpen: true });
    await sendKey(cdp, 'Escape', 'Escape', 27);
    await waitForSettle(cdp, `${vpTag}/kbd-honeydukes-esc`, { expectInspectorOpen: false });
    const restoredLoc = await evalJs(cdp, () => document.activeElement?.getAttribute('data-location-id') || '');
    if (restoredLoc !== 'honeydukes') {
      throw new Error(`[${vpTag}] Esc from #inspector did not restore focus to honeydukes (got "${restoredLoc}")`);
    }

    await returnToOverview(cdp, `${vpTag}/kbd-overview`);
    const ovFocused = await evalJs(cdp, () => {
      const portal = document.querySelector('#map-stage svg [data-region="castle"]');
      if (!portal) return false;
      portal.focus();
      return document.activeElement?.getAttribute('data-region') === 'castle';
    });
    if (!ovFocused) throw new Error(`[${vpTag}] Could not focus [data-region="castle"] on Overview`);
    await sendKey(cdp, 'Enter', 'Enter', 13);
    await waitForSettle(cdp, `${vpTag}/kbd-enter-castle`);
    let onReturnBtn = await evalJs(cdp, () => document.activeElement?.id === 'btn-return-overview');
    if (!onReturnBtn) {
      for (let t = 0; t < 8; t++) {
        await sendKey(cdp, 'Tab', 'Tab', 9);
        await sleep(30);
        onReturnBtn = await evalJs(cdp, () => document.activeElement?.id === 'btn-return-overview');
        if (onReturnBtn) break;
      }
    }
    if (!onReturnBtn) {
      throw new Error(`[${vpTag}] #btn-return-overview was neither focused nor reachable via Tab after entering Castle`);
    }
    await sendKey(cdp, 'Enter', 'Enter', 13);
    await waitForSettle(cdp, `${vpTag}/kbd-return-overview`);
    await assertOverviewLandingState(cdp, `${vpTag}/kbd-returned-overview`, { requireInspectorCollapsed: true });
    console.log(`  [${vpTag}] keyboard focus & Enter/Esc restore (Hogsmeade + Overview<->Castle) OK`);

    // Search valid query -> click result -> drills into Castle 8F + opens VN Inspector
    const searchPicked = await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (!input) return false;
      input.value = '有求必应屋';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    });
    if (!searchPicked) throw new Error(`[${vpTag}] Search input not found`);
    await sleep(180);
    const hitClicked = await evalJs(cdp, () => {
      const hit = document.querySelector('#search-results [data-search-id], #search-results button, #search-results .search-item');
      if (!hit) return false;
      hit.click();
      return true;
    });
    if (!hitClicked) throw new Error(`[${vpTag}] Valid search "有求必应屋" returned no clickable hit in #search-results`);
    await waitForSettle(cdp, `${vpTag}/search-hit-ror`, { expectInspectorOpen: true });
    const rorCheck = await evalJs(cdp, () => ({
      inspText: document.querySelector('#inspector')?.textContent || '',
      castleActive: Boolean(document.querySelector('#stage-subbar [data-view="castle"].active, [data-floor="8f"].active')),
    }));
    if (!rorCheck.inspText.includes('有求必应屋') || !rorCheck.castleActive) {
      throw new Error(`[${vpTag}] Search hit "有求必应屋" did not drill into Castle + open VN Inspector: ${JSON.stringify(rorCheck)}`);
    }
    await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await closeInspectorIfOpen(cdp, vpTag);
    console.log(`  [${vpTag}] valid search ("有求必应屋") drill-down & VN Inspector OK`);

    // Book vs Film drawer: open, image audit, screenshot, two-way drag guard, Esc focus restore
    const bvfOpened = await evalJs(cdp, () => {
      const btn = document.querySelector('#btn-bvf');
      if (!btn) return false;
      btn.focus();
      btn.click();
      return true;
    });
    if (!bvfOpened) throw new Error(`[${vpTag}] "#btn-bvf" button not found`);
    await sleep(450);
    await auditImages(cdp, `${vpTag}/bvf-drawer`);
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

    await dispatchMouseDrag(cdp, bvfCoords.insideX, bvfCoords.insideY, bvfCoords.backdropX, bvfCoords.backdropY, 2);
    await sleep(120);
    const openAfterInsideToBackdrop = await evalJs(cdp, () => !document.querySelector('#bvf-drawer')?.classList.contains('hidden'));
    if (!openAfterInsideToBackdrop) {
      throw new Error(`[${vpTag}] #bvf-drawer closed on inside->backdrop drag (two-way drag guard failed)`);
    }

    await dispatchMouseDrag(cdp, bvfCoords.backdropX, bvfCoords.backdropY, bvfCoords.insideX, bvfCoords.insideY, 2);
    await sleep(120);
    const openAfterBackdropToInside = await evalJs(cdp, () => !document.querySelector('#bvf-drawer')?.classList.contains('hidden'));
    if (!openAfterBackdropToInside) {
      throw new Error(`[${vpTag}] #bvf-drawer closed on backdrop->inside drag (two-way drag guard failed)`);
    }

    await dispatchMouseDrag(cdp, bvfCoords.backdropX, bvfCoords.backdropY, bvfCoords.backdropX, bvfCoords.backdropY, 1);
    await sleep(240);
    const closedAfterBackdropClick = await evalJs(cdp, () => document.querySelector('#bvf-drawer')?.classList.contains('hidden') ?? false);
    if (!closedAfterBackdropClick) {
      throw new Error(`[${vpTag}] #bvf-drawer did not close on backdrop->backdrop click`);
    }

    await evalJs(cdp, () => {
      const btn = document.querySelector('#btn-bvf');
      btn?.focus();
      btn?.click();
    });
    await sleep(240);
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
    await sleep(200);
    const escCheck = await evalJs(cdp, () => ({
      closed: document.querySelector('#bvf-drawer')?.classList.contains('hidden') ?? false,
      activeId: document.activeElement?.id || '',
    }));
    if (!escCheck.closed || escCheck.activeId !== 'btn-bvf') {
      throw new Error(`[${vpTag}] Esc close / focus restore failed on #bvf-drawer: ${JSON.stringify(escCheck)}`);
    }
    console.log(`  [${vpTag}] #bvf-drawer two-way backdrop guard & Esc focus restore OK`);

    // Guided Tour: start from Overview & step through all 9 stops (verifying Stop 3 -> hogsmeade, Stop 9 -> routes/r12/ravenclaw-tower)
    await returnToOverview(cdp, `${vpTag}/pre-tour`);
    const tourStarted = await evalJs(cdp, () => {
      const btn = document.querySelector('#btn-tour') || Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('导览模式'));
      if (!btn) return false;
      btn.click();
      return true;
    });
    if (!tourStarted) throw new Error(`[${vpTag}] "导览模式" toggle button not found`);
    await sleep(240);

    let visitedStops = 0;
    for (let step = 0; step < 9; step++) {
      visitedStops++;
      await waitForSettle(cdp, `${vpTag}/tour-stop-${step + 1}`, { expectInspectorOpen: true });
      await auditGeometry(cdp, `${vpTag}/tour-step-${step + 1}`);
      await auditImages(cdp, `${vpTag}/tour-step-${step + 1}`);

      const tourInfo = await evalJs(cdp, () => {
        const bar = document.querySelector('#tour-bar');
        const chron = document.querySelector('#overview-chronicle-bar');
        const insp = document.querySelector('#inspector');
        return {
          tourBarVisible: Boolean(bar && !bar.classList.contains('hidden') && getComputedStyle(bar).display !== 'none'),
          chronicleHidden: !chron || chron.classList.contains('hidden') || getComputedStyle(chron).display === 'none',
          inspText: insp?.textContent || '',
          hasHoneydukesNode: Boolean(document.querySelector('#map-stage svg [data-location-id="honeydukes"]')),
          r12Active: Boolean(document.querySelector('[data-route-id="r12"].active, [data-route-id="r12"][aria-pressed="true"]')),
          hogsmeadeViewActive: Boolean(document.querySelector('#stage-subbar [data-view="hogsmeade"].active')),
          routesViewActive: Boolean(document.querySelector('#stage-subbar [data-view="routes"].active')),
        };
      });

      if (!tourInfo.tourBarVisible || !tourInfo.chronicleHidden) {
        throw new Error(`[${vpTag}] Tour stop ${step + 1} bar exclusivity failed: ${JSON.stringify(tourInfo)}`);
      }
      if (step === 2) {
        if (!tourInfo.hogsmeadeViewActive || !tourInfo.hasHoneydukesNode || !tourInfo.inspText.includes('蜂蜜公爵')) {
          throw new Error(`[${vpTag}] Tour Stop 3 must route to Hogsmeade + honeydukes: ${JSON.stringify(tourInfo)}`);
        }
      }
      if (step === 8) {
        if (!tourInfo.routesViewActive || !tourInfo.r12Active || !tourInfo.inspText.includes('拉文克劳')) {
          throw new Error(`[${vpTag}] Tour Stop 9 must route to Routes + r12 + ravenclaw-tower: ${JSON.stringify(tourInfo)}`);
        }
      }

      if (step < 8) {
        const hasNext = await evalJs(cdp, () => {
          const nextBtn = Array.from(document.querySelectorAll('#tour-bar button, button')).find(
            (b) => b.textContent.includes('下一站') && !b.disabled
          ) || Array.from(document.querySelectorAll('#tour-bar button, button')).find(
            (b) => b.textContent.includes('下一步') && !b.disabled
          );
          if (!nextBtn) return false;
          nextBtn.click();
          return true;
        });
        if (!hasNext) throw new Error(`[${vpTag}] Missing enabled Next button at tour stop ${step + 1}/9`);
        await sleep(180);
      }
    }
    if (visitedStops !== 9) {
      throw new Error(`[${vpTag}] Expected 9 Guided Tour stops, visited ${visitedStops}`);
    }

    // Exit tour mode
    await evalJs(cdp, () => {
      const btn =
        document.querySelector('#tour-exit') ||
        Array.from(document.querySelectorAll('button')).find(
          (b) => b.textContent.includes('退出导览') || b.textContent.includes('导览模式')
        );
      if (btn) btn.click();
    });
    await sleep(180);
    await closeInspectorIfOpen(cdp, vpTag);
    console.log(`  [${vpTag}] Guided Tour (all 9 stops incl. Stop 3 Hogsmeade & Stop 9 Routes/R12/Ravenclaw) OK`);

    // Reduced motion check via Emulation.setEmulatedMedia
    await switchRegionView(cdp, 'routes', vpTag);
    await evalJs(cdp, () => document.querySelector('[data-route-id="r1"]')?.click());
    await sleep(180);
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
      await sleep(140);
      const reducedCheck = await evalJs(cdp, () => {
        const els = Array.from(document.querySelectorAll('#map-stage svg .route-flow-anim'));
        const svg = document.querySelector('#map-stage svg:not(.svg-ghost-exit)');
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
      await sleep(100);
    }
  }
}

async function runMobilePass(cdp) {
  const vpTag = '390x844';
  console.log(`--- Auditing mobile viewport ${vpTag} ---`);
  await setViewport(cdp, 390, 844);
  await closeInspectorIfOpen(cdp, vpTag);
  await switchRegionView(cdp, 'overview', vpTag);
  await assertOverviewLandingState(cdp, `${vpTag}/mobile-overview`, { requireInspectorCollapsed: true });

  const assertMobileViewLayout = async (viewLabel, controlSelectors) => {
    const res = await evalFn(cdp, (lbl, selectors) => {
      const errors = [];
      const docScroll = document.documentElement.scrollWidth;
      const bodyScroll = document.body.scrollWidth;
      const innerW = window.innerWidth;
      if (docScroll > innerW + 1) {
        errors.push(`[${lbl}] documentElement overflow: ${docScroll} > ${innerW}`);
      }
      if (bodyScroll > innerW + 1) {
        errors.push(`[${lbl}] document.body overflow: ${bodyScroll} > ${innerW}`);
      }

      const svgViewport = document.querySelector('#svg-viewport');
      if (!svgViewport) {
        errors.push(`[${lbl}] Missing #svg-viewport`);
        return { errors, rect: null, bodyScroll, innerW };
      }
      const vpRect = svgViewport.getBoundingClientRect();
      if (vpRect.width < 300 || vpRect.height < 250) {
        errors.push(`[${lbl}] #svg-viewport too small: ${vpRect.width.toFixed(1)}x${vpRect.height.toFixed(1)} (min 300x250)`);
      }

      for (const sel of selectors) {
        const els = Array.from(document.querySelectorAll(sel)).filter((el) => {
          const cs = getComputedStyle(el);
          return !el.closest('.hidden') && cs.display !== 'none' && cs.visibility !== 'hidden';
        });
        if (els.length === 0) {
          errors.push(`[${lbl}] Expected visible controls matching "${sel}", found 0`);
          continue;
        }
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (r.height < 43.5) {
            errors.push(`[${lbl}] Control "${sel}" ("${el.textContent?.trim().slice(0, 20)}") height=${r.height.toFixed(1)}px < 44px`);
          }
        }
      }

      return {
        errors,
        rect: { width: +vpRect.width.toFixed(1), height: +vpRect.height.toFixed(1) },
        bodyScroll,
        innerW,
      };
    }, viewLabel, controlSelectors);

    if (res.errors.length > 0) {
      throw new Error(`Mobile layout audit failures (${vpTag}/${viewLabel}):\n  ` + res.errors.join('\n  '));
    }
    return res;
  };

  // 1. Overview on mobile
  await assertMobileViewLayout('overview', ['#btn-legend', '#btn-bvf', '#btn-tour', '.chronicle-region-btn', '.chronicle-open-btn']);

  // 2. Drill into Grounds from Overview on mobile + verify .region-switch-btn[data-view="routes"] right <= 390 + filter chips
  await clickOverviewPortal(cdp, 'grounds', vpTag);
  await sleep(180);

  const groundsRes = await assertMobileViewLayout('grounds', [
    '.return-overview-btn',
    '.region-switch-btn',
    '.overlay-toggle',
  ]);
  const routesBtnBounds = await evalJs(cdp, () => {
    const btn = document.querySelector('.region-switch-btn[data-view="routes"]');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { right: +r.right.toFixed(1), height: +r.height.toFixed(1) };
  });
  if (!routesBtnBounds || routesBtnBounds.right > 390.5) {
    throw new Error(`[${vpTag}] .region-switch-btn[data-view="routes"] overflows mobile width: ${JSON.stringify(routesBtnBounds)}`);
  }

  // Open mobile filter drawer if collapsed to verify .filter-chip height >= 44, then restore
  const hadMobileToggle = await evalJs(cdp, () => {
    const btn = document.querySelector('[data-action="toggle-mobile-filters"]');
    if (!btn) return false;
    btn.click();
    return true;
  });
  await sleep(120);
  await assertMobileViewLayout('grounds-filters', ['.filter-chip']);
  if (hadMobileToggle) {
    await evalJs(cdp, () => document.querySelector('[data-action="toggle-mobile-filters"]')?.click());
    await sleep(120);
  }

  await capturePng(cdp, path.join(screenshotDir, 'mobile_390x844.png'));

  // 3. Open VN Inspector on mobile -> verify in-flow stacking below #map-stage, .vn-archive-toggle >= 44px, zero overlap, then close
  await triggerAndMeasureTransition(
    cdp,
    () => {
      const el = document.querySelector('#map-stage svg [data-location-id]');
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      return true;
    },
    [],
    ['#inspector', '#inspector-content'],
    `${vpTag}/mobile-open-inspector`,
    { expectInspectorOpen: true }
  );

  const mobileInspCheck = await evalJs(cdp, () => {
    const errors = [];
    const scrollWidth = document.documentElement.scrollWidth;
    const bodyScroll = document.body.scrollWidth;
    const innerWidth = window.innerWidth;
    if (scrollWidth > innerWidth + 1 || bodyScroll > innerWidth + 1) {
      errors.push(`Horizontal overflow with VN Inspector open: doc=${scrollWidth}, body=${bodyScroll}, inner=${innerWidth}`);
    }
    const stage = document.querySelector('#map-stage');
    const inspector = document.querySelector('#inspector');
    const sr = stage.getBoundingClientRect();
    const ir = inspector.getBoundingClientRect();
    if (ir.width < 200 || ir.height < 100) {
      errors.push(`Mobile #inspector collapsed: ${ir.width.toFixed(1)}x${ir.height.toFixed(1)}`);
    }
    if (ir.top < sr.bottom - 1) {
      errors.push(`Mobile #inspector must stack in-flow below #map-stage (inspTop=${ir.top.toFixed(1)} < stageBottom=${sr.bottom.toFixed(1)})`);
    }
    const ix = Math.max(0, Math.min(sr.right, ir.right) - Math.max(sr.left, ir.left));
    const iy = Math.max(0, Math.min(sr.bottom, ir.bottom) - Math.max(sr.top, ir.top));
    if (ix > 1 && iy > 1) {
      errors.push(`#map-stage and #inspector overlap on mobile by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
    }
    for (const sel of ['[data-action="close-inspector"]', '.vn-archive-toggle']) {
      const el = document.querySelector(sel);
      if (!el) {
        errors.push(`Missing mobile inspector control: ${sel}`);
      } else {
        const cr = el.getBoundingClientRect();
        if (cr.height < 43.5) {
          errors.push(`Mobile control ${sel} height too small: ${cr.height.toFixed(1)}px (< 44px)`);
        }
      }
    }
    return errors;
  });

  if (mobileInspCheck.length > 0) {
    throw new Error(`Mobile VN Inspector failures at ${vpTag}:\n  ` + mobileInspCheck.join('\n  '));
  }
  await closeInspectorIfOpen(cdp, vpTag);

  // 4. Verify Castle, Hogsmeade, and Routes on mobile 390x844 (#svg-viewport >= 300x250, body.scrollWidth <= 390, control heights >= 44)
  await switchRegionView(cdp, 'castle', vpTag);
  await assertMobileViewLayout('castle', ['.return-overview-btn', '.sub-btn', '.floor-tab']);

  await switchRegionView(cdp, 'hogsmeade', vpTag);
  await assertMobileViewLayout('hogsmeade', ['.return-overview-btn', '.sub-btn']);

  await switchRegionView(cdp, 'routes', vpTag);
  await assertMobileViewLayout('routes', ['.return-overview-btn', '.route-pill-btn']);

  console.log(
    `  [${vpTag}] mobile OK across all 5 views (bodyScroll=${groundsRes.bodyScroll}/${groundsRes.innerW}, #svg-viewport=${groundsRes.rect.width}x${groundsRes.rect.height}, controls >=44px, VN Inspector in-flow stack OK)`
  );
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
    await sleep(360);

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
      'overview-world-atlas.png',
      'portal-grounds-vignette.png',
      'portal-castle-vignette.png',
      'portal-hogsmeade-vignette.png',
      'portal-routes-vignette.png',
      'hogsmeade-street-map.png',
      'vn-chronicler-crest.png',
      'scene-forbidden-corridor.png',
      'scene-hogsmeade-taverns.png',
      'scene-astronomical-bridge.png',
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

    console.log('CDP AUDIT PASSED: all 44 PNGs HTTP 200, zero console/network/external errors, all overview/region/VN/motion/mobile checks clean.');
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
