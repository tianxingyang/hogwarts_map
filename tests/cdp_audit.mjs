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
  const proc = spawn(chromeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });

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
  console.log(`  [${vpTag}] grounds OK (${gTextCount} SVG labels)`);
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

  // 2. Castle view - elevation
  await clickView(cdp, 'castle');
  await setCastleSubmode(cdp, 'elevation');
  const elevTextCount = await auditGeometry(cdp, `${vpTag}/castle-elevation`);
  console.log(`  [${vpTag}] castle elevation OK (${elevTextCount} SVG labels)`);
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
  console.log(`  [${vpTag}] routes OK (${routesTextCount} SVG labels)`);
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

  // 5. Search query, Book-vs-Film drawer, Guided Tour (run on 1440x900 pass)
  if (captureScreenshots) {
    // Search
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

    // Book vs Film drawer
    const bvfOpened = await evalJs(cdp, () => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('书影对照'));
      if (!btn) return false;
      btn.click();
      return true;
    });
    if (!bvfOpened) throw new Error(`[${vpTag}] "书影对照" button not found`);
    await sleep(150);
    // Close drawer if close button exists
    const bvfClosed = await evalJs(cdp, () => {
      const closeBtn =
        document.querySelector('#btn-close-bvf, [data-close-drawer]') ||
        Array.from(document.querySelectorAll('#bvf-drawer button')).find(
          (b) => b.getAttribute('aria-label')?.includes('关') || b.textContent.trim() === '×'
        );
      if (closeBtn) closeBtn.click();
      else {
        const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.includes('书影对照'));
        if (btn) btn.click();
      }
      const drawer = document.querySelector('#bvf-drawer');
      return !drawer || drawer.classList.contains('hidden');
    });
    if (!bvfClosed) throw new Error(`[${vpTag}] Failed to close #bvf-drawer`);
    await sleep(120);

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
      if (p.response?.status >= 400) {
        httpErrors.push(`HTTP ${p.response.status} ${p.response.url}`);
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
