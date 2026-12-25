import { byKey, regions } from './destinations.js';
import { CASTLE_FLOOR_ORDER, getAdjacentFloors } from '../data/castle_spatial.js';
import { t, locale } from './i18n.js';
import { castlePlan, castleRoof } from './castle-plan.js';
import { createModel, storey } from './castle-model.js';
import { bounds, campus, filmPlan, filmSites, renderSurvey, shore, sites } from './survey.js';

const clamp = (n,min,max) => Math.min(max, Math.max(min,n));
const isFloor = id => CASTLE_FLOOR_ORDER.includes(id);
const district = id => isFloor(id) ? 'castle' : id;
const outside = Object.entries(sites).map(([key,[x,y,level]]) => ({key,x,y,level}));
// Heights above the lawn in survey units. The tower rooms stand clear of the ridges.
const rise = id => (id==='towers' ? 10.4 : CASTLE_FLOOR_ORDER.indexOf(id)-2)*storey*campus.scale;
const roof = 12*storey*campus.scale;

export function mapLayout(region) {
  if (isFloor(region)) {
    const { drawing, pins, solid } = castlePlan(region);
    return { width:3200, height:2000, drawing, solid,
      pins:pins.map(({key,x,y,route})=>({key, x:campus.x+x*campus.scale, y:campus.y+y*campus.scale, route})) };
  }
  if (region === 'film') {
    return { width:3200, height:2000, drawing:filmPlan(),
      pins:Object.entries(filmSites).map(([key,[x,y]])=>({key,x,y})) };
  }
  const pins = region==='world' ? outside : outside.filter(pin=>byKey.get(pin.key).region===region);
  return { width:3200, height:2000, pins };
}

export function createMap(showPlace) {
  const $ = id => document.getElementById(id);
  const camera = $('map-camera'), sheet = $('map-sheet'), names = $('map-names');
  const floor = $('map-floor'), card = $('map-place');
  const tabs = document.querySelectorAll('[data-layer]');
  const pointers = new Map();
  let selected, region, plan, building, returnView;
  let showLabels = true;
  let pins = [], controls = [], width, height, scale, fit, x, y, viewport;
  let start, dragged, settle;
  // In relief the flat view is tipped about the middle of the screen.
  let solid = false, orbit, tilt = 54, bearing = -18, optics = '', lens, reach, drop = 0;
  let model, built, tween = 0, shown = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const navTime = parseFloat(getComputedStyle(camera).getPropertyValue('--t-nav'));

  function init() {
    sheet.innerHTML = `<svg class="land" viewBox="0 0 3200 2000" aria-hidden="true">
      <path data-water d="${shore}" fill="transparent"/><g id="building"></g>
      <g id="castle-roof" fill="none" stroke="#805239"
         transform="translate(${campus.x} ${campus.y}) scale(${campus.scale})">${castleRoof()}</g></svg>`;
    building = $('building');
    // Let the browser cache terrain as one scalable image. Only the school,
    // lettering and the active room change while panning and moving between floors.
    const image = new Image(4080,2880);
    const terrain = renderSurvey();
    const svg = `<svg xmlns="${building.namespaceURI}" viewBox="-440 -440 4080 2880">${terrain}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    image.alt = '';
    image.draggable = false;
    image.onload = () => URL.revokeObjectURL(url);
    image.onerror = () => {
      URL.revokeObjectURL(url);
      image.remove();
      building.insertAdjacentHTML('beforebegin',terrain);
    };
    sheet.prepend(image);
    image.src = url;
    floor.replaceChildren(...CASTLE_FLOOR_ORDER.map(id => new Option(t(regions[id]),id)));
    floor.value = '1f';
  }

  function setFloor(id) {
    if (plan?.id === id) return;
    plan = { ...mapLayout(id), id };
    if (id === 'film') building.removeAttribute('transform');
    else {
      building.setAttribute('transform', `translate(${campus.x} ${campus.y}) scale(${campus.scale})`);
      floor.value = id;
      const { above, below } = getAdjacentFloors(id);
      $('upper-floor').disabled = !above;
      $('lower-floor').disabled = !below;
    }
    building.innerHTML = plan.drawing;
    lettering();
  }

  function aim() {
    reach = 1.5*Math.max(width,height);
    optics = `translate(${width/2}px,${height/2}px) perspective(${reach}px) ` +
      `rotateX(${tilt}deg) rotateZ(${bearing}deg) translate(${-width/2}px,${-height/2}px)`;
    lens = new DOMMatrix(optics);
  }

  // Where a point of the screen falls on the flat view, h above its plane.
  function flat(sx, sy, h=0) {
    if (!solid) return [sx,sy];
    const m = DOMMatrix.fromMatrix(lens);
    m.m41 += m.m31*h; m.m42 += m.m32*h; m.m44 += m.m34*h;
    m.m13 = m.m23 = m.m43 = m.m31 = m.m32 = m.m34 = 0;
    m.m33 = 1;
    const p = m.inverse().transformPoint(new DOMPoint(sx,sy));
    return [p.x/p.w, p.y/p.w];
  }

  function spot(pin) {
    const fx = x+pin.x*scale, fy = y+pin.y*scale;
    if (!solid) return [fx,fy];
    const high = pin.key==='castle' ? model ? roof : 0 : pin.level===undefined && isFloor(plan.id) ? rise(plan.id) : 0;
    const p = lens.transformPoint(new DOMPoint(fx,fy,(high-drop)*scale));
    return p.w>0 ? [p.x/p.w,p.y/p.w] : [-99,-99];
  }

  // The chosen floor stays in the plane of the screen and the grounds sink
  // beneath it, so a room keeps its place while the reader changes floors.
  function stack() {
    drop = solid && isFloor(region) ? rise(region) : 0;
    sheet.classList.toggle('solid',solid);
    sheet.classList.toggle('below',drop<0);
    sheet.style.setProperty('--lift',drop+'px');
    $('map-model').hidden = !(solid && model);
  }

  function namePin(key, button) {
    const stop = byKey.get(key);
    let title = key === 'castle' ? t('霍格沃茨城堡') : stop.name;
    if (key === 'hogsmeade-village' && region !== 'hogsmeade') title = t('霍格莫德村');
    button.querySelector('span').textContent = title;
    button.setAttribute('aria-label', stop?.featured ? title + ' · ' + t('原著景点') : title);
    if (stop) button.setAttribute('aria-pressed', key === selected);
  }

  function lettering() {
    const castle = {key:'castle',x:1550,y:490,level:0};
    pins = [castle,...outside.map(pin=>({...pin})),...plan.pins];
    const view = new DOMMatrixReadOnly(getComputedStyle(sheet).transform);
    names.replaceChildren();
    for (const pin of pins) {
      const [px,py] = solid ? spot(pin) : [view.e+pin.x*view.a,view.f+pin.y*view.a];
      const { key } = pin;
      const isCastle = key === 'castle';
      const button = document.createElement('button');
      pin.button = button;
      pin.zone = building.querySelector(`[data-room="${key}"]`);
      button.className = 'map-pin outside';
      button.style.transform = `translate3d(${px}px,${py}px,0)`;
      button.dataset.pin = key;
      const area = ['castle','lake','forbidden-forest','hogsmeade-village'].includes(key);
      pin.area = area;
      button.classList.toggle('area-name',area);
      button.classList.toggle('inside',pin.level === undefined);
      pin.featured = byKey.get(key)?.featured;
      const title = document.createElement('b');
      title.className = 'pin-title';
      if (pin.featured) {
        button.classList.add('landmark');
        title.innerHTML = '<svg class="icon bookmark" aria-hidden="true"><use href="#i-book"/></svg>';
      }
      title.append(document.createElement('span'));
      button.append(title);
      namePin(key,button);
      if (area && locale !== 'en') {
        const english = document.createElement('small');
        english.lang = 'en';
        english.textContent = isCastle ? 'Hogwarts Castle' : key==='hogsmeade-village' ? 'Hogsmeade' : byKey.get(key).en;
        button.append(english);
      }
      button.onfocus = () => { if (button.matches(':focus-visible')) reveal(pin); };
      names.append(button);
    }
    measure();
  }

  function measure() {
    width = camera.clientWidth;
    height = camera.clientHeight;
    fit = Math.min(width/3200,height/2000);
    for (const {button} of pins) button.classList.remove('compact');
    for (const pin of pins) {
      pin.w = pin.button.offsetWidth;
      pin.h = pin.button.offsetHeight;
    }
    aim();
    reserveControls();
  }

  // A raised floor hides the lawn behind it, and so does the castle. Its
  // walls are tried at a few heights up to the eaves.
  function eclipsed(px, py, high=0) {
    const [left,top,w,h] = bounds.castle;
    const [fx,fy] = flat(px,py,high*scale);
    const sx = (fx-x)/scale-left, sy = (fy-y)/scale-top;
    return sx>0 && sx<w && sy>0 && sy<h;
  }

  function reserveControls() {
    const view = camera.getBoundingClientRect();
    controls = [...document.querySelectorAll('.map-layers, .map-search, #map-tools, .map-zoom, .map-levels, .map-levels span, .map-brand, #map-place')]
      .map(el=>el.getBoundingClientRect()).filter(r=>r.width)
      .map(r=>({ x:r.left-view.left+r.width/2, y:r.top-view.top+r.height/2, w:r.width/2+4, h:r.height/2+4 }));
    // When a card covers part of the sheet, pinch, zoom and automatic floor
    // selection use the same visible centre that we used to locate its pin.
    let left = 12, right = width - 60, bottom = height - 32;
    const top = (floor.parentElement.hidden ? document.querySelector('.map-bar') :
      floor.parentElement).getBoundingClientRect().bottom + 8;
    if (!card.hidden) {
      const box = card.getBoundingClientRect();
      if (box.width > width * .7) bottom = box.top - 8;
      else if (box.left < width/2) left = box.right + 8;
      else right = box.left - 8;
    }
    viewport = { left, right, top, bottom, cx: (left+right)/2, cy: (top+bottom)/2 };
  }

  function underControl(cx, cy, w, h) {
    return controls.some(b => Math.abs(b.x-cx)<b.w+w && Math.abs(b.y-cy)<b.h+h);
  }

  function setRegion(next) {
    const rename = (next==='hogsmeade') !== (region==='hogsmeade');
    region = next;
    sheet.dataset.region = next;
    sheet.classList.toggle('close-up', isFloor(next) || next==='film');
    floor.parentElement.hidden = !isFloor(next);
    for (const tab of tabs) tab.setAttribute('aria-pressed',tab.dataset.layer === district(next));
    if (isFloor(next) || next === 'film') setFloor(next);
    else if (!plan || plan.id === 'film') setFloor(floor.value);
    if (rename) {
      const village = pins.find(pin=>pin.key==='hogsmeade-village');
      namePin(village.key,village.button);
      village.button.classList.remove('compact');
      village.w = village.button.offsetWidth;
    }
    stack();
  }

  function labels() {
    if (!tween) layout();
  }

  function layout() {
    const indoor = isFloor(region) || region === 'film';
    const boxes = [];
    const level = scale>1.05 || region==='hogsmeade' ? 2 : scale>.57 || region==='grounds' ? 1 : 0;
    // Reserve the chosen label first. Show a few illustrated landmarks even
    // at overview scale, then use collision detection for the smaller names.
    const priority = selected && pins.find(pin => pin.key === selected);
    const ordered = priority ? [priority, ...pins.filter(p => p !== priority)] : pins;
    for (const pin of ordered) {
      const {key,button} = pin;
      const focus = selected === key;
      const room = pin.level === undefined;
      const overview = key === 'event-harry-patronus' || key === 'whomping-willow';
      const visible = room ? indoor : key==='castle' ? !indoor : focus || overview || pin.level <= level;
      const [px,py] = spot(pin);
      const off = !visible || px<5 || px>width-5 || py<5 || py>height-5 ||
        !room && !focus && key!=='castle' && (drop>0 ? eclipsed(px,py) :
          solid && model && !indoor && [.2,.4,.6].some(part=>eclipsed(px,py,part*roof)));
      button.classList.toggle('outside',off);
      button.tabIndex = visible && showLabels ? 0 : -1;
      // A newly visible name must start at its old geographic position.
      if (off) {
        button.style.transform = `translate3d(${px}px,${py}px,0)`;
        continue;
      }
      const w = pin.w/2+2, h = pin.h/2;
      const cx = clamp(px,w+12,width-w-12);
      const shift = room || pin.area ? 0 : Math.min(39,14+scale*17);
      const blocked = cy => cy<h || cy>height-h ||
        underControl(cx,cy,w,h) ||
        boxes.some(b=>Math.abs(b.x-cx)<b.w+w && Math.abs(b.y-cy)<b.h+h-5);
      let cy = py+shift;
      if (shift && blocked(cy)) cy = py-shift;
      const compact = blocked(cy);
      if (compact && (underControl(px,py,14,14) ||
          boxes.some(b=>Math.abs(b.x-px)<b.w+9 && Math.abs(b.y-py)<b.h+9))) {
        button.classList.add('outside');
        button.style.transform = `translate3d(${px}px,${py}px,0)`;
        continue;
      }
      button.classList.toggle('compact',compact);
      button.style.transform = `translate3d(${compact?px:cx}px,${compact?py:cy}px,0)`;
      boxes.push(compact ? {x:px,y:py,w:9,h:9} : {x:cx,y:cy,w,h});
    }
  }

  function settleCamera() {
    if (sheet.getAnimations().length) return;
    sheet.style.willChange = '';
    camera.classList.remove('glide');
  }
  sheet.ontransitionend = event => {
    if (event.target === sheet) settleCamera();
  };

  function project(animate=false, follow=false) {
    // Reuse the drawn surface in motion, then let the browser rasterise
    // the vectors at the final zoom so fine pen strokes stay sharp.
    if (animate || follow) {
      clearTimeout(settle);
      sheet.style.willChange = 'transform';
      settle = setTimeout(settleCamera, navTime);
    }
    // Leave room to move a station at the edge clear of the place preview.
    const margin = selected ? Math.max(width,height)/2 : Math.min(160,410*scale);
    const bound = (v,size,span) => {
      const edge = Math.min(0,(size-span)/2);
      return clamp(v,(size-span)/2+edge-margin,(size-span)/2-edge+margin);
    };
    x = bound(x,width,3200*scale);
    y = bound(y,height,2000*scale);
    if (follow) {
      const [fx,fy] = selected ? flat(viewport.cx,viewport.cy) : [width/2, height/2];
      const cx = (fx-x)/scale, cy = (fy-y)/scale;
      const close = scale>=Math.max(.65,Math.min(width/1200,height/780));
      const overSchool = cx>1090 && cx<2010 && cy>428 && cy<1050;
      let next = 'world';
      if (close && overSchool && (!solid || isFloor(region) || region==='film')) next = plan.id;
      else if (scale>overviewScale()*1.15) next = cx>1950 && cy>916 ? 'hogsmeade' : 'grounds';
      if (next!==region) {
        const previousLayer = byKey.get(selected)?.region;
        setRegion(next);
        if ((isFloor(previousLayer) || previousLayer === 'film') && previousLayer !== region) preview(null);
      }
    }
    camera.classList.toggle('glide',animate && !solid);
    cancelAnimationFrame(tween);
    tween = 0;
    if (solid && animate && !still.matches) travel();
    else paint();
  }

  function paint() {
    const view = solid
      ? `${optics} translate3d(${x}px,${y}px,${-drop*scale}px) scale3d(${scale},${scale},${scale})`
      : `translate3d(${x}px,${y}px,0) scale(${scale})`;
    sheet.style.transform = view;
    layout();
    $('closer').disabled = scale>=5;
    $('farther').disabled = scale<=fit;
    shown = [x,y,scale,tilt,bearing,drop];
    if (solid) model?.draw(new DOMMatrix(view).translate(campus.x,campus.y).scale3d(campus.scale),width,height,reach,
      region==='film' ? null : isFloor(region) ? { id:region, z:rise(region)/campus.scale, ...plan.solid } : undefined);
  }

  // The model is drawn by script, so in relief the camera moves by script as
  // well. The view state holds the destination between frames.
  function travel() {
    const from = shown, to = [x,y,scale,tilt,bearing,drop], began = performance.now();
    (function step(now) {
      const k = Math.min(1,(now-began)/navTime), eased = 1-(1-k)**3;
      [x,y,scale,tilt,bearing,drop] = to.map((v,i) => from[i]+(v-from[i])*eased);
      aim();
      paint();
      [x,y,scale,tilt,bearing,drop] = to;
      aim();
      tween = k<1 && requestAnimationFrame(step);
    })(began);
  }

  function overviewScale() {
    return Math.max(fit,Math.min(width/1600,height/2050));
  }

  function frame(animate) {
    const [left,top,w,h] = bounds[district(region)];
    const phone = width<=860 && height>530;
    const available = height-(height<460 ? 74 : phone ? 224 : 118);
    scale = Math.max(fit,Math.min(available/h,width/w*(width<520?2:1.2)));
    if (region==='world') scale = overviewScale();
    x = width/2-(left+w/2)*scale;
    y = height/2-(top+h/2)*scale+(phone && isFloor(region) ? 48 : 0);
    project(animate);
  }

  function zoom(value,cx=selected ? viewport.cx : width/2,cy=selected ? viewport.cy : height/2,animate=true) {
    returnView = null;
    const next = clamp(value,fit,5);
    [cx,cy] = flat(cx,cy);
    x = cx+(x-cx)*next/scale;
    y = cy+(y-cy)*next/scale;
    scale = next;
    project(animate,true);
  }

  function takeControl() {
    if (tween) {
      cancelAnimationFrame(tween);
      tween = 0;
      [x,y,scale,tilt,bearing] = shown;
      return aim();
    }
    if (solid || !sheet.getAnimations().length) return;
    const matrix = new DOMMatrixReadOnly(getComputedStyle(sheet).transform);
    x = matrix.e;
    y = matrix.f;
    scale = matrix.a;
  }

  function reserveCard() {
    $('terrain').style.setProperty('--preview-height',card.offsetHeight+'px');
    reserveControls();
  }

  // Keep the selected location in the unobstructed part of the map.
  // Only a move made for the card is undone on dismissal. User pans stay put.
  function reveal(pin, center = false, animate = true) {
    if (!pin) return;
    const { left, right, top, bottom, cx, cy } = viewport;
    const [px,py] = spot(pin);
    const pad = pin.w/2+5, gap = pin.h/2+8;
    if (!center && px>left+pad && px<right-pad && py>top+gap && py<bottom-gap &&
        !underControl(px,py,pad,gap)) return;
    if (!center && selected && !returnView) returnView = [x,y];
    const plane = pin.level === undefined ? 0 : -drop * scale;
    const [fx,fy] = flat(cx, cy, plane);
    x = fx-pin.x*scale;
    y = fy-pin.y*scale;
    project(animate);
  }

  function preview(key, index = 0, center = false, animate = true) {
    const pin = pins.find(pin => pin.key === key);
    const stop = byKey.get(key);
    selected = key;
    for (const marker of pins) {
      if (marker.key !== 'castle') marker.button.setAttribute('aria-pressed',marker === pin);
      marker.zone?.classList.toggle('chosen',marker === pin);
    }
    if (pin) card.dataset.side = spot(pin)[0] < width/2 ? 'right' : 'left';
    showPlace(stop, index);
    reserveCard();
    if (stop) reveal(pin, center, animate);
    else if (returnView) {
      [x,y] = returnView;
      returnView = null;
      project(animate);
    }
    labels();
  }

  function browse(layer, animate = true) {
    returnView = null;
    setRegion(layer);
    preview(null);
    frame(animate);
  }

  function locate(key, index = 0, animate = true) {
    const layer = byKey.get(key).region;
    returnView = null;
    setRegion(layer);
    frame(false);
    preview(key, index, true, animate);
    if (animate) $('dismiss').focus({preventScroll:true});
  }

  // Labels are offset from the thing they name. A tap on the roof or shore
  // beneath the lettering should select the same place.
  function featureAt(event) {
    const view = sheet.getBoundingClientRect();
    const [fx,fy] = flat(event.clientX,event.clientY,-drop*scale);
    const visibleScale = solid ? scale : view.width/3200;
    const px = solid ? (fx-x)/scale : (event.clientX-view.left)/visibleScale;
    const py = solid ? (fy-y)/scale : (event.clientY-view.top)/visibleScale;
    let nearest, limit = Math.max(35,20/visibleScale);
    for (const pin of pins) {
      if (pin.zone || pin.button.tabIndex<0) continue;
      const d = Math.hypot(px-pin.x,py-pin.y);
      if (d<limit) {
        nearest = pin.key;
        limit = d;
      }
    }
    if (nearest) return nearest;
    if (sheet.querySelector('[data-water]').isPointInFill(new DOMPoint(px,py))) return 'lake';
    const [pitchX,pitchY] = sites['quidditch-pitch'];
    if (Math.hypot((px-pitchX)/232,(py-pitchY)/148)<1) return 'quidditch-pitch';
    if (region!=='film' && !isFloor(region) && px>1225 && px<1865 && py>545 && py<945) return 'castle';
  }

  for (const tab of tabs) tab.onclick = () => {
    const layer = tab.dataset.layer==='castle' ? floor.value : tab.dataset.layer;
    browse(layer);
  };
  // Floors share one footprint. Keep the spot under the reader's finger.
  function changeFloor(layer) {
    returnView = null;
    setRegion(layer);
    preview(null);
    if (solid) project(true);
  }
  floor.onchange = () => changeFloor(floor.value);
  $('upper-floor').onclick = () => changeFloor(getAdjacentFloors(region).above);
  $('lower-floor').onclick = () => changeFloor(getAdjacentFloors(region).below);
  function selectAt(event) {
    const marker = event.target.closest('[data-pin], [data-room]');
    // The towers stand well clear of their own footprint on the lawn.
    const box = camera.getBoundingClientRect();
    // Trees and peaks stand in the model too, on its own ground: only what rises over the castle is the castle.
    const cx = event.clientX-box.left, cy = event.clientY-box.top;
    const raised = solid && !isFloor(region) && region!=='film' && model?.hit(cx,cy) &&
      [0,.3,.6,.9,1.2,1.5].some(part=>eclipsed(cx,cy,part*roof));
    const key = marker?.dataset.pin ?? marker?.dataset.room ?? (raised ? 'castle' : featureAt(event));
    if (key==='castle') return browse(floor.value);
    if (!key) return preview(null);
    if (key === selected) return;
    preview(key);
    if (!event.detail && event.type === 'click') $('dismiss').focus({ preventScroll:true });
  }
  // A tap after a pan need not produce a synthetic click. Handle pointing
  // at release, and leave click for keyboards and assistive activation.
  camera.onclick = event => { if (!event.detail) selectAt(event); };
  // A touch release can put the new card under that very finger. Suppress
  // the browser's later compatibility click on the illustration or its links.
  camera.addEventListener('touchend', event => {
    if (event.cancelable) event.preventDefault();
  }, { passive: false });
  function dismiss() {
    const button = pins.find(pin => pin.key === selected)?.button;
    const keyboard = card.contains(document.activeElement);
    preview(null);
    if (keyboard) (button && showLabels && !button.classList.contains('outside') ? button : $('find')).focus({preventScroll:true});
  }
  $('dismiss').onclick = dismiss;
  $('labels').onclick = () => {
    showLabels = !showLabels;
    names.hidden = !showLabels;
    $('labels').setAttribute('aria-pressed', showLabels);
    if (showLabels) {
      measure();
      labels();
    }
  };
  $('closer').onclick = () => zoom(scale*1.4);
  $('farther').onclick = () => zoom(scale/1.4);
  $('recenter').onclick = () => {
    returnView = null;
    [tilt,bearing] = [54,-18];
    aim();
    frame(true);
  };
  $('solid').onclick = () => {
    returnView = null;
    solid = !solid;
    $('solid').setAttribute('aria-pressed',solid);
    // The sheet tips at once. The model stands up on it when its photographs have arrived.
    built ??= createModel($('map-model')).then(made => {
      model = made;
      stack();
      if (solid && !tween) paint();
    });
    stack();
    // Tip the sheet up from where it lies.
    shown = [x,y,scale,0,0,drop];
    project(true);
  };
  camera.oncontextmenu = event => { if (solid) event.preventDefault(); };
  camera.onwheel = event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    takeControl();
    const rect = camera.getBoundingClientRect();
    const delta = event.deltaY * (event.deltaMode ? 16 : 1);
    zoom(scale * Math.exp(-delta * .002), event.clientX - rect.left, event.clientY - rect.top, false);
  };

  function gesture() {
    const [a, b = a] = pointers.values();
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      turn: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) * 180 / Math.PI,
      gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
  }
  camera.onpointerdown = event => {
    // In relief the right button, or Shift, turns the map instead of moving it.
    orbit = solid && (event.button === 2 || event.shiftKey);
    if (event.button && !orbit) return;
    // A layer change can remove the old capture target during a drag.
    if (event.isPrimary) pointers.clear();
    if (pointers.size >= 2) return;
    dragged = pointers.size > 0;
    pointers.set(event.pointerId, event);
    (event.target.closest('button, [data-room]') ?? camera).setPointerCapture(event.pointerId);
    start = gesture();
  };
  camera.onpointermove = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, event);
    const next = gesture();
    if (!dragged && pointers.size === 1 && Math.hypot(next.x - start.x, next.y - start.y) < 5) return;
    if (!dragged) takeControl();
    returnView = null;
    dragged = true;
    if (orbit) {
      bearing += (next.x - start.x) * .3;
      tilt = clamp(tilt - (next.y - start.y) * .3, 0, 65);
      aim();
      start = next;
      return project();
    }
    // Keep the ground that was under the finger under the finger.
    const from = flat(start.x, start.y), to = flat(next.x, next.y);
    x += to[0] - from[0];
    y += to[1] - from[1];
    if (start.gap && next.gap) {
      if (solid) {
        bearing += (next.turn - start.turn + 540) % 360 - 180;
        aim();
      }
      const rect = camera.getBoundingClientRect();
      zoom(scale * next.gap / start.gap, next.x - rect.left, next.y - rect.top, false);
    } else project(false, true);
    start = next;
  };
  camera.onpointerup = camera.onlostpointercapture = camera.onpointercancel = event => {
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size) start = gesture();
    else if (event.type === 'pointerup' && !dragged && event.isPrimary && !event.button &&
        Math.hypot(event.clientX-start.x, event.clientY-start.y) < 5) selectAt(event);
  };

  new ResizeObserver(() => {
    if (plan && camera.clientWidth && (width!==camera.clientWidth || height!==camera.clientHeight)) {
      returnView = null;
      measure();
      frame(false);
      if (selected) reveal(pins.find(pin=>pin.key===selected), true, false);
    }
  }).observe(camera);
  const clearance = new ResizeObserver(() => {
    if (!plan || !camera.clientWidth) return;
    reserveCard();
    labels();
  });
  for (const el of [card, floor.parentElement, $('map-tools')]) clearance.observe(el);

  return {
    locate,
    refreshCard() {
      reserveCard();
      labels();
    },
    show(stop, index) {
      init();
      if (stop) locate(stop.key, index, false);
      else browse('world', false);
    },
    translate() {
      for (const option of floor.options) option.textContent = t(regions[option.value]);
      lettering();
      reserveCard();
      project();
    },
    keydown(event) {
      if (event.key==='+' || event.key==='=') $('closer').click();
      if (event.key==='-') $('farther').click();
      if (event.key==='0') $('recenter').click();
      if (event.key==='Escape' && selected) dismiss();
    },
  };
}
