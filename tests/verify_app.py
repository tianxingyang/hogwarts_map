#!/usr/bin/env python3
"""
Black-box verification & QA runner for the Hogwarts Interactive Map web app.

Checks:
1. Static & offline integrity (zero external http/https runtime links in frontend assets,
   inline data: favicon in index.html).
2. Data schema & completeness check via Node ES module import of data/hogwarts_data.js
   (required floors, UK-vs-CN floor mapping, routes R1-R12, crossRefs, zero dangling IDs).
3. Live server startup on an ephemeral port, HTTP 200 & UTF-8 checks on all assets.
4. Headless Chromium CDP audit via tests/cdp_audit.mjs (console/network errors,
   interactive flows at 1440x900 and 1024x768, geometry/overlap checks, screenshots).
"""

import argparse
import glob
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import time


ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

REQUIRED_ASSETS = [
    "/",
    "/atlas.html",
    "/story.css",
    "/walk.css",
    "/directory.css",
    "/map.css",
    "/js/map.js",
    "/js/map-page.js",
    "/js/castle-model.js",
    "/js/masonry.js",
    "/js/castle-light.js",
    "/js/film-castle.js",
    "/js/relief.js",
    "/js/terrain-mesh.js",
    "/js/terrain-materials.js",
    "/js/arrival.js",
    "/data/drawings.js",
    "/data/landmarks.js",
    "/js/castle-plan.js",
    "/js/survey.js",
    "/js/directory.js",
    "/js/destinations.js",
    "/data/exploration.js",
    "/data/locales/en-exploration.js",
    "/language.css",
    "/js/i18n.js",
    "/js/atlas-data.js",
    "/js/walk.js",
    "/js/scenery.js",
    "/js/flight.js",
    "/js/atmosphere.js",
    "/js/ambience.js",
    "/data/story.js",
    "/data/walk.js",
    "/data/locales/en-app.js",
    "/data/locales/en-atlas.js",
    "/data/locales/en-places-a.js",
    "/data/locales/en-places-b.js",
    "/data/locales/en-story.js",
    "/data/locales/en-svg.js",
    "/data/locales/en-ui.js",
    "/data/locales/traditional.js",
    "/styles.css",
    "/data/hogwarts_data.js",
    "/data/castle_spatial.js",
    "/js/app.js",
    "/js/art_catalog.js",
    "/js/svg_ink.js",
    "/js/svg_overview.js",
    "/js/svg_grounds.js",
    "/js/castle_spatial_view.js",
    "/js/svg_hogsmeade.js",
    "/js/svg_routes.js",
]

REQUIRED_BINARY_ASSETS = [
    "/assets/parchment-bg.png",
    "/assets/crest-seal.png",
    "/assets/compass-rose.png",
    "/assets/grounds-terrain-wash.png",
    "/assets/castle-watermark.png",
    "/assets/scroll-corner.png",
    "/assets/map-hogwarts-castle.png",
    "/assets/map-forbidden-forest.png",
    "/assets/map-black-lake-squid.png",
    "/assets/map-quidditch-pitch.png",
    "/assets/map-hagrids-hut.png",
    "/assets/map-whomping-willow.png",
    "/assets/map-greenhouses.png",
    "/assets/map-hogwarts-express.png",
    "/assets/map-main-gates.png",
    "/assets/map-hogsmeade-village.png",
    "/assets/castle-cutaway-bg.png",
    "/assets/castle-greathall-plan.png",
    "/assets/routes-underground-bg.png",
    "/assets/marauder-footprints-strip.png",
    "/assets/scene-great-hall.png",
    "/assets/scene-grand-staircase.png",
    "/assets/scene-gryffindor-tower.png",
    "/assets/scene-slytherin-dungeon.png",
    "/assets/scene-ravenclaw-astronomy.png",
    "/assets/scene-hufflepuff-kitchens.png",
    "/assets/scene-headmaster-office.png",
    "/assets/scene-library-ror.png",
    "/assets/scene-chamber-secrets.png",
    "/assets/scene-secret-passages.png",
    "/assets/scene-beauxbatons-durmstrang.png",
    "/assets/scene-owlery-divination.png",
    "/assets/scene-magic-classroom.png",
    "/assets/scene-clocktower-courtyard.png",
    "/assets/overview-world-atlas.png",
    "/assets/portal-grounds-vignette.png",
    "/assets/portal-castle-vignette.png",
    "/assets/portal-hogsmeade-vignette.png",
    "/assets/portal-routes-vignette.png",
    "/assets/hogsmeade-street-map.png",
    "/assets/vn-chronicler-crest.png",
    "/assets/scene-forbidden-corridor.png",
    "/assets/scene-hogsmeade-taverns.png",
    "/assets/scene-astronomical-bridge.png",
]

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"

DATA_CHECK_SCRIPT = r"""
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const dataPath = path.resolve(process.argv[1], 'data/hogwarts_data.js');
const mod = await import(pathToFileURL(dataPath).href);

const errors = [];
const assert = (cond, msg) => { if (!cond) errors.push(msg); };

const { META, CATEGORIES, FLOORS, LOCATIONS, ROUTES, BOOK_VS_FILM, TOUR_STOPS } = mod;

assert(META && typeof META === 'object', 'META export missing');
assert(CATEGORIES && typeof CATEGORIES === 'object', 'CATEGORIES export missing');
assert(Array.isArray(FLOORS), 'FLOORS must be an array');
assert(Array.isArray(LOCATIONS), 'LOCATIONS must be an array');
assert(Array.isArray(ROUTES), 'ROUTES must be an array');
assert(Array.isArray(BOOK_VS_FILM), 'BOOK_VS_FILM must be an array');
assert(Array.isArray(TOUR_STOPS), 'TOUR_STOPS must be an array');

// 1. Required floors
const requiredFloors = ['deep', 'dungeon', '1f', '2f', '3f', '4f', '5f', '6f', '7f', '8f', 'towers'];
const floorIds = new Set(FLOORS.map(f => f.id));
for (const fid of requiredFloors) {
  assert(floorIds.has(fid), `Missing required floor in FLOORS: ${fid}`);
}

// 2. UK-vs-CN floor mapping verification (1F=Ground .. 8F=Seventh/7th Floor)
const expectedMapping = [
  ['1f', '一楼', ['Ground Floor']],
  ['2f', '二楼', ['First Floor', '1st Floor']],
  ['3f', '三楼', ['Second Floor', '2nd Floor']],
  ['4f', '四楼', ['Third Floor', '3rd Floor']],
  ['5f', '五楼', ['Fourth Floor', '4th Floor']],
  ['6f', '六楼', ['Fifth Floor', '5th Floor']],
  ['7f', '七楼', ['Sixth Floor', '6th Floor']],
  ['8f', '八楼', ['Seventh Floor', '7th Floor']],
];

const floorById = new Map(FLOORS.map(f => [f.id, f]));
for (const [key, cn, ukForms] of expectedMapping) {
  const f = floorById.get(key);
  if (f) {
    const combined = `${f.label || ''} ${f.cn || ''} ${f.uk || ''} ${f.ukName || ''} ${f.name || ''} ${f.enName || ''}`;
    assert(combined.includes(cn), `Floor ${key} missing CN label "${cn}": got "${combined}"`);
    assert(ukForms.some(uk => combined.includes(uk)), `Floor ${key} missing UK label (${ukForms.join(' / ')}): got "${combined}"`);
  }
  if (Array.isArray(META?.floorMapping)) {
    const entry = META.floorMapping.find(m => m.key === key || m.cn === cn);
    assert(Boolean(entry), `META.floorMapping missing entry for ${key} (${cn})`);
    if (entry) {
      assert(String(entry.cn).includes(cn), `META.floorMapping ${key} cn mismatch: ${entry.cn}`);
      assert(ukForms.some(uk => String(entry.uk).includes(uk)), `META.floorMapping ${key} uk mismatch (${ukForms.join(' / ')}): ${entry.uk}`);
    }
  }
}

// 3. All 12 routes (R1-R12)
const routeIds = new Set();
const routeCodes = new Set();
for (const r of ROUTES) {
  assert(r.id && !routeIds.has(r.id), `Duplicate or missing route id: ${r.id}`);
  routeIds.add(r.id);
  if (r.code) routeCodes.add(r.code);
}
for (let i = 1; i <= 12; i++) {
  const code = `R${i}`;
  assert(routeIds.has(code) || routeCodes.has(code), `Missing canonical route ${code}`);
}

// 4. Category keys
const categoryKeys = new Set(Array.isArray(CATEGORIES) ? CATEGORIES.map(c => c.id) : Object.keys(CATEGORIES || {}));

// 5. Location IDs & referential integrity
const validLocationFloors = new Set([...floorIds, 'grounds', 'hogsmeade']);
const locIds = new Set();
for (const loc of LOCATIONS) {
  assert(loc.id && !locIds.has(loc.id), `Duplicate or missing location id: ${loc.id}`);
  locIds.add(loc.id);
}

let crossRefCount = 0;
for (const loc of LOCATIONS) {
  assert(categoryKeys.has(loc.category), `Location ${loc.id} has unknown category "${loc.category}"`);
  assert(validLocationFloors.has(loc.floorId), `Location ${loc.id} has unknown floorId "${loc.floorId}"`);
  for (const cid of loc.connectedIds || []) {
    assert(locIds.has(cid), `Location ${loc.id} has dangling connectedIds ref: "${cid}"`);
  }
  for (const rid of loc.routeIds || []) {
    assert(routeIds.has(rid), `Location ${loc.id} has dangling routeIds ref: "${rid}"`);
  }
  for (const cr of loc.crossRefs || []) {
    crossRefCount++;
    assert(floorIds.has(cr.floorId), `Location ${loc.id} crossRef has invalid floorId: "${cr.floorId}"`);
  }
}
assert(crossRefCount >= 4, `Expected >= 4 crossRefs across multi-floor/tower entities, got ${crossRefCount}`);

// 6. Route step locationId refs
for (const r of ROUTES) {
  assert(Array.isArray(r.steps) && r.steps.length >= 2, `Route ${r.id} must have >= 2 steps`);
  for (const step of r.steps || []) {
    if (step.locationId !== null && step.locationId !== undefined) {
      assert(locIds.has(step.locationId), `Route ${r.id} step has dangling locationId: "${step.locationId}"`);
    }
  }
}

// 7. BOOK_VS_FILM refs
for (const item of BOOK_VS_FILM) {
  for (const lid of item.locationIds || []) {
    assert(locIds.has(lid), `BOOK_VS_FILM ${item.id} has dangling locationId: "${lid}"`);
  }
}

// 8. TOUR_STOPS refs
assert(TOUR_STOPS.length >= 8, `Expected >= 8 TOUR_STOPS, got ${TOUR_STOPS.length}`);
for (let idx = 0; idx < TOUR_STOPS.length; idx++) {
  const s = TOUR_STOPS[idx];
  if (s.locationId) assert(locIds.has(s.locationId), `TOUR_STOPS[${idx}] dangling locationId: "${s.locationId}"`);
  if (s.routeId) assert(routeIds.has(s.routeId), `TOUR_STOPS[${idx}] dangling routeId: "${s.routeId}"`);
  if (s.floorId) assert(validLocationFloors.has(s.floorId), `TOUR_STOPS[${idx}] invalid floorId: "${s.floorId}"`);
}

if (errors.length > 0) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exit(1);
}

// 9. Validate data/castle_spatial.js exports & referential integrity
const spatialPath = path.resolve(process.argv[1], 'data/castle_spatial.js');
const spatial = await import(pathToFileURL(spatialPath).href);
const {
  CASTLE_FLOOR_ORDER,
  CASTLE_FLOOR_META,
  CASTLE_ROOM_LAYOUT,
  STREAMLINED_HOST_MAP,
  MOVING_STAIRCASES,
  getCastleRoomsForFloor,
  getStaircasesForFloor,
  getAdjacentFloors,
} = spatial;

assert(Array.isArray(CASTLE_FLOOR_ORDER) && CASTLE_FLOOR_ORDER.length === 11, 'CASTLE_FLOOR_ORDER must contain 11 floors');
for (const fid of requiredFloors) {
  assert(CASTLE_FLOOR_ORDER.includes(fid), `CASTLE_FLOOR_ORDER missing ${fid}`);
  assert(CASTLE_FLOOR_META?.[fid]?.id === fid, `CASTLE_FLOOR_META missing ${fid}`);
}
assert(CASTLE_ROOM_LAYOUT && typeof CASTLE_ROOM_LAYOUT === 'object', 'CASTLE_ROOM_LAYOUT missing');
for (const [lid, layout] of Object.entries(CASTLE_ROOM_LAYOUT)) {
  assert(locIds.has(lid), `CASTLE_ROOM_LAYOUT references unknown locationId "${lid}"`);
  assert(CASTLE_FLOOR_ORDER.includes(layout.floorId), `CASTLE_ROOM_LAYOUT[${lid}] invalid floorId "${layout.floorId}"`);
  assert(['left', 'right', 'center'].includes(layout.wing), `CASTLE_ROOM_LAYOUT[${lid}] invalid wing "${layout.wing}"`);
}
assert(STREAMLINED_HOST_MAP && typeof STREAMLINED_HOST_MAP === 'object', 'STREAMLINED_HOST_MAP missing');
for (const [streamlinedId, hostId] of Object.entries(STREAMLINED_HOST_MAP)) {
  assert(locIds.has(streamlinedId), `STREAMLINED_HOST_MAP unknown key "${streamlinedId}"`);
  assert(locIds.has(hostId), `STREAMLINED_HOST_MAP unknown host "${hostId}"`);
  assert(Boolean(CASTLE_ROOM_LAYOUT[hostId]), `STREAMLINED_HOST_MAP host "${hostId}" must exist in CASTLE_ROOM_LAYOUT`);
}
assert(Array.isArray(MOVING_STAIRCASES) && MOVING_STAIRCASES.length >= 4, 'MOVING_STAIRCASES must define castle staircases');
assert(typeof getCastleRoomsForFloor === 'function', 'getCastleRoomsForFloor export missing');
assert(typeof getStaircasesForFloor === 'function', 'getStaircasesForFloor export missing');
assert(typeof getAdjacentFloors === 'function', 'getAdjacentFloors export missing');

for (const fid of CASTLE_FLOOR_ORDER) {
  const rooms = getCastleRoomsForFloor(fid, LOCATIONS);
  assert(rooms.length >= 2, `Floor ${fid} must have >= 2 spatial rooms`);
  const wings = new Set(rooms.map(r => r.layout.wing));
  assert(wings.has('left') && wings.has('right'), `Floor ${fid} must have both left and right wing rooms`);
  const stairs = getStaircasesForFloor(fid);
  assert(Array.isArray(stairs?.primary) && stairs.primary.length >= 1, `Floor ${fid} must have a primary moving staircase`);
}

if (errors.length > 0) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exit(1);
}
console.log(JSON.stringify({
  ok: true,
  floors: FLOORS.length,
  locations: LOCATIONS.length,
  routes: ROUTES.length,
  crossRefs: crossRefCount,
  bookVsFilm: BOOK_VS_FILM.length,
  tourStops: TOUR_STOPS.length,
  spatialRooms: Object.keys(CASTLE_ROOM_LAYOUT).length,
  movingStaircases: MOVING_STAIRCASES.length,
}));
"""


def pick_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _collect_frontend_files(*, include_hogwarts_data: bool = True) -> list[str]:
    index_path = os.path.join(ROOT_DIR, "index.html")
    css_path = os.path.join(ROOT_DIR, "styles.css")
    js_files = sorted(glob.glob(os.path.join(ROOT_DIR, "js", "*.js")))
    data_files = sorted(glob.glob(os.path.join(ROOT_DIR, "data", "**", "*.js"), recursive=True))
    if not include_hogwarts_data:
        data_files = [p for p in data_files if os.path.basename(p) != "hogwarts_data.js"]

    assert os.path.isfile(index_path), f"Missing {index_path}"
    assert os.path.isfile(css_path), f"Missing {css_path}"
    assert js_files, "No js/*.js files found"
    assert data_files or not include_hogwarts_data, "No data/*.js files found"
    return [index_path, css_path, os.path.join(ROOT_DIR, "atlas.html"),
            os.path.join(ROOT_DIR, "story.css"), os.path.join(ROOT_DIR, "walk.css"),
            os.path.join(ROOT_DIR, "language.css"), os.path.join(ROOT_DIR, "directory.css"),
            os.path.join(ROOT_DIR, "map.css"), *data_files, *js_files]


def check_static_offline_integrity() -> None:
    print("[1/4] Checking static & offline integrity...")
    index_path = os.path.join(ROOT_DIR, "index.html")
    files_to_scan = _collect_frontend_files()

    with open(index_path, "r", encoding="utf-8") as f:
        index_html = f.read()

    if not re.search(r'<link\b[^>]*rel=["\']icon["\'][^>]*href=["\']data:', index_html, re.IGNORECASE) and not re.search(
        r'<link\b[^>]*href=["\']data:[^>]*rel=["\']icon["\']', index_html, re.IGNORECASE
    ):
        raise AssertionError('index.html must include <link rel="icon" href="data:..."> to prevent /favicon.ico 404')

    url_pattern = re.compile(r"https?://[^\s'\"`<>)]+", re.IGNORECASE)
    violations = []
    for fpath in files_to_scan:
        with open(fpath, "r", encoding="utf-8") as f:
            for lineno, line in enumerate(f, start=1):
                for match in url_pattern.finditer(line):
                    rel = os.path.relpath(fpath, ROOT_DIR)
                    violations.append(f"{rel}:{lineno}: {match.group(0)}")

    if violations:
        raise AssertionError(
            "External http:// or https:// references found in frontend files:\n  " + "\n  ".join(violations)
        )
    print(f"  OK: {len(files_to_scan)} frontend files scanned, 0 external URLs, inline data: favicon present.")


def check_static_design_lint() -> None:
    print("[1b/4] Running lightweight static design-taste & scope lint on UI HTML/CSS/JS/Data...")
    files_to_scan = _collect_frontend_files(include_hogwarts_data=False)

    lint_rules = [
        ("purple-ban", re.compile(r"#(?:7c3aed|9333ea)\b", re.IGNORECASE), "Banned violet/purple hex (#7c3aed / #9333ea)"),
        ("gradient-ban", re.compile(r"(?:linear|radial)-gradient\(", re.IGNORECASE), "Banned CSS gradient (linear-gradient / radial-gradient)"),
        ("lorem-ban", re.compile(r"lorem ipsum|dolor sit amet", re.IGNORECASE), "Placeholder copy (lorem ipsum)"),
        ("emoji-ban", re.compile(r"[\U0001F300-\U0001FAFF\u2700-\u27BF\u2600-\u26FF]"), "Emoji character in UI source"),
        ("dialogue-ban", re.compile(r"(?:\.dialogue-box|\.dialogue-choices|\[data-dialogue\]|data-dialogue=)"), "Forbidden dialogue/story flow marker (R3)"),
    ]
    comment_line_re = re.compile(r"^\s*(?://|/\*|\*|<!--)")

    violations = []
    for fpath in files_to_scan:
        rel = os.path.relpath(fpath, ROOT_DIR)
        with open(fpath, "r", encoding="utf-8") as f:
            for lineno, line in enumerate(f, start=1):
                if "taste-skill-ignore" in line:
                    continue
                for rule_id, regex, msg in lint_rules:
                    # The atlas keeps its original style constraints. The novel
                    # layers reading scrims over full-bleed illustrations.
                    if rule_id == "gradient-ban" and rel in {"story.css", "walk.css"}:
                        continue
                    if rule_id == "dialogue-ban" and rel in {"story.css", "data/story.js"}:
                        continue
                    if rule_id == "emoji-ban" and comment_line_re.match(line):
                        continue
                    match = regex.search(line)
                    if match:
                        violations.append(f"{rel}:{lineno} [{rule_id}] {msg}: {match.group(0)!r}")

    if violations:
        raise AssertionError(
            "Static design-taste / scope lint violations found:\n  " + "\n  ".join(violations)
        )
    print(f"  OK: {len(files_to_scan)} UI/data files clean for atlas and map.")


def check_data_module() -> None:
    print("[2/4] Validating data/hogwarts_data.js schema & referential integrity...")
    res = subprocess.run(
        ["node", "--input-type=module", "-e", DATA_CHECK_SCRIPT, ROOT_DIR],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        check=False,
    )
    if res.returncode != 0:
        raise AssertionError(f"hogwarts_data.js validation failed:\n{res.stdout}\n{res.stderr}")
    summary = json.loads(res.stdout.strip())
    print(f"  OK: {summary}")
    subprocess.run(["node", "tests/i18n.mjs"], cwd=ROOT_DIR, check=True)
    subprocess.run(["node", "tests/walk.mjs"], cwd=ROOT_DIR, check=True)
    subprocess.run(["node", "tests/castle_model.test.mjs"], cwd=ROOT_DIR, check=True)
    subprocess.run(["node", "tests/arrival.test.mjs"], cwd=ROOT_DIR, check=True)
    subprocess.run(["node", "tests/terrain.test.mjs"], cwd=ROOT_DIR, check=True)
    subprocess.run(["node", "tests/interior.test.mjs"], cwd=ROOT_DIR, check=True)


def wait_for_server(base_url: str, proc: subprocess.Popen, timeout: float = 10.0) -> None:
    deadline = time.monotonic() + timeout
    last_err = None
    while time.monotonic() < deadline:
        if proc.poll() is not None:
            stdout, stderr = proc.communicate()
            raise RuntimeError(
                f"server.py exited prematurely (code {proc.returncode}):\nSTDOUT:\n{stdout}\nSTDERR:\n{stderr}"
            )
        try:
            with urllib.request.urlopen(base_url + "/", timeout=1.0) as resp:
                if resp.status == 200:
                    return
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            time.sleep(0.15)
    raise RuntimeError(f"Timed out waiting for {base_url}/: {last_err}")


def check_http_assets(base_url: str) -> None:
    print("[3/4] Checking HTTP 200 & UTF-8 / binary PNG responses on served assets...")
    for path in ("/assets/parchment-bg.webp", "/assets/compass-rose.webp"):
        with urllib.request.urlopen(base_url + path, timeout=5.0) as response:
            header = response.read(12)
            assert response.status == 200 and response.headers.get_content_type() == "image/webp", path
            assert header[:4] == b"RIFF" and header[8:] == b"WEBP", path
    for path in REQUIRED_ASSETS:
        url = base_url + path
        try:
            with urllib.request.urlopen(url, timeout=5.0) as resp:
                status = resp.status
                body = resp.read()
                ctype = resp.headers.get("Content-Type", "")
        except urllib.error.HTTPError as exc:
            raise AssertionError(f"GET {url} returned HTTP {exc.code}") from exc
        if status != 200:
            raise AssertionError(f"GET {url} expected 200, got {status}")
        if not body:
            raise AssertionError(f"GET {url} returned empty body")
        try:
            body.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise AssertionError(f"GET {url} body is not valid UTF-8: {exc}") from exc
        print(f"  OK 200 {path} ({len(body)} bytes, {ctype})")

    illustrations = (
        "lake lake-tall cove ivy doors entrance entrance-tall "
        "hall hall-tall candles stairs library pear handle kitchen tower owlery "
        "passage turn unveiled room eyepiece"
    ).split()
    images = [f"story/{name}.webp" for name in illustrations]
    for folder in ("walk", "thumbnails", "landmarks", "textures"):
        images.extend(f"{folder}/{name}" for name in os.listdir(os.path.join(ROOT_DIR, "assets", folder))
                      if name.endswith(".webp"))
    for name in images:
        with urllib.request.urlopen(f"{base_url}/assets/{name}", timeout=5) as resp:
            image = resp.read()
            if resp.status != 200 or resp.headers.get_content_type() != "image/webp":
                raise AssertionError(f"Unexpected WebP response for {name}: {resp.status}, {resp.headers.get('Content-Type')}")
            if image[:4] != b"RIFF" or image[8:12] != b"WEBP":
                raise AssertionError(f"Invalid WebP signature for {name}")
    print(f"  OK 200 {len(images)} illustrations, thumbnails and textures (WebP)")

    for path in REQUIRED_BINARY_ASSETS:
        url = base_url + path
        try:
            with urllib.request.urlopen(url, timeout=5.0) as resp:
                status = resp.status
                body = resp.read()
                ctype = resp.headers.get("Content-Type", "")
        except urllib.error.HTTPError as exc:
            raise AssertionError(f"GET {url} returned HTTP {exc.code}") from exc
        if status != 200:
            raise AssertionError(f"GET {url} expected 200, got {status}")
        if not body:
            raise AssertionError(f"GET {url} returned empty binary body")
        mime_base = ctype.split(";", 1)[0].strip().lower()
        if mime_base != "image/png":
            raise AssertionError(f"GET {url} expected Content-Type image/png, got {ctype!r}")
        if not body.startswith(PNG_SIGNATURE):
            raise AssertionError(f"GET {url} does not start with valid PNG signature")
        print(f"  OK 200 {path} ({len(body)} bytes, {ctype}, PNG signature OK)")


def resolve_chrome() -> str:
    env_bin = os.environ.get("CHROME_BIN")
    if env_bin and os.path.isfile(env_bin) and os.access(env_bin, os.X_OK):
        return env_bin
    for name in ("chromium", "chromium-browser", "google-chrome"):
        found = shutil.which(name)
        if found:
            return found
    pw_candidates = sorted(
        glob.glob(os.path.expanduser("~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome")),
        reverse=True,
    )
    for cand in pw_candidates:
        if os.path.isfile(cand) and os.access(cand, os.X_OK):
            return cand
    raise FileNotFoundError(
        "Chromium binary not found. Set CHROME_BIN to a valid Chromium/Chrome executable."
    )


def run_cdp_audit(base_url: str, screenshot_dir: str, capture_enabled: bool = False) -> None:
    print("[4/4] Running headless Chromium CDP audit...")
    chrome_bin = resolve_chrome()
    os.makedirs(screenshot_dir, exist_ok=True)
    cdp_script = os.path.join(ROOT_DIR, "tests", "cdp_audit.mjs")
    env = os.environ.copy()
    env["CHROME_BIN"] = chrome_bin
    if capture_enabled and not env.get("CAPTURE_SCREENSHOT_DIR"):
        env["CAPTURE_SCREENSHOT_DIR"] = screenshot_dir

    res = subprocess.run(
        ["node", cdp_script, base_url, screenshot_dir],
        cwd=ROOT_DIR,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    if res.stdout:
        print(res.stdout.rstrip())
    if res.stderr:
        print(res.stderr.rstrip(), file=sys.stderr)
    if res.returncode != 0:
        raise AssertionError(f"cdp_audit.mjs failed with exit code {res.returncode}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Hogwarts Interactive Map app")
    parser.add_argument(
        "--screenshot-dir",
        default=None,
        help="Directory to write verification screenshots (defaults to a temporary directory cleaned on exit)",
    )
    parser.add_argument(
        "--skip-cdp",
        action="store_true",
        help="Run static, schema, and HTTP checks only without launching Chromium",
    )
    args = parser.parse_args()

    check_static_offline_integrity()
    check_static_design_lint()
    check_data_module()

    port = pick_free_port()
    base_url = f"http://127.0.0.1:{port}"
    server_script = os.path.join(ROOT_DIR, "server.py")
    assert os.path.isfile(server_script), f"Missing {server_script}"

    temp_screenshot_dir = None
    explicit_screenshot_dir = args.screenshot_dir or os.environ.get("CAPTURE_SCREENSHOT_DIR")
    screenshot_dir = explicit_screenshot_dir
    if screenshot_dir is None:
        temp_screenshot_dir = tempfile.mkdtemp(prefix="hogwarts_screenshots_")
        screenshot_dir = temp_screenshot_dir
    else:
        abs_dir = os.path.abspath(screenshot_dir)
        abs_root = os.path.abspath(ROOT_DIR)
        if abs_dir == abs_root or abs_dir.startswith(abs_root + os.sep):
            raise AssertionError(
                f"Refusing to write temp verification screenshots inside git working tree ({abs_dir}); "
                "use /home/yangtx/.gemini/antigravity/scratch/teamwork_tmp/ or /tmp/hogwarts_screenshots"
            )

    proc = subprocess.Popen(
        [sys.executable, server_script, "--host", "127.0.0.1", "--port", str(port)],
        cwd=ROOT_DIR,
        stdout=subprocess.PIPE,
        # The server logs every image request. Don't block on a full log pipe.
        stderr=None,
        text=True,
    )
    try:
        wait_for_server(base_url, proc)
        check_http_assets(base_url)
        if not args.skip_cdp:
            run_cdp_audit(base_url, screenshot_dir, capture_enabled=bool(explicit_screenshot_dir))
    finally:
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
        if temp_screenshot_dir and os.path.isdir(temp_screenshot_dir):
            shutil.rmtree(temp_screenshot_dir, ignore_errors=True)

    print("ALL VERIFICATION CHECKS PASSED.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
