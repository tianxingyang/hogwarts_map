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
const captureScreenshotDir = process.env.CAPTURE_SCREENSHOT_DIR
  ? path.resolve(process.env.CAPTURE_SCREENSHOT_DIR)
  : null;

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
if (captureScreenshotDir) {
  fs.mkdirSync(captureScreenshotDir, { recursive: true });
}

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
    // The castle model needs WebGL, which headless Chromium only offers in software on request.
    '--enable-unsafe-swiftshader',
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
    // Native buttons need the keypress generated by the carriage return.
    text: key === 'Enter' ? '\r' : '',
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
      const spatialStage = stage ? stage.querySelector('#castle-spatial-stage') : null;
      const svgs = stage
        ? Array.from(stage.querySelectorAll('svg:not(.svg-ghost-exit)')).filter((el) => {
            const cs = getComputedStyle(el);
            return cs.display !== 'none' && cs.visibility !== 'hidden';
          })
        : [];
      const activeTarget = spatialStage || svgs[svgs.length - 1] || null;
      const svgOpacity = activeTarget ? parseFloat(getComputedStyle(activeTarget).opacity) : 0;
      const svgSettled = Boolean(activeTarget && svgOpacity >= 0.99);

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

    // Forbidden R3 dialogue / story-flow UI guard
    const dialogueNodes = document.querySelectorAll('.dialogue-box, .dialogue-choices, [data-dialogue]');
    if (dialogueNodes.length > 0) {
      errors.push(`[${label}] Found ${dialogueNodes.length} forbidden dialogue/story flow element(s) (R3)`);
    }

    const spatialStage = stage.querySelector('#castle-spatial-stage');
    const tourBar = document.querySelector('#tour-bar');
    const tourBarVisible = Boolean(
      tourBar && !tourBar.classList.contains('hidden') && getComputedStyle(tourBar).display !== 'none'
    );

    if (spatialStage) {
      if (zoomBar && getComputedStyle(zoomBar).display !== 'none') {
        errors.push(
          `[${label}] .zoom-bar must have computed display === 'none' in castle spatial view (got "${getComputedStyle(zoomBar).display}")`
        );
      }

      const svgViewport = document.querySelector('#svg-viewport');
      const vpRect = svgViewport ? svgViewport.getBoundingClientRect() : null;
      const spine = document.querySelector('#castle-floor-spine');
      const hud = document.querySelector('#castle-floor-hud');

      if (!spine || spine.classList.contains('hidden') || getComputedStyle(spine).display === 'none') {
        errors.push(`[${label}] #castle-floor-spine must be visible in castle spatial view`);
      } else if (vpRect) {
        const spRect = spine.getBoundingClientRect();
        if (spRect.width <= 0 || spRect.height <= 0) {
          errors.push(`[${label}] #castle-floor-spine has zero size`);
        }
        const ix = Math.max(0, Math.min(spRect.right, vpRect.right) - Math.max(spRect.left, vpRect.left));
        const iy = Math.max(0, Math.min(spRect.bottom, vpRect.bottom) - Math.max(spRect.top, vpRect.top));
        if (ix > 2 && iy > 2) {
          errors.push(`[${label}] #castle-floor-spine overlaps #svg-viewport by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
        }
      }

      const hudVisible = Boolean(hud && !hud.classList.contains('hidden') && getComputedStyle(hud).display !== 'none');
      if (tourBarVisible) {
        if (hudVisible) {
          errors.push(`[${label}] #castle-floor-hud must be hidden when #tour-bar is active`);
        }
      } else {
        if (!hudVisible) {
          errors.push(`[${label}] #castle-floor-hud must be visible in castle view when tour is inactive`);
        } else if (vpRect) {
          const hRect = hud.getBoundingClientRect();
          if (hRect.width <= 0 || hRect.height <= 0) {
            errors.push(`[${label}] #castle-floor-hud has zero size`);
          }
          const ix = Math.max(0, Math.min(hRect.right, vpRect.right) - Math.max(hRect.left, vpRect.left));
          const iy = Math.max(0, Math.min(hRect.bottom, vpRect.bottom) - Math.max(hRect.top, vpRect.top));
          if (ix > 2 && iy > 2) {
            errors.push(`[${label}] #castle-floor-hud overlaps #svg-viewport by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
          }
        }
      }
    }

    // Active visible SVG(s) inside #map-stage
    const svgs = Array.from(stage.querySelectorAll('svg:not(.svg-ghost-exit)')).filter((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 12 && r.height > 12 && cs.display !== 'none' && cs.visibility !== 'hidden';
    });
    if (!spatialStage && svgs.length === 0) {
      errors.push(`[${label}] No visible <svg> inside #map-stage`);
      return { errors, textCount: 0 };
    }
    const svgsToAudit = spatialStage ? svgs : [svgs[svgs.length - 1]];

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
    for (const svg of svgsToAudit) {
      const svgRect = svg.getBoundingClientRect();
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
    const spatialStage = document.querySelector('#map-stage #castle-spatial-stage');
    if (spatialStage) {
      const svgs = Array.from(spatialStage.querySelectorAll('svg'));
      if (svgs.length === 0) {
        errors.push(`[${label}] Expected architectural <svg> elements inside #castle-spatial-stage`);
      }
      const polylines = spatialStage.querySelectorAll('polyline');
      if (polylines.length > 0) {
        errors.push(`[${label}] Found ${polylines.length} rigid <polyline> element(s) inside #castle-spatial-stage`);
      }
      const paths = Array.from(spatialStage.querySelectorAll('path'));
      const bezierCount = paths.filter((p) => /[CQcq]/.test(p.getAttribute('d') || '')).length;
      const portalCount = spatialStage.querySelectorAll('.castle-room-portal').length;
      return {
        errors,
        silhouetteCount: portalCount,
        bezierCount,
      };
    }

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
    ['#svg-pan-layer > svg, #castle-spatial-stage', '.svg-ghost-exit', '#stage-subbar'],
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
    ['#svg-pan-layer > svg, #castle-spatial-stage', '.svg-ghost-exit', '#stage-subbar'],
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
  const canonical = submode === 'floorplan' ? 'corridor' : submode;
  const ok = await evalFn(cdp, (mode) => {
    const byAttr =
      document.querySelector(`[data-submode="${mode}"]`) ||
      document.querySelector(`[data-mode="${mode}"]`) ||
      document.querySelector(`[data-castle-mode="${mode}"]`);
    if (byAttr && byAttr.matches('button, [role="tab"]')) {
      byAttr.click();
      return true;
    }
    const kws = mode === 'elevation' ? ['全堡立体分层', '立体纵览', '纵览'] : ['逐层走廊漫游', '走廊漫游', '分层平面'];
    const btn = Array.from(document.querySelectorAll('button, [role="tab"]')).find((el) =>
      kws.some((k) => el.textContent.includes(k))
    );
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }, canonical);
  if (!ok) throw new Error(`Could not switch castle submode to "${canonical}"`);
  await sleep(240);
}

async function selectFloor(cdp, floorId) {
  const ok = await evalFn(cdp, (fid) => {
    const bySpine = document.querySelector(`#castle-floor-spine button[data-floor="${fid}"]`);
    if (bySpine) {
      bySpine.click();
      return true;
    }
    const byBtn = document.querySelector(`button[data-floor="${fid}"], [role="tab"][data-floor="${fid}"]`);
    if (byBtn) {
      byBtn.click();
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
  if (!ok) throw new Error(`Could not find castle floor button "${floorId}"`);
  await sleep(220);
}

async function auditCastleCorridorGeometry(cdp, contextLabel, { isMobile = false, requireStaggered = false } = {}) {
  const res = await evalFn(cdp, (label, mobile, checkStagger) => {
    const errors = [];
    const stage = document.querySelector('#castle-spatial-stage');
    if (!stage) {
      return { errors: [`[${label}] Missing #castle-spatial-stage`] };
    }
    const mode = stage.getAttribute('data-castle-mode');
    if (mode !== 'corridor') {
      return { errors: [`[${label}] Expected data-castle-mode="corridor", got "${mode}"`] };
    }
    const activeFloor = stage.getAttribute('data-active-floor') || '';
    if (!stage.querySelector('[data-floor-layer="active"]')) {
      errors.push(`[${label}] Missing [data-floor-layer="active"]`);
    }
    if (activeFloor !== 'towers' && !stage.querySelector('[data-floor-layer="above"]')) {
      errors.push(`[${label}] Missing [data-floor-layer="above"] on floor "${activeFloor}"`);
    }
    if (activeFloor !== 'deep' && !stage.querySelector('[data-floor-layer="below"]')) {
      errors.push(`[${label}] Missing [data-floor-layer="below"] on floor "${activeFloor}"`);
    }
    if (activeFloor === 'towers' && document.querySelector('[data-action="step-floor-up"]')) {
      errors.push(`[${label}] [data-action="step-floor-up"] must be omitted on top floor "towers"`);
    }
    if (activeFloor === 'deep' && document.querySelector('[data-action="step-floor-down"]')) {
      errors.push(`[${label}] [data-action="step-floor-down"] must be omitted on bottom floor "deep"`);
    }

    const spineActive = document.querySelector(`#castle-floor-spine [data-floor="${activeFloor}"]`);
    if (!spineActive || !spineActive.classList.contains('active') || spineActive.getAttribute('aria-current') !== 'true') {
      errors.push(`[${label}] #castle-floor-spine [data-floor="${activeFloor}"] must have .active and aria-current="true"`);
    }

    const axis = document.querySelector('#castle-corridor-axis');
    if (!axis) {
      errors.push(`[${label}] Missing #castle-corridor-axis`);
      return { errors };
    }
    const axisRect = axis.getBoundingClientRect();
    const axisCenter = axisRect.left + axisRect.width / 2;

    const stairSys = stage.querySelector('.moving-staircase-system');
    if (!stairSys) {
      errors.push(`[${label}] Missing .moving-staircase-system`);
    }
    const stairRect = stairSys ? stairSys.getBoundingClientRect() : null;
    if (stairRect && (stairRect.width <= 10 || stairRect.height <= 10)) {
      errors.push(`[${label}] .moving-staircase-system collapsed: ${stairRect.width.toFixed(1)}x${stairRect.height.toFixed(1)}`);
    }

    const spineRect = document.querySelector('#castle-floor-spine')?.getBoundingClientRect() || null;
    const hudEl = document.querySelector('#castle-floor-hud');
    const hudVisible = Boolean(hudEl && !hudEl.classList.contains('hidden') && getComputedStyle(hudEl).display !== 'none');
    const hudRect = hudVisible ? hudEl.getBoundingClientRect() : null;

    const portals = Array.from(stage.querySelectorAll('.castle-room-portal')).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.getAttribute('data-location-id') || '',
        wing: el.getAttribute('data-wing') || '',
        depthTier: Number(el.getAttribute('data-depth-tier') ?? 0),
        zLayer: Number(el.getAttribute('data-z-layer') ?? 0),
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
      };
    });

    const leftPortals = portals.filter((p) => p.wing === 'left');
    const rightPortals = portals.filter((p) => p.wing === 'right');
    if (leftPortals.length === 0 || rightPortals.length === 0) {
      errors.push(`[${label}] Expected both left and right wing portals on ${activeFloor}, got left=${leftPortals.length}, right=${rightPortals.length}`);
    }

    // Horizontal left/right distribution around corridor axis
    if (!mobile && axisRect.width > 20) {
      for (const lp of leftPortals) {
        if (lp.cx >= axisCenter) {
          errors.push(`[${label}] Left-wing portal "${lp.id}" center (${lp.cx.toFixed(1)}) is not left of corridor axis (${axisCenter.toFixed(1)})`);
        }
      }
      for (const rp of rightPortals) {
        if (rp.cx <= axisCenter) {
          errors.push(`[${label}] Right-wing portal "${rp.id}" center (${rp.cx.toFixed(1)}) is not right of corridor axis (${axisCenter.toFixed(1)})`);
        }
      }
    } else if (leftPortals.length > 0 && rightPortals.length > 0) {
      const avgLeftX = leftPortals.reduce((s, p) => s + p.cx, 0) / leftPortals.length;
      const avgRightX = rightPortals.reduce((s, p) => s + p.cx, 0) / rightPortals.length;
      if (avgLeftX >= avgRightX) {
        errors.push(`[${label}] Mobile left portals avgX (${avgLeftX.toFixed(1)}) must be left of right portals avgX (${avgRightX.toFixed(1)})`);
      }
    }

    // Staggered depth & vertical distribution on multi-room floors (not a flat 1-row equal-width grid)
    if (checkStagger && portals.length >= 4) {
      const sidePortals = [...leftPortals, ...rightPortals];
      const distinctTops = new Set(sidePortals.map((p) => Math.round(p.top / 4)));
      const distinctDepthTiers = new Set(sidePortals.map((p) => p.depthTier));
      const distinctWidths = new Set(sidePortals.map((p) => Math.round(p.width / 4)));
      const distinctXCenters = new Set(sidePortals.map((p) => Math.round(p.cx / 4)));
      if (distinctTops.size < 2) {
        errors.push(`[${label}] Expected staggered vertical distribution (>= 2 distinct top rows), got ${distinctTops.size}`);
      }
      if (distinctDepthTiers.size < 2) {
        errors.push(`[${label}] Expected >= 2 distinct depthTier layers on multi-room floor "${activeFloor}"`);
      }
      if (!mobile && distinctWidths.size < 2 && distinctXCenters.size < 3) {
        errors.push(`[${label}] Rooms appear as flat equal-width aligned columns (widths=${distinctWidths.size}, xCenters=${distinctXCenters.size})`);
      }
    }

    // Pairwise bounding-box overlap checks across portals, staircase, spine, and HUD
    const boxOverlap = (a, b) => {
      const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { ix, iy };
    };

    for (let i = 0; i < portals.length; i++) {
      const a = portals[i];
      if (a.left < -1 || a.right > window.innerWidth + 1) {
        errors.push(`[${label}] Portal "${a.id}" clips horizontally outside viewport: [${a.left.toFixed(1)}, ${a.right.toFixed(1)}] vs [0, ${window.innerWidth}]`);
      }
      for (let j = i + 1; j < portals.length; j++) {
        const b = portals[j];
        const { ix, iy } = boxOverlap(a, b);
        if (ix > 1.5 && iy > 1.5) {
          errors.push(`[${label}] Room portals overlap (${ix.toFixed(1)}x${iy.toFixed(1)}px): "${a.id}" <-> "${b.id}"`);
        }
      }
      if (stairRect) {
        const { ix, iy } = boxOverlap(a, stairRect);
        if (ix > 1.5 && iy > 1.5) {
          errors.push(`[${label}] Room portal "${a.id}" overlaps .moving-staircase-system by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
        }
      }
      if (spineRect) {
        const { ix, iy } = boxOverlap(a, spineRect);
        if (ix > 1.5 && iy > 1.5) {
          errors.push(`[${label}] Room portal "${a.id}" overlaps #castle-floor-spine by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
        }
      }
      if (hudRect) {
        const { ix, iy } = boxOverlap(a, hudRect);
        if (ix > 1.5 && iy > 1.5) {
          errors.push(`[${label}] Room portal "${a.id}" overlaps #castle-floor-hud by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
        }
      }
    }

    if (stairRect && spineRect) {
      const { ix, iy } = boxOverlap(stairRect, spineRect);
      if (ix > 1.5 && iy > 1.5) {
        errors.push(`[${label}] .moving-staircase-system overlaps #castle-floor-spine by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
      }
    }
    if (stairRect && hudRect) {
      const { ix, iy } = boxOverlap(stairRect, hudRect);
      if (ix > 1.5 && iy > 1.5) {
        errors.push(`[${label}] .moving-staircase-system overlaps #castle-floor-hud by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
      }
    }

    // Check portal text truncation / clipping
    for (const textEl of stage.querySelectorAll('.castle-room-portal .portal-title, .castle-room-portal .portal-subtitle')) {
      const cs = getComputedStyle(textEl);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if ((cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis') && textEl.scrollWidth > textEl.clientWidth + 2) {
        errors.push(`[${label}] Text truncated inside portal: "${textEl.textContent?.trim()}" (scrollWidth=${textEl.scrollWidth} > clientWidth=${textEl.clientWidth})`);
      }
    }

    return {
      errors,
      activeFloor,
      portalCount: portals.length,
      leftCount: leftPortals.length,
      rightCount: rightPortals.length,
    };
  }, contextLabel, isMobile, requireStaggered);

  if (res.errors.length > 0) {
    throw new Error(`Castle corridor spatial audit failed (${contextLabel}):\n  ` + res.errors.join('\n  '));
  }
  return res;
}

async function auditCastleElevationGeometry(cdp, contextLabel) {
  const res = await evalFn(cdp, (label) => {
    const errors = [];
    const stage = document.querySelector('#castle-spatial-stage');
    if (!stage || stage.getAttribute('data-castle-mode') !== 'elevation') {
      return { errors: [`[${label}] Expected #castle-spatial-stage[data-castle-mode="elevation"]`] };
    }
    const expectedFloors = ['towers', '8f', '7f', '6f', '5f', '4f', '3f', '2f', '1f', 'dungeon', 'deep'];
    const strata = Array.from(stage.querySelectorAll('[data-floor-layer]'));
    const strataIds = strata.map((s) => s.getAttribute('data-floor-layer'));
    for (const fid of expectedFloors) {
      if (!strataIds.includes(fid)) {
        errors.push(`[${label}] Elevation mode missing stratum [data-floor-layer="${fid}"]`);
      }
    }
    for (const s of strata) {
      const fid = s.getAttribute('data-floor-layer');
      const leftW = s.querySelector('[data-wing="left"]');
      const rightW = s.querySelector('[data-wing="right"]');
      const stair = s.querySelector('[data-staircase-id]');
      if (!leftW || !rightW) {
        errors.push(`[${label}] Elevation stratum "${fid}" missing left/right wing containers`);
      }
      if (!stair) {
        errors.push(`[${label}] Elevation stratum "${fid}" missing [data-staircase-id] staircase connector`);
      }
    }

    const portals = Array.from(stage.querySelectorAll('.castle-room-portal')).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.getAttribute('data-location-id') || '',
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
      };
    });
    for (let i = 0; i < portals.length; i++) {
      const a = portals[i];
      if (a.left < -1 || a.right > window.innerWidth + 1) {
        errors.push(`[${label}] Elevation portal "${a.id}" clips horizontally outside viewport`);
      }
      for (let j = i + 1; j < portals.length; j++) {
        const b = portals[j];
        const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (ix > 1.5 && iy > 1.5) {
          errors.push(`[${label}] Elevation portals overlap (${ix.toFixed(1)}x${iy.toFixed(1)}px): "${a.id}" <-> "${b.id}"`);
        }
      }
    }

    return { errors, strataCount: strata.length, portalCount: portals.length };
  }, contextLabel);

  if (res.errors.length > 0) {
    throw new Error(`Castle elevation audit failed (${contextLabel}):\n  ` + res.errors.join('\n  '));
  }
  return res;
}

async function readStaircaseState(cdp) {
  return evalJs(cdp, () => {
    const sys = document.querySelector('#castle-spatial-stage .moving-staircase-system');
    const flight = sys?.querySelector('.moving-staircase-flight');
    if (!sys) return null;
    const badgeEl = sys.querySelector('[data-stair-field="toFloorBadge"], .moving-staircase-svg text');
    const flightCs = flight ? getComputedStyle(flight) : null;
    return {
      id: sys.getAttribute('data-staircase-id') || '',
      fromFloor: sys.getAttribute('data-from-floor') || '',
      toFloor: sys.getAttribute('data-to-floor') || '',
      angle: sys.getAttribute('data-angle') || '',
      stairState: sys.getAttribute('data-stair-state') || '',
      toFloorBadge: badgeEl ? badgeEl.textContent.trim() : '',
      computedTransform: flightCs ? flightCs.transform : '',
      transitionDuration: flightCs ? flightCs.transitionDuration : '',
      inlineTransform: flight ? flight.style.transform : '',
    };
  });
}

function expectedBadgeForFloor(floorId) {
  const map = {
    deep: '深处',
    dungeon: '地下',
    '1f': '1F',
    '2f': '2F',
    '3f': '3F',
    '4f': '4F',
    '5f': '5F',
    '6f': '6F',
    '7f': '7F',
    '8f': '8F',
    towers: '塔楼',
  };
  return map[floorId] || String(floorId || '').toUpperCase();
}

async function auditMovingStaircaseDynamics(cdp, vpTag, { isPrimaryDesktop = false } = {}) {
  await setCastleSubmode(cdp, 'corridor');
  await selectFloor(cdp, '1f');
  await waitForSettle(cdp, `${vpTag}/stair-1f-ready`);

  // Move pointer away from staircase & blur so autonomous timer is unpaused
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 8, y: 8 });
  await evalJs(cdp, () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });

  const initial = await readStaircaseState(cdp);
  if (!initial || !initial.id || initial.fromFloor !== '1f' || !initial.toFloor || !initial.angle) {
    throw new Error(`[${vpTag}] Invalid initial moving staircase state on 1f: ${JSON.stringify(initial)}`);
  }
  if (!['connected', 'swinging'].includes(initial.stairState)) {
    throw new Error(`[${vpTag}] Unexpected data-stair-state="${initial.stairState}"`);
  }
  const expectedInitBadge = expectedBadgeForFloor(initial.toFloor);
  if (initial.toFloorBadge !== expectedInitBadge) {
    throw new Error(
      `[${vpTag}] Initial SVG [data-stair-field="toFloorBadge"] "${initial.toFloorBadge}" !== "${expectedInitBadge}"`
    );
  }

  if (isPrimaryDesktop && captureScreenshotDir) {
    await capturePng(cdp, path.join(captureScreenshotDir, 'castle_1f_corridor_1440.png'));
  }

  // 1. Autonomous time mutation (poll up to 5.5s for --t-ink-flow 1800ms / --t-stair-cycle 4200ms)
  let autoMutated = null;
  const autoDeadline = Date.now() + 5500;
  while (Date.now() < autoDeadline) {
    await sleep(250);
    const cur = await readStaircaseState(cdp);
    if (
      cur &&
      (cur.angle !== initial.angle ||
        cur.toFloor !== initial.toFloor ||
        cur.computedTransform !== initial.computedTransform)
    ) {
      autoMutated = cur;
      break;
    }
  }
  if (!autoMutated) {
    throw new Error(
      `[${vpTag}] Moving staircase did not autonomously mutate within 5.5s (initial=${JSON.stringify(initial)})`
    );
  }
  await sleep(750);

  // 2. Interactive state mutation via [data-action="shift-staircase"]
  const beforeShift = await readStaircaseState(cdp);
  const shiftClicked = await evalJs(cdp, () => {
    const btn = document.querySelector('[data-action="shift-staircase"]');
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!shiftClicked) throw new Error(`[${vpTag}] Missing [data-action="shift-staircase"] button`);
  await sleep(120);
  const afterShift = await readStaircaseState(cdp);
  if (
    !afterShift ||
    (afterShift.angle === beforeShift.angle && afterShift.toFloor === beforeShift.toFloor)
  ) {
    throw new Error(
      `[${vpTag}] Clicking [data-action="shift-staircase"] did not mutate staircase state: before=${JSON.stringify(beforeShift)}, after=${JSON.stringify(afterShift)}`
    );
  }
  const expectedShiftedBadge = expectedBadgeForFloor(afterShift.toFloor);
  if (afterShift.toFloorBadge !== expectedShiftedBadge) {
    throw new Error(
      `[${vpTag}] SVG [data-stair-field="toFloorBadge"] frozen or mismatched after shift-staircase: got "${afterShift.toFloorBadge}", expected "${expectedShiftedBadge}"`
    );
  }
  if (afterShift.toFloor !== beforeShift.toFloor && afterShift.toFloorBadge === beforeShift.toFloorBadge) {
    throw new Error(
      `[${vpTag}] SVG [data-stair-field="toFloorBadge"] did not change when destination floor changed (${beforeShift.toFloor} -> ${afterShift.toFloor})`
    );
  }
  await sleep(800);
  if (isPrimaryDesktop && captureScreenshotDir) {
    await capturePng(cdp, path.join(captureScreenshotDir, 'castle_1f_shifted_stair_1440.png'));
  }

  // Rapid mid-swing double-click guard: must settle cleanly back to connected
  await evalJs(cdp, () => document.querySelector('[data-action="shift-staircase"]')?.click());
  await sleep(80);
  await evalJs(cdp, () => document.querySelector('[data-action="shift-staircase"]')?.click());
  await sleep(900);
  const afterRapid = await readStaircaseState(cdp);
  if (!afterRapid || afterRapid.stairState !== 'connected') {
    throw new Error(`[${vpTag}] Rapid mid-swing double-click left staircase stuck in "${afterRapid?.stairState}"`);
  }

  // 3. Staircase traversal via keyboard focus + Enter on [data-action="traverse-staircase"] (must not drop focus to BODY)
  const expectedFloor = afterRapid.toFloor;
  const focusedTrav = await evalJs(cdp, () => {
    const btn = document.querySelector('#castle-spatial-stage .moving-staircase-flight[data-action="traverse-staircase"]');
    if (!btn) return false;
    btn.focus();
    return document.activeElement === btn;
  });
  if (!focusedTrav) throw new Error(`[${vpTag}] Could not focus .moving-staircase-flight[data-action="traverse-staircase"]`);
  await sendKey(cdp, 'Enter', 'Enter', 13);
  await waitForSettle(cdp, `${vpTag}/traverse-staircase`);
  const postTraverse = await evalJs(cdp, () => ({
    floor: document.querySelector('#castle-spatial-stage')?.getAttribute('data-active-floor') || '',
    activeTag: document.activeElement?.tagName || '',
    activeId: document.activeElement?.id || '',
    activeClass: document.activeElement?.className || '',
  }));
  if (postTraverse.floor !== expectedFloor) {
    throw new Error(`[${vpTag}] Traverse staircase expected floor "${expectedFloor}", landed on "${postTraverse.floor}"`);
  }
  if (!postTraverse.activeTag || postTraverse.activeTag === 'BODY' || postTraverse.activeTag === 'HTML') {
    throw new Error(`[${vpTag}] Keyboard traverse-staircase dropped document.activeElement to ${postTraverse.activeTag}`);
  }

  // 4. Live prefers-reduced-motion toggle stops autonomous staircase cycle, removes transition duration, preserves static rotate transform, and keeps shift-staircase working
  await selectFloor(cdp, '1f');
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  try {
    await sleep(160);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 8, y: 8 });
    const rmInit = await readStaircaseState(cdp);
    const rmDur = parseFloat(rmInit.transitionDuration || '0');
    if (Number.isFinite(rmDur) && rmDur > 0.001) {
      throw new Error(
        `[${vpTag}] Expected .moving-staircase-flight transitionDuration=0s under prefers-reduced-motion: reduce, got "${rmInit.transitionDuration}"`
      );
    }
    if (Number(rmInit.angle) !== 0 && (!rmInit.computedTransform || rmInit.computedTransform === 'none')) {
      throw new Error(
        `[${vpTag}] Expected non-"none" static computedTransform for angle=${rmInit.angle} under prefers-reduced-motion: reduce, got "${rmInit.computedTransform}"`
      );
    }
    await sleep(2400);
    const rmAfterWait = await readStaircaseState(cdp);
    if (
      rmAfterWait.angle !== rmInit.angle ||
      rmAfterWait.toFloor !== rmInit.toFloor
    ) {
      throw new Error(
        `[${vpTag}] Autonomous staircase cycle kept mutating under prefers-reduced-motion: reduce (${JSON.stringify(rmInit)} -> ${JSON.stringify(rmAfterWait)})`
      );
    }
    await evalJs(cdp, () => document.querySelector('[data-action="shift-staircase"]')?.click());
    await sleep(100);
    const rmShifted = await readStaircaseState(cdp);
    if (rmShifted.angle === rmInit.angle && rmShifted.toFloor === rmInit.toFloor) {
      throw new Error(`[${vpTag}] [data-action="shift-staircase"] failed under prefers-reduced-motion: reduce`);
    }
    if (Number(rmShifted.angle) !== 0 && (!rmShifted.computedTransform || rmShifted.computedTransform === 'none')) {
      throw new Error(
        `[${vpTag}] Expected non-"none" static computedTransform after shift under reduced-motion (angle=${rmShifted.angle}), got "${rmShifted.computedTransform}"`
      );
    }
    const expectedRmBadge = expectedBadgeForFloor(rmShifted.toFloor);
    if (rmShifted.toFloorBadge !== expectedRmBadge) {
      throw new Error(
        `[${vpTag}] SVG [data-stair-field="toFloorBadge"] mismatch under reduced-motion: got "${rmShifted.toFloorBadge}", expected "${expectedRmBadge}"`
      );
    }
    const labelsVisible = await evalJs(cdp, () => {
      const titles = Array.from(document.querySelectorAll('#castle-spatial-stage .portal-title'));
      return titles.length > 0 && titles.every((el) => {
        const cs = getComputedStyle(el);
        return cs.visibility !== 'hidden' && parseFloat(cs.opacity) >= 0.99;
      });
    });
    if (!labelsVisible) {
      throw new Error(`[${vpTag}] Room labels hidden under prefers-reduced-motion: reduce`);
    }
  } finally {
    await cdp.send('Emulation.setEmulatedMedia', { features: [] });
    await sleep(120);
  }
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

  // 4. Castle 3D Layered Spatial Corridor + Moving Staircases + Elevation Cutaway + All 11 Floors
  await switchRegionView(cdp, 'castle', vpTag);
  await auditMovingStaircaseDynamics(cdp, vpTag, { isPrimaryDesktop });

  // Walk all 11 floors (towers down to deep) in corridor mode + verify staggered geometry & zero overlap
  const floorsTopDown = ['towers', '8f', '7f', '6f', '5f', '4f', '3f', '2f', '1f', 'dungeon', 'deep'];
  const multiRoomFloors = new Set(['1f', '2f', '4f', '5f', '8f', 'towers']);
  let crossRefTested = false;
  for (const fid of floorsTopDown) {
    await selectFloor(cdp, fid);
    const cnt = await auditGeometry(cdp, `${vpTag}/castle-${fid}`);
    const corr = await auditCastleCorridorGeometry(cdp, `${vpTag}/castle-${fid}`, {
      isMobile: false,
      requireStaggered: multiRoomFloors.has(fid),
    });
    await auditImages(cdp, `${vpTag}/castle-${fid}`);
    await auditInkGeometry(cdp, `${vpTag}/castle-${fid}`);
    console.log(
      `  [${vpTag}] castle floor ${fid} OK (${corr.leftCount}L/${corr.rightCount}R rooms, ${cnt} SVG labels)`
    );

    if (isPrimaryDesktop && fid === '1f') {
      await capturePng(cdp, path.join(screenshotDir, 'castle_1f.png'));
    }

    if (!crossRefTested) {
      const portalResult = await evalJs(cdp, () => {
        const portal = document.querySelector(
          '#castle-spatial-stage [data-crossref-floor], #castle-spatial-stage .crossref-node'
        );
        if (!portal) return null;
        const targetFloor = portal.getAttribute('data-crossref-floor') || 'portal';
        portal.click();
        return targetFloor;
      });
      if (portalResult) {
        await sleep(260);
        crossRefTested = true;
        console.log(`  [${vpTag}] crossRefs portal clicked on ${fid} -> ${portalResult}`);
        await auditGeometry(cdp, `${vpTag}/after-crossref-${portalResult}`);
        await closeInspectorIfOpen(cdp, vpTag);
      }
    }
  }
  if (!crossRefTested) {
    throw new Error(`[${vpTag}] No clickable [data-crossref-floor] portal found across castle floors`);
  }

  // Test step-floor-up (deep -> dungeon) & step-floor-down (dungeon -> deep)
  await selectFloor(cdp, 'deep');
  await evalJs(cdp, () => document.querySelector('[data-action="step-floor-up"]')?.click());
  await waitForSettle(cdp, `${vpTag}/step-floor-up`);
  const afterStepUp = await evalJs(cdp, () => document.querySelector('#castle-spatial-stage')?.getAttribute('data-active-floor'));
  if (afterStepUp !== 'dungeon') {
    throw new Error(`[${vpTag}] [data-action="step-floor-up"] from deep expected "dungeon", got "${afterStepUp}"`);
  }
  await evalJs(cdp, () => document.querySelector('[data-action="step-floor-down"]')?.click());
  await waitForSettle(cdp, `${vpTag}/step-floor-down`);
  const afterStepDown = await evalJs(cdp, () => document.querySelector('#castle-spatial-stage')?.getAttribute('data-active-floor'));
  if (afterStepDown !== 'deep') {
    throw new Error(`[${vpTag}] [data-action="step-floor-down"] from dungeon expected "deep", got "${afterStepDown}"`);
  }

  // Mode B (elevation): verify all 11 strata, left/right wings, staircase connectors, zero overlap, then drill back into corridor
  await setCastleSubmode(cdp, 'elevation');
  const elevTextCount = await auditGeometry(cdp, `${vpTag}/castle-elevation`);
  const elevAudit = await auditCastleElevationGeometry(cdp, `${vpTag}/castle-elevation`);
  await auditImages(cdp, `${vpTag}/castle-elevation`);
  const elevInk = await auditInkGeometry(cdp, `${vpTag}/castle-elevation`);
  console.log(
    `  [${vpTag}] castle elevation OK (${elevAudit.strataCount} strata, ${elevAudit.portalCount} rooms, ${elevTextCount} SVG labels, ${elevInk.silhouetteCount} portals)`
  );
  if (isPrimaryDesktop) {
    await capturePng(cdp, path.join(screenshotDir, 'castle_elevation.png'));
    if (captureScreenshotDir) {
      await capturePng(cdp, path.join(captureScreenshotDir, 'castle_elevation_1440.png'));
    }
  }

  // Verify room selection in elevation mode preserves #castle-spatial-stage scrollTop (does not jump back to 0)
  const elevScrollSetup = await evalJs(cdp, () => {
    const stage = document.querySelector('#castle-spatial-stage');
    if (!stage) return { ok: false, reason: 'missing #castle-spatial-stage' };
    stage.scrollTop = 280;
    const scrollBefore = stage.scrollTop;
    const room =
      stage.querySelector('[data-floor-layer="dungeon"] .castle-room-portal[data-location-id="potions-classroom"]') ||
      stage.querySelector('[data-floor-layer="1f"] .castle-room-portal[data-location-id="great-hall"]');
    if (!room) return { ok: false, reason: 'missing lower-stratum room portal in elevation' };
    return {
      ok: true,
      scrollBefore,
      maxScroll: stage.scrollHeight - stage.clientHeight,
      locId: room.getAttribute('data-location-id'),
    };
  });
  if (!elevScrollSetup.ok || elevScrollSetup.scrollBefore < 40) {
    throw new Error(`[${vpTag}] Elevation scroll setup failed: ${JSON.stringify(elevScrollSetup)}`);
  }
  await evalFn(cdp, (locId) => {
    document.querySelector(`#castle-spatial-stage .castle-room-portal[data-location-id="${locId}"]`)?.click();
  }, elevScrollSetup.locId);
  await waitForSettle(cdp, `${vpTag}/elev-room-select`, { expectInspectorOpen: true });
  const elevScrollAfter = await evalJs(cdp, () => {
    const stage = document.querySelector('#castle-spatial-stage');
    return {
      mode: stage?.getAttribute('data-castle-mode') || '',
      scrollTop: stage ? stage.scrollTop : -1,
    };
  });
  if (
    elevScrollAfter.mode !== 'elevation' ||
    elevScrollAfter.scrollTop < elevScrollSetup.scrollBefore - 12
  ) {
    throw new Error(
      `[${vpTag}] Room selection in elevation mode jumped scrollTop (before=${elevScrollSetup.scrollBefore}, after=${JSON.stringify(elevScrollAfter)})`
    );
  }
  await closeInspectorIfOpen(cdp, vpTag);

  // Click a floor header in elevation mode -> returns cleanly to corridor mode on that floor
  const drilledFromElev = await evalJs(cdp, () => {
    const hdr = document.querySelector('#castle-spatial-stage .elev-floor-header[data-floor="5f"]');
    if (!hdr) return false;
    hdr.click();
    return true;
  });
  if (!drilledFromElev) {
    throw new Error(`[${vpTag}] Missing .elev-floor-header[data-floor="5f"] in elevation mode`);
  }
  await waitForSettle(cdp, `${vpTag}/elev-drill-5f`);
  const postDrillState = await evalJs(cdp, () => {
    const st = document.querySelector('#castle-spatial-stage');
    return {
      mode: st?.getAttribute('data-castle-mode'),
      floor: st?.getAttribute('data-active-floor'),
    };
  });
  if (postDrillState.mode !== 'corridor' || postDrillState.floor !== '5f') {
    throw new Error(`[${vpTag}] Clicking floor in elevation mode did not return to corridor on 5f: ${JSON.stringify(postDrillState)}`);
  }

  // Click room portal -> opens #inspector with real content & zero overlap on both 1440x900 (5f) and 1024x768 (2f)
  const targetInspFloor = isPrimaryDesktop ? '5f' : '2f';
  const targetInspRoom = isPrimaryDesktop ? 'library' : 'dada-classroom';
  await selectFloor(cdp, targetInspFloor);
  await triggerAndMeasureTransition(
    cdp,
    (locId) => {
      const el = document.querySelector(`#castle-spatial-stage .castle-room-portal[data-location-id="${locId}"]`);
      if (!el) return false;
      el.click();
      return true;
    },
    [targetInspRoom],
    ['#inspector', '#inspector-content'],
    `${vpTag}/castle-${targetInspFloor}-inspector`,
    { expectInspectorOpen: true }
  );
  await auditGeometry(cdp, `${vpTag}/castle-${targetInspFloor}+inspector`);
  await auditImages(cdp, `${vpTag}/castle-${targetInspFloor}+inspector`);
  const castleInspText = await evalJs(cdp, () => document.querySelector('#inspector')?.textContent?.trim() || '');
  if (!castleInspText) {
    throw new Error(`[${vpTag}] #inspector empty after clicking castle room "${targetInspRoom}"`);
  }
  if (captureScreenshotDir) {
    const shotName = isPrimaryDesktop ? 'castle_5f_inspector_1440.png' : 'castle_2f_1024_inspector.png';
    await capturePng(cdp, path.join(captureScreenshotDir, shotName));
  }
  await closeInspectorIfOpen(cdp, vpTag);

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
    const toggledFilterForTest = await evalJs(cdp, () => {
      let chip = document.querySelector('#filter-strip [data-cat="classroom"]');
      let toggled = false;
      if (!chip) {
        const toggle = document.querySelector('[data-action="toggle-filters"], [data-action="toggle-mobile-filters"]');
        if (toggle) {
          toggle.click();
          toggled = true;
        }
        chip = document.querySelector('#filter-strip [data-cat="classroom"]');
      }
      if (!chip) return { ok: false, toggled };
      chip.click();
      return { ok: true, toggled };
    });
    if (!toggledFilterForTest.ok) throw new Error(`[${vpTag}] Missing [data-cat="classroom"] filter chip in Castle`);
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
    if (toggledFilterForTest.toggled) {
      await evalJs(cdp, () => {
        const toggle = document.querySelector('[data-action="toggle-filters"][aria-expanded="true"]');
        toggle?.click();
      });
      await sleep(100);
    }
    const crossCleared = await evalJs(cdp, () => ({
      bannerHidden: document.querySelector('#empty-filter-banner')?.classList.contains('hidden') ?? false,
      allActive: document.querySelector('#filter-strip [data-cat="all"]')?.classList.contains('active') ?? false,
      dimmedCount: document.querySelectorAll('#map-stage .svg-node.dimmed').length,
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

    // Streamlined host-anchor search ("扫帚间" -> highlights host "entrance-hall" on 1f, Esc restores focus to host)
    const broomPicked = await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (!input) return false;
      input.value = '扫帚间';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    });
    if (!broomPicked) throw new Error(`[${vpTag}] Search input not found for streamlined host-anchor check`);
    await sleep(180);
    const broomHitClicked = await evalJs(cdp, () => {
      const hit = document.querySelector('#search-results [data-search-id], #search-results button, #search-results .search-item');
      if (!hit) return false;
      hit.click();
      return true;
    });
    if (!broomHitClicked) throw new Error(`[${vpTag}] Search "扫帚间" returned no clickable hit`);
    await waitForSettle(cdp, `${vpTag}/search-hit-broom`, { expectInspectorOpen: true });
    const broomHostCheck = await evalJs(cdp, () => ({
      inspText: document.querySelector('#inspector')?.textContent || '',
      activeFloor: document.querySelector('#castle-spatial-stage')?.getAttribute('data-active-floor') || '',
      hostSelected: Boolean(document.querySelector('#castle-spatial-stage [data-location-id="entrance-hall"].selected')),
    }));
    if (
      !broomHostCheck.inspText.includes('扫帚间') ||
      broomHostCheck.activeFloor !== '1f' ||
      !broomHostCheck.hostSelected
    ) {
      throw new Error(`[${vpTag}] Streamlined host-anchor search "扫帚间" failed: ${JSON.stringify(broomHostCheck)}`);
    }
    await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      document.querySelector('#inspector [data-action="close-inspector"]')?.focus();
    });
    await sendKey(cdp, 'Escape', 'Escape', 27);
    await waitForSettle(cdp, `${vpTag}/broom-esc-restore`, { expectInspectorOpen: false });
    const restoredHost = await evalJs(cdp, () => document.activeElement?.getAttribute('data-location-id') || '');
    if (restoredHost !== 'entrance-hall') {
      throw new Error(`[${vpTag}] Esc after streamlined "扫帚间" did not restore focus to host "entrance-hall" (got "${restoredHost}")`);
    }
    console.log(`  [${vpTag}] streamlined host-anchor search ("扫帚间" -> host "entrance-hall") OK`);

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
    await evalJs(cdp, () => {
      const select = document.querySelector('#tour-select');
      const options = select.querySelectorAll('option[value^="all-"]');
      if (options.length !== 103) throw Error('Incomplete atlas itinerary');
      select.value = 'all-85';
      select.dispatchEvent(new Event('change'));
    });
    await waitForSettle(cdp, `${vpTag}/tour-deep`, { expectInspectorOpen: true });
    await expectText(cdp, '#tour-step-badge', '86 / 103');
    await expectText(cdp, '#tour-title', '密室');
    const fullTour = await evalJs(cdp, () => Boolean(
      document.querySelector('#castle-spatial-stage[data-active-floor="deep"]') &&
      document.querySelector('#inspector .explore-stop[href$="place=chamber-of-secrets"]')
    ));
    if (!fullTour) throw Error('Complete itinerary lost the walk link or floor');
    await auditGeometry(cdp, `${vpTag}/tour-deep`);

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
  const toggledMobileOpen = await evalJs(cdp, () => {
    const fs = document.querySelector('#filter-strip');
    const isAlreadyOpen = Boolean(fs && getComputedStyle(fs).display !== 'none');
    if (isAlreadyOpen) return false;
    const btn = document.querySelector('[data-action="toggle-filters"], [data-action="toggle-mobile-filters"]');
    if (!btn) return false;
    btn.click();
    return true;
  });
  await sleep(120);
  await assertMobileViewLayout('grounds-filters', ['.filter-chip']);
  if (toggledMobileOpen) {
    await evalJs(cdp, () => document.querySelector('[data-action="toggle-filters"], [data-action="toggle-mobile-filters"]')?.click());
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

  // 4. Verify Castle (3D corridor + moving staircase + >=44px hit targets + inspector), Hogsmeade, and Routes on mobile 390x844
  await switchRegionView(cdp, 'castle', vpTag);
  await setCastleSubmode(cdp, 'corridor');
  await selectFloor(cdp, '1f');
  await assertMobileViewLayout('castle', [
    '.return-overview-btn',
    '.sub-btn',
    '#castle-floor-spine .spine-floor-btn',
    '.castle-room-portal',
    '.staircase-ctrl-btn',
    '.hud-stair-btn',
  ]);
  await auditGeometry(cdp, `${vpTag}/castle-1f`);
  await auditCastleCorridorGeometry(cdp, `${vpTag}/castle-1f`, { isMobile: true, requireStaggered: true });
  if (captureScreenshotDir) {
    await capturePng(cdp, path.join(captureScreenshotDir, 'castle_1f_390_mobile.png'));
  }

  await triggerAndMeasureTransition(
    cdp,
    () => {
      const el = document.querySelector('#castle-spatial-stage .castle-room-portal[data-location-id="great-hall"]');
      if (!el) return false;
      el.click();
      return true;
    },
    [],
    ['#inspector', '#inspector-content'],
    `${vpTag}/mobile-castle-inspector`,
    { expectInspectorOpen: true }
  );
  await auditGeometry(cdp, `${vpTag}/mobile-castle-1f+inspector`);
  await closeInspectorIfOpen(cdp, vpTag);

  await switchRegionView(cdp, 'hogsmeade', vpTag);
  await assertMobileViewLayout('hogsmeade', ['.return-overview-btn', '.sub-btn']);

  await switchRegionView(cdp, 'routes', vpTag);
  await assertMobileViewLayout('routes', ['.return-overview-btn', '.route-pill-btn']);

  console.log(
    `  [${vpTag}] mobile OK across all 5 views (bodyScroll=${groundsRes.bodyScroll}/${groundsRes.innerW}, #svg-viewport=${groundsRes.rect.width}x${groundsRes.rect.height}, controls >=44px, VN Inspector in-flow stack OK)`
  );
}

async function checkLanguage(cdp, expected, { query = false } = {}) {
  await evalFn(cdp, async (lang, checkQuery) => {
    const end = performance.now() + 4000;
    let actual;
    do {
      const select = document.querySelector('#language select#language-select');
      actual = {
        lang: document.documentElement.lang,
        value: select?.value,
        stored: localStorage.getItem('hogwarts.lang'),
        options: Array.from(select?.options ?? [], o => o.value),
        query: new URL(location.href).searchParams.get('lang'),
      };
      if (actual.lang === lang && actual.value === lang && actual.stored === lang &&
          (!checkQuery || actual.query === lang) &&
          ['zh-CN', 'zh-TW', 'en'].every(code => actual.options.includes(code))) return;
      await new Promise(resolve => setTimeout(resolve, 50));
    } while (performance.now() < end);
    throw Error('Expected language ' + lang + ', got ' + JSON.stringify(actual));
  }, expected, query);
}

async function selectLanguage(cdp, lang, { atlas = false } = {}) {
  const loaded = atlas && new Promise(resolve => cdp.on('Page.loadEventFired', resolve));
  const previous = await evalFn(cdp, (target, reload) => {
    const select = document.querySelector('#language select#language-select');
    if (!select || select.disabled || select.value === target) throw Error('Cannot switch to ' + target);
    const change = () => {
      select.value = target;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    // Let Runtime.evaluate return before the atlas tears down its document.
    if (reload) setTimeout(change, 0);
    else change();
    return performance.timeOrigin;
  }, lang, atlas);
  if (atlas) await Promise.race([loaded, sleep(6000)]);
  await checkLanguage(cdp, lang, { query: !atlas });
  const current = await evalJs(cdp, () => performance.timeOrigin);
  if ((current !== previous) !== atlas) throw Error('Unexpected reload behaviour switching to ' + lang);
}

async function expectText(cdp, selector, fragment) {
  const value = await evalFn(cdp, sel => document.querySelector(sel)?.textContent, selector);
  if (!value?.includes(fragment)) throw Error(`${selector} should contain "${fragment}", got "${value}"`);
}

async function auditLakeMotion(cdp) {
  // Compare the actual transparent layer, independently of the painting,
  // effect colours, particle positions and the browser's frame rate.
  const sample = (mode) => evalFn(cdp, async phase => {
    const canvas = document.querySelector('#story[data-scene="lake"] #motes');
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas.width || !canvas.height) throw Error('Missing lake canvas');
    const paused = phase === 'reduce' || phase === 'map';
    const end = performance.now() + 3500;
    let previous, emptyFrames = 0;
    do {
      await new Promise(resolve => setTimeout(resolve, 130));
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mapOpen = !document.querySelector('#world').hidden;
      if (reduced !== (phase === 'reduce') || mapOpen !== (phase === 'map')) {
        throw Error('Unexpected motion preference or map state during ' + phase);
      }
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const rgba = new Uint32Array(pixels.buffer);
      let drawn = 0, changed = 0;
      for (let p = 0; p < rgba.length; p++) {
        if (pixels[p * 4 + 3]) drawn++;
        if (previous && previous[p] !== rgba[p]) changed++;
      }
      if (paused) {
        if (!drawn && ++emptyFrames === 3) return 0;
        if (drawn && emptyFrames) throw Error('Canvas resumed unexpectedly during ' + phase);
      } else if (drawn) {
        const style = getComputedStyle(canvas);
        if (style.pointerEvents !== 'none' || !canvas.clientWidth || !canvas.clientHeight ||
            style.visibility !== 'visible' || Number(style.opacity) === 0) {
          throw Error('The effect layer is hidden or blocks input during ' + phase);
        }
        if (previous?.length === rgba.length && changed > 0) return changed;
        previous = rgba;
      }
    } while (performance.now() < end);
    throw Error('Lake canvas failed to ' + (paused ? 'stay clear' : 'animate') + ' during ' + phase);
  }, mode);

  const first = await sample('arrival');
  try {
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await sample('reduce');
  } finally {
    await cdp.send('Emulation.setEmulatedMedia', { features: [] });
  }
  const resumed = await sample('normal');
  const point = await evalJs(cdp, () => {
    const r = document.querySelector('#map').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
  }
  await sample('map');
  await evalJs(cdp, () => document.querySelector('#stop-art').decode());
  await sendKey(cdp, 'Escape', 'Escape', 27);
  const closed = await sample('map closed');
  console.log(`  OK: lake motion, reduced motion and map pause (changed pixels: ${first}, ${resumed}, ${closed})`);
}

async function runWalkPass(cdp) {
  const load = async (suffix = '') => {
    const loaded = new Promise(resolve => cdp.on('Page.loadEventFired', resolve));
    await cdp.send('Page.navigate', { url: baseUrl + '/?lang=zh-CN' + suffix });
    await Promise.race([loaded, sleep(5000)]);
    await checkLanguage(cdp, 'zh-CN', { query: true });
  };
  await setViewport(cdp, 1440, 900);
  await load();
  const click = selector => evalFn(cdp, sel => document.querySelector(sel).click(), selector);
  const expect = async (selector, present = true) => {
    const ok = await evalFn(cdp, (sel, match) => Boolean(document.querySelector(sel)) === match, selector, present);
    if (!ok) throw new Error('Walk UI assertion failed: ' + selector);
  };
  async function check(key, picture = null) {
    await evalFn(cdp, async (expected, art) => {
      const story = document.getElementById('story');
      const end = performance.now() + 3500;
      // An observation swaps pictures without changing the current page.
      // currentSrc also checks the portrait <source> selected by the browser.
      let image;
      while (true) {
        image = document.querySelector('#stage picture:last-child img');
        if (!story.hidden && !story.inert && document.querySelector('#world').hidden &&
            story.dataset.page === expected && story.getAttribute('aria-busy') !== 'true' &&
            image?.naturalWidth && (!art || image.currentSrc.endsWith('/' + art + '.webp'))) break;
        if (performance.now() >= end) {
          throw Error(`Expected ${expected} (${art || 'decoded art'}), got ${story.dataset.page} (${image?.currentSrc})`);
        }
        await new Promise(resolve => setTimeout(resolve, 35));
      }
      await image.decode();
      await new Promise(requestAnimationFrame);
      // The telescope uses the image filter for focus, so its colour lives on the picture.
      const scope = story.hasAttribute('data-scope');
      const filter = getComputedStyle(scope ? image.closest('picture') : image).filter;
      const grade = filter.match(/saturate\(([\d.]+)\)/);
      if (!grade || !(Number(grade[1]) > 0 && Number(grade[1]) < 1)) {
        throw Error('Missing or invalid scene colour grade at ' + expected);
      }
      if (!scope && (!filter.includes('#ink-wash') || !document.querySelector('filter#ink-wash') ||
          filter !== getComputedStyle(document.querySelector('#stop-art')).filter)) {
        throw Error('Scene and map preview must share the ink wash at ' + expected);
      }
      function reachable(control) {
        const r = control.getBoundingClientRect();
        return r.width && r.height && r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight &&
          control.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }
      for (const control of document.querySelectorAll('header button, footer button, #choices button')) {
        if (control.closest('[hidden]')) continue;
        if (!reachable(control)) throw Error('Unreachable action ' + control.outerHTML + ' at ' + expected);
      }
      if (innerWidth <= 430 && ['cove', 'entrance', 'stairs', 'library'].includes(expected) &&
          art !== 'ivy' && !Array.from(document.querySelectorAll('#sights .sight:not(.offscreen):not([hidden])')).some(reachable)) {
        throw Error('No visible, reachable in-scene observation on mobile at ' + expected);
      }
    }, key, picture);
  }
  async function observeFromJournal(key, detail, original) {
    await click('#journal');
    await click('dialog[open] [data-observe="0"]');
    await expect('dialog[open]', false);
    await check(key, detail);
    await expect('#choices button:only-child');
    await click('#choices button');
    await check(key, original);
  }
  await expect('#world:not([hidden]) [data-layer=world][aria-pressed=true]');
  await expect('#mode, #letter-form, #log', false);
  await expectText(cdp, '#footsteps', '0 / 103');
  await expect('#map-place[hidden]');
  await evalJs(cdp, () => document.querySelector('#map-sheet > img').decode());
  await capturePng(cdp, path.join(screenshotDir, 'map.png'));
  const camera = () => evalJs(cdp, () => document.querySelector('#map-sheet').style.transform);
  const wholeMap = await camera();
  await click('[data-pin=castle]');
  await expect('#map-sheet[data-region="1f"] [data-room=hall]');
  if (wholeMap === await camera()) throw Error('Castle label did not zoom into the building');
  // A stable final screenshot can't detect labels flying in from the corner.
  await evalJs(cdp, async () => {
    const sheet = document.querySelector('#map-sheet');
    const hall = document.querySelector('[data-room=hall] .walls');
    const label = document.querySelector('[data-pin=hall]');
    do {
      await new Promise(requestAnimationFrame);
      const a = hall.getBoundingClientRect(), b = label.getBoundingClientRect();
      const drift = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2,
        a.top + a.height / 2 - b.top - b.height / 2);
      if (drift > 4) throw Error('Great Hall label drift during zoom: ' + drift);
    } while (sheet.getAnimations().length);
  });
  await click('[data-pin=hall]');
  await expectText(cdp, '#stop-name', '大礼堂');
  await expectText(cdp, '#footsteps', '0 / 103');
  await expect('#ink-steps path');
  await expect('#building image', false);
  await click('#stop-info');
  await expect('#stop-more:not([hidden]) [data-preview]');
  await click('#stop-info');
  await expect('[data-pin=hall][aria-pressed=true]');
  const original = await camera();
  await click('#closer');
  await sleep(320);
  const zoomed = await camera();
  if (original === zoomed) throw Error('Map did not zoom');
  await dispatchMouseDrag(cdp, 390, 520, 505, 520);
  if (zoomed === await camera()) throw Error('Map did not pan');
  await expectText(cdp, '#stop-name', '大礼堂');
  const panned = await camera();
  await click('#upper-floor');
  if (panned !== await camera()) throw Error('Floor switch moved the building');
  await click('#lower-floor');
  if (panned !== await camera()) throw Error('Floor return lost the viewport');
  await click('#recenter');
  await click('#upper-floor');
  await expect('#map-sheet[data-region="2f"] [data-room=transfiguration-classroom]');
  const inside = await evalJs(cdp, async () => {
    await Promise.all(document.querySelector('#map-sheet').getAnimations().map(a=>a.finished));
    const r = document.querySelector('[data-room=transfiguration-classroom] .walls').getBoundingClientRect();
    return { x: r.left + r.width / 5, y: r.top + r.height / 5 };
  });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, ...inside, button: 'left', clickCount: 1 });
  }
  await expectText(cdp, '#stop-name', '变形术教室');
  // In relief the floor is raised and tipped. A tap must still land on the room drawn there.
  await click('#solid');
  // The sheet tips at once. The model stands up on it when its photographs have loaded.
  await expect('#map-sheet.solid');
  await evalFn(cdp, async () => {
    const end = performance.now() + 20000;
    while (document.querySelector('#map-model').hidden && performance.now() < end) await new Promise(r => setTimeout(r, 100));
  });
  await expect('#map-sheet.solid + #map-model:not([hidden])');
  if (!/rotateX/.test(await camera())) throw Error('Relief view did not tip the map');
  const raised = await evalJs(cdp, async () => {
    await Promise.all(document.querySelector('#map-sheet').getAnimations().map(a=>a.finished));
    const r = document.querySelector('[data-room=hospital-wing] .walls').getBoundingClientRect();
    const b = document.querySelector('[data-pin=hospital-wing]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2,
      drift: Math.hypot(r.left + r.width / 2 - b.left - b.width / 2, r.top + r.height / 2 - b.top - b.height / 2),
      name: document.querySelector('[data-pin=hospital-wing] span').textContent };
  });
  if (raised.drift > 40) throw Error('Relief label left its room: ' + raised.drift);
  // The floors below stand under the open one as masonry, and nothing is drawn over the room itself.
  const built = await evalFn(cdp, (x, y) => {
    const canvas = document.querySelector('#map-model'), gl = canvas.getContext('webgl2');
    const pixels = new Uint8Array(canvas.width * canvas.height * 4), at = new Uint8Array(4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const k = canvas.width / canvas.clientWidth;
    gl.readPixels(Math.round(x * k), canvas.height - 1 - Math.round(y * k), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, at);
    // What stands is solid. The ground, the water and the roads stop a shade short of it.
    let solid = 0, ground = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] === 255) solid++; else if (pixels[i] === 250) ground++;
    return { solid, ground, over: at[3] };
  }, raised.x, raised.y);
  if (built.solid < 20000) throw Error('Castle model was not drawn: ' + built.solid + ' pixels');
  if (built.ground < 20000) throw Error('The ground of the model was not drawn: ' + built.ground + ' pixels');
  // Only the shadow of a wall may lie across the room.
  if (built.over > 128) throw Error('Castle model covers the open floor');
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp.send('Input.dispatchMouseEvent', { type, x: raised.x, y: raised.y, button: 'left', clickCount: 1 });
  }
  await expectText(cdp, '#stop-name', raised.name);
  await click('#solid');
  await expect('#map-sheet:not(.solid)');
  if (/rotateX/.test(await camera())) throw Error('Leaving relief did not flatten the map');
  await click('#lower-floor');
  await expect('#map-sheet[data-region="1f"] [data-room=entrance]');
  await expectText(cdp, '#footsteps', '0 / 103');
  await click('[data-layer=world]');
  if (wholeMap !== await camera()) throw Error('Overview did not return to the original extent');
  await click('[data-pin=lake]');
  await click('#enter');
  await check('lake', 'lake');
  await expect('#backtrack[hidden]');
  await expectText(cdp, '#map-total', '1/103');
  await auditLakeMotion(cdp);
  await capturePng(cdp, path.join(screenshotDir, 'walk.png'));
  for (const target of ['cove', 'doors', 'entrance', 'stairs', 'passage', 'turn', 'again', 'unveiled', 'room']) {
    const selector = `#ways [data-to="${target}"]`;
    await evalFn(cdp, async sel => {
      const end = performance.now() + 2500;
      while (performance.now() < end) {
        const button = document.querySelector(sel);
        if (button && !button.disabled && !button.closest('[hidden]')) {
          const r = button.getBoundingClientRect();
          if (button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
            button.click();
            return;
          }
        }
        await new Promise(resolve => setTimeout(resolve, 35));
      }
      throw Error('Unreachable walking destination ' + sel);
    }, selector);
    await check(target, target === 'again' ? 'passage' : target);
    if (['passage', 'turn', 'again'].includes(target)) {
      await expect('#ways [data-to="room"]:not([hidden])', false);
      if (target !== 'again') await expect('#ways [data-to="unveiled"]:not([hidden])', false);
    }
  }
  // Changing language in the room must not reset the three-pass puzzle.
  for (const [lang, name, line, source] of [
    ['en', 'Room of Requirement', 'Bookshelves', 'Order of the Phoenix'],
    ['zh-TW', '有求必應屋', '書架', '鳳凰社'],
    ['zh-CN', '有求必应屋', '书架', '凤凰社'],
  ]) {
    await selectLanguage(cdp, lang);
    await check('room', 'room');
    await expectText(cdp, '#place', name);
    await expectText(cdp, '#lines', line);
    await click('#journal');
    await expectText(cdp, 'dialog[open] #panel-title', name);
    await expectText(cdp, '#contents h3', source);
    await click('#close');
  }
  await click('#backtrack');
  await check('unveiled', 'unveiled');
  await expectText(cdp, '#backtrack', '大楼梯');
  await sendKey(cdp, 'm', 'KeyM', 77);
  await expect('#world:not([hidden]) [data-pin=room][aria-pressed=true]');
  await expectText(cdp, '#resume', '八楼走廊');
  await sendKey(cdp, 'Escape', 'Escape', 27);
  await check('unveiled', 'unveiled');
  await setViewport(cdp, 390, 844);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  });
  const swipe = async (selector, reverse) => {
    const [x, y] = await evalFn(cdp, sel => {
      const r = document.querySelector(sel).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    }, selector);
    await touch('touchStart', x, y);
    await touch('touchMove', x + 38, y);
    await sleep(70);
    if (reverse) await touch('touchMove', x, y);
    await touch('touchEnd');
  };
  await click('#map');
  await click('[data-layer=world]');
  await sleep(450);
  await capturePng(cdp, path.join(screenshotDir, 'map-mobile.png'));
  const beforeSwipe = await camera();
  await swipe('[data-pin=lake]', false);
  await expect('#world:not([hidden])');
  await expect('#map-place[hidden]');
  if (beforeSwipe === await camera()) throw Error('Swipe failed to pan from a pin');
  const [lakeX, lakeY] = await evalJs(cdp, () => {
    const r = document.querySelector('[data-pin=lake]').getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2];
  });
  await touch('touchStart', lakeX, lakeY);
  await touch('touchEnd');
  await expectText(cdp, '#stop-name', '黑湖');
  await expect('#map-place:not([hidden])');
  await click('#dismiss');
  await click('#find');
  await expect('[data-go="kitchen"]', false);
  await expect('[data-place="kitchens"][data-go="pear"]');
  await expect('[data-place="room-of-requirement"][data-go="room"]');
  await click('[data-go="entrance"]');
  await expect('#world:not([hidden]) [data-pin=entrance][aria-pressed=true]');
  await click('#enter');
  await check('entrance', 'entrance-tall');
  const follow = async key => {
    await click('#ways [data-to="' + key + '"]');
    await check(key, null);
  };
  await follow('pear');
  await swipe('.sight:first-child', true);
  await check('handle', 'handle');
  for (const key of ['kitchen', 'entrance']) await follow(key);
  await expectText(cdp, '#backtrack', '橡木大门');
  await follow('stairs');
  await follow('passage');
  await expect('.sight:first-child:not(.offscreen):not([hidden])');
  await sleep(600);
  await capturePng(cdp, path.join(screenshotDir, 'walk-passage-mobile.png'));
  await click('#backtrack');
  await check('stairs');
  for (const key of ['library', 'tower', 'owlery', 'stairs', 'library', 'stairs']) await follow(key);
  await expectText(cdp, '#backtrack', '门厅');
  await sendKey(cdp, 'ArrowLeft', 'ArrowLeft', 37);
  await check('entrance');
  await follow('stairs');
  await follow('library');
  await follow('tower');
  await click('.sight:first-child');
  await check('tower', 'eyepiece');
  await expect('#focal[aria-valuetext="尚未对焦"]');
  await evalJs(cdp, () => document.querySelector('#focal').focus());
  await sendKey(cdp, 'Home', 'Home', 36);
  for (let n = 0; n < 5; n++) await sendKey(cdp, 'PageUp', 'PageUp', 33);
  await expect('#focal[aria-valuetext="星光清晰"]');
  const aim = () => evalJs(cdp, () => document.querySelector('#stage picture:last-child').style.transform);
  const beforeAim = await aim();
  await swipe('#lens', false);
  if (beforeAim === await aim()) throw Error('The telescope did not move after swiping');
  await sendKey(cdp, 'Escape', 'Escape', 27);
  await check('tower', 'tower');
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await setViewport(cdp, 1440, 900);
  await load();
  await check('tower', 'tower');
  await expectText(cdp, '#backtrack', '图书馆');
  await click('#lookup');
  await click('[data-go="lake"]');
  await check('lake');
  await expect('#backtrack[hidden]');
  await click('.sight:not([hidden])');
  await check('lake');
  await expect('#choices button:only-child');
  await click('#choices button');
  await check('lake', 'lake');
  await click('#journal');
  await expect('dialog[open] .visit.seen');
  await sendKey(cdp, 'Escape', 'Escape', 27);
  await expect('dialog[open]', false);
  await click('#hide');
  await expect('#story.quiet');
  await sendKey(cdp, 'Escape', 'Escape', 27);
  await expect('#story.quiet', false);
  await click('#lookup');
  await expect('dialog[open] a[href="atlas.html"]');
  await click('[data-go="cove"]');
  await check('cove');
  await observeFromJournal('cove', 'ivy', 'cove');
  await click('#lookup');
  await click('[data-go="hall"]');
  await check('hall');
  await observeFromJournal('hall', 'candles', 'hall');

  // Stale page IDs and a loop must never take over the new map.
  const note = '旧稿 <b>只读</b> & 松树';
  await evalFn(cdp, text => {
    const save = JSON.parse(localStorage.getItem('hogwarts.walk.1'));
    delete save.version;
    save.walk.path = ['lake', 'stairs', 'library', 'stairs'];
    save.notes = { 5: text };
    save.trail = ['lake', 'obsolete', 'letter'];
    save.walking = false;
    localStorage.setItem('hogwarts.walk.1', JSON.stringify(save));
  }, note);
  await load();
  await expect('#world:not([hidden]) [data-layer=world][aria-pressed=true]');
  await evalJs(cdp, () => {
    const save = JSON.parse(localStorage.getItem('hogwarts.walk.1'));
    if (!save.version || 'v' + save.version !== document.querySelector('#map-version').textContent ||
        save.walk.path.length || save.trail || !save.walk.visited.includes('library') ||
        !save.seen.includes('cove0')) throw Error('Upgrade lost visits or restored a stale route');
  });
  await load('&place=greenhouses');
  await check('greenhouses');
  await expect('#backtrack[hidden]');
  await selectLanguage(cdp, 'en');
  await click('#journal');
  await expectText(cdp, 'details p', note);
  await expect('details p b, textarea', false);
  await click('#close');
  await click('#map');
  await expect('#world:not([hidden]) [data-pin=greenhouses][aria-current]');
  console.log('  OK: map preview, zoom, drag, movement, loop removal, puzzles, observation, upgrade, notes and deep links');
}

async function runDirectoryPass(cdp) {
  // Both hidden rooms have been opened in the walk and survived the upgrade.
  const click = sel => evalFn(cdp, s => document.querySelector(s).click(), sel);
  await setViewport(cdp, 390, 844);
  await click('#find');
  const count = await evalJs(cdp, () => document.querySelectorAll('#panel[open] [data-place]').length);
  if (count !== 103) throw Error('Incomplete walk directory: ' + count);
  await evalJs(cdp, () => {
    const input = document.querySelector('.directory-tools input');
    const query = text => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      return Array.from(document.querySelectorAll('.destination'), el => el.dataset.place);
    };
    for (const term of ['圖書館', '图书馆', 'Hogwarts Library']) {
      if (!query(term).includes('library')) throw Error('Missing map search match for ' + term);
    }
    if (query('no-actual-place-9000').length) throw Error('Expected an empty directory');
    document.querySelector('[data-reset]').click();
    const region = document.querySelector('.directory-tools select');
    region.value = 'hogsmeade';
    region.dispatchEvent(new Event('change'));
    if (document.querySelectorAll('.destination').length !== 13) throw Error('Wrong village list');
    if (query('Honeydukes').length !== 1) throw Error('Expected a single village match');
    input.focus();
  });
  await sendKey(cdp, 'Enter', 'Enter', 13);
  await expectText(cdp, '#stop-name', 'Honeydukes');
  await evalJs(cdp, () => {
    if (document.activeElement.id !== 'enter' || document.querySelector('#world').hidden ||
        !document.querySelector('[data-pin=honeydukes][aria-pressed=true]')) {
      throw Error('Search did not focus the map preview');
    }
  });
  await sendKey(cdp, 'Enter', 'Enter', 13);
  const waitPage = key => evalFn(cdp, async page => {
    const end = performance.now() + 3000;
    while (document.querySelector('#story').dataset.page !== page) {
      if (performance.now() > end) throw Error('Failed to switch to ' + page);
      await new Promise(requestAnimationFrame);
    }
  }, key);
  await waitPage('honeydukes');
  await click('#map');
  await expectText(cdp, '#stop-name', 'Honeydukes');
  await click('#enter');
  await waitPage('honeydukes');
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  try {
    // Keep each call well below the CDP timeout, even on slow machines.
    for (let first = 0; first < count; first += 8) {
      await evalFn(cdp, async (start, end) => {
        const story = document.querySelector('#story');
        for (let i = start; i < end; ++i) {
          document.querySelector('#lookup').click();
          const row = document.querySelectorAll('.destination')[i];
          const key = row.dataset.go;
          row.scrollIntoView({ block: 'center' });
          const thumb = row.querySelector('img');
          thumb.loading = 'eager';
          await thumb.decode();
          row.click();
          const until = performance.now() + 3500;
          while (story.dataset.page !== key || story.hasAttribute('aria-busy')) {
            if (performance.now() > until) throw Error('Could not enter ' + key);
            await new Promise(requestAnimationFrame);
          }
          const img = document.querySelector('#stage picture:last-child img');
          if (!img.naturalWidth || !img.alt || !document.querySelector('#lines').textContent.trim()) {
            throw Error('Missing art or narrative for ' + key);
          }
          if (getComputedStyle(img).filter !== getComputedStyle(thumb).filter) {
            throw Error('Directory artwork differs from scene treatment for ' + key);
          }
          if (!document.querySelector('.sight:not([hidden]):not(.offscreen)')) {
            throw Error('No visible observation at ' + key);
          }
          for (const button of document.querySelectorAll('.way, .sight:not([hidden])')) {
            const r = button.getBoundingClientRect();
            if (!button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
              throw Error('Obstructed path from ' + key + ' to ' + button.dataset.to);
            }
          }
          document.querySelector('#journal').click();
          const entry = document.querySelector('#panel[open] .atlas-stop');
          if (!entry || !entry.href.endsWith('place=' + row.dataset.place) ||
              !document.querySelector('#panel [data-observe]') ||
              /undefined|[\u3400-\u9fff]/u.test(document.querySelector('#contents').innerText)) {
            throw Error('Incomplete English journal for ' + key);
          }
          document.querySelector('#close').click();
        }
      }, first, Math.min(first + 8, count));
    }
    await expectText(cdp, '#map-total', '103/103');
    await click('#lookup');
    await click('[data-filter="new"]');
    await expectText(cdp, '.directory-empty', 'visited every place');
    await click('#close');
    console.log('  OK: 103 walk scenes, thumbnails, journals, mobile paths, search and full visit count');
  } finally {
    await cdp.send('Emulation.setEmulatedMedia', { features: [] });
  }
}

async function runAtlasLanguages(cdp) {
  // Arrival from the English walk uses a plain URL. No language query
  // should be needed to recover the saved preference on a different page.
  await checkLanguage(cdp, 'en');
  await waitForSettle(cdp, 'atlas/en');
  await expectText(cdp, '#app-title', 'Hogwarts');
  await expectText(cdp, '#btn-tour', 'Guided tour');
  await expectText(cdp, '#overview-portals [data-region="hogsmeade"]', 'Hogsmeade');
  await auditGeometry(cdp, 'atlas/en/overview');

  const room = '#castle-spatial-stage[data-active-floor="8f"] [data-location-id="room-of-requirement"] .portal-title';
  async function searchRoom(query, expected) {
    await evalFn(cdp, value => {
      const input = document.querySelector('#search-input');
      input.focus();
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, query);
    await waitForSettle(cdp, 'atlas/search/' + query);
    const result = '#search-results:not(.hidden) [data-search-loc="room-of-requirement"]';
    await expectText(cdp, result + ' .search-item-title', expected);
    await evalFn(cdp, sel => document.querySelector(sel).click(), result);
    await waitForSettle(cdp, 'atlas/open/' + query, { expectInspectorOpen: true });
    await expectText(cdp, '#inspector .insp-title', expected);
    await expectText(cdp, room, expected);
    await evalJs(cdp, () => {
      const input = document.querySelector('#search-input');
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await waitForSettle(cdp, 'atlas/clear/' + query);
    // Let the inspector and its artwork finish loading before the reload.
    await evalJs(cdp, async () => {
      await Promise.all(Array.from(document.images, img => img.decode()));
      return true;
    });
  }

  await searchRoom('有求必應屋', 'Room of Requirement');
  await expectText(cdp, '#inspector .vn-meta-line', 'Seventh Floor');
  await selectLanguage(cdp, 'zh-TW', { atlas: true });
  await waitForSettle(cdp, 'atlas/zh-TW');
  await expectText(cdp, '#app-title', '圖譜');
  await expectText(cdp, '#btn-tour', '導覽');
  await expectText(cdp, room, '有求必應屋');
  await searchRoom('Room of Requirement', '有求必應屋');
  await selectLanguage(cdp, 'zh-CN', { atlas: true });
  await waitForSettle(cdp, 'atlas/zh-CN');
  await expectText(cdp, '#app-title', '图谱');
  await expectText(cdp, room, '有求必应屋');
  await closeInspectorIfOpen(cdp, 'atlas/zh-CN');
  await switchRegionView(cdp, 'overview', 'atlas/zh-CN');
  console.log('  OK: language persistence, translated atlas search and floor restoration');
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

    await runWalkPass(cdp);
    await runDirectoryPass(cdp);
    const loadDone = new Promise((resolve) => {
      cdp.on('Page.loadEventFired', () => resolve());
    });
    await setViewport(cdp, 1440, 900);
    await cdp.send('Page.navigate', { url: `${baseUrl}/atlas.html` });
    await Promise.race([loadDone, sleep(5000)]);
    await sleep(360);

    await runAtlasLanguages(cdp);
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
