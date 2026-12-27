import { byKey, destinations, regions } from './destinations.js';
import { CASTLE_FLOOR_ORDER, getAdjacentFloors } from '../data/castle_spatial.js';
import { t, locale } from './i18n.js';
import { castlePlan, castleRoof, storey, towerTops, windowView } from './castle-plan.js';
import { bounds, cacheSurvey, campus, filmPlan, filmSites, renderSurvey, shore, sites } from './survey.js';
import { lakeLevel, surface } from './relief.js';
import { arrivals, drawTrail, placeJourney, presentJourney } from './arrival.js';

const clamp = (n,min,max) => Math.min(max, Math.max(min,n));
const isFloor = id => CASTLE_FLOOR_ORDER.includes(id);
const district = id => isFloor(id) ? 'castle' : id;
const outside = Object.entries(sites).map(([key,[x,y,level]]) => ({key,x,y,level}));
// Heights above the lawn in survey units. The tower rooms stand clear of the ridges.
const rise = id => (id==='towers' ? 10.4 : CASTLE_FLOOR_ORDER.indexOf(id)-2)*storey*campus.scale;
const roof = Math.max(...towerTops.map(t=>t.altitude));
const exteriorViews = {
  lake:  { x:1588, y:625, high:118, tilt:77, bearing:157, width:1100, height:833 },
  gate:  { x:1535, y:825, high:144, tilt:73, bearing:-22, width:1040, height:675 },
  above: { x:1550, y:735, high:40, tilt:12, bearing:0, width:925, height:610 },
  film: { x:1520, y:745, high:193, tilt:70, bearing:14, width:1100, height:792,
    film:['clock-tower','central-tower','moving-staircases','viaduct','covered-bridge'] },
  shore: { x:1592, y:589, high:169, tilt:77, bearing:155, width:995, height:870,
    film:['dark-tower','bridge-24','central-tower'] },
  clock: { x:1215, y:801, high:154, tilt:73, bearing:26, width:580, height:574,
    film:['clock-tower','covered-bridge','stone-circle'] },
  viaduct: { x:1714, y:855, high:82, tilt:74, bearing:31, width:710, height:511,
    film:['viaduct','entrance-courtyard'] },
  cloister: { x:1545, y:875, high:93, tilt:42, bearing:12, width:295, height:187,
    film:['entrance-courtyard'] },
};
const windowNames = { dormitory:'格兰芬多塔窗', office:'防御术办公室窗前' };
const tops = new Map(towerTops.map(p=>[p.key,p]));

export function mapLayout(region) {
  if (isFloor(region)) {
    const { drawing, pins, solid } = castlePlan(region);
    return { width:3200, height:2000, drawing, solid,
      pins:pins.map(({key,x,y,route})=>({key, x:campus.x+x*campus.scale, y:campus.y+y*campus.scale, route})) };
  }
  if (region === 'film') {
    return { width:3200, height:2000, drawing:filmPlan(),
      pins:Object.entries(filmSites).map(([key,[x,y,altitude]])=>({key,x,y,altitude})) };
  }
  const pins = region==='world' ? outside : outside.filter(pin=>byKey.get(pin.key).region===region);
  return { width:3200, height:2000, pins };
}

export function createMap(showPlace, shareView) {
  const $ = id => document.getElementById(id);
  const camera = $('map-camera'), sheet = $('map-sheet'), names = $('map-names');
  const floor = $('map-floor'), card = $('map-place'), rooms = $('room-pick');
  const tabs = document.querySelectorAll('[data-layer]');
  const viewpoints = document.querySelectorAll('[data-view]');
  const trail = $('map-route'), marks = $('route-marks'), guide = $('journey');
  const pointers = new Map();
  let selected, region, plan, building, returnView, exterior, viewName, journey, beforeJourney;
  let lastRoom, lastView, lastLight;
  const scenery=$('light-pick');
  let showLabels = true, closeLabels = false, overviewZoom = false;
  let pins = [], controls = [], width, height, scale, fit, x, y, viewport;
  let start, dragged, settle, ink;
  // In relief the flat view is tipped about the middle of the screen.
  let solid = false, orbit, tilt = 54, bearing = -18, optics = '', lens, reach, drop = 0;
  let model, loading, modelNotice, tween = 0, shown = [];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // A reader can change the system motion preference while the map is open.
  const navTime = parseFloat(getComputedStyle(camera).getPropertyValue('--t-nav')) || 360;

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
    image.onload = () => {
      URL.revokeObjectURL(url);
      ink=cacheSurvey(image);
      if (plan) ink?.(x,y,scale,width,height,!solid && !tween);
    };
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

  function roomMenu() {
    const label=new Option(t('室内近景'),'');
    label.disabled=true;
    rooms.replaceChildren(label,new Option(t('查看整层'),'*'));
    const groups=new Map();
    for (const stop of destinations) if (isFloor(stop.region)) {
      if (!groups.has(stop.region)) {
        const group=document.createElement('optgroup');
        group.label=stop.floor;
        rooms.append(group);
        groups.set(stop.region,group);
      }
      groups.get(stop.region).append(new Option(stop.name,stop.key));
    }
  }

  function roomView() {
    const stop=byKey.get(viewName);
    return solid && isFloor(region) && stop?.region===region ? stop : undefined;
  }

  function framing() {
    const view=solid && Object.hasOwn(exteriorViews,viewName) ? viewName : undefined;
    return {room:roomView(),view,light:view && scenery.value};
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
    if (windowNames[viewName]) reach=Math.min(reach,windowView(viewName).distance*4.9,width*(viewName==='office'?1.25:2.55));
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

  function pinHeight(pin) {
    if (pin.crown && solid && model && !isFloor(region) && region!=='film') return pin.crown.altitude;
    if (pin.altitude!==undefined) return model ? pin.altitude : 0;
    if (pin.level===undefined) return isFloor(plan.id) ? rise(plan.id) : 0;
    if (!model) return 0;
    if (pin.key==='castle') return roof;
    if (pin.key==='cove') return lakeLevel+14;
    return surface(pin.x,pin.y);
  }

  function spot(pin) {
    if (model && solid && pin.key==='castle') {
      // Keep the name clear of the silhouette even when its lakeside and
      // entrance facades change places. Anchor it to the actual crowns.
      const tips = towerTops.map(({x,y,altitude})=>projectPoint([x,y,altitude])).filter(Boolean);
      const middle=projectPoint([1550,735,roof]);
      if (tips.length && middle) return [middle[0],Math.min(...tips.map(p=>p[1]))-30];
    }
    return projectPoint([pin.x,pin.y,pinHeight(pin)]) ?? [-99,-99];
  }

  function projectPoint([px,py,high]) {
    const fx = x+px*scale, fy = y+py*scale;
    if (!solid) return [fx,fy];
    const p = lens.transformPoint(new DOMPoint(fx,fy,(high-drop)*scale));
    return p.w>.08 ? [p.x/p.w,p.y/p.w] : null;
  }

  // The chosen floor stays in the plane of the screen and the grounds sink
  // beneath it, so a room keeps its place while the reader changes floors.
  function stack() {
    drop = solid && isFloor(region) ? rise(region) : 0;
    sheet.classList.toggle('solid',solid);
    sheet.classList.toggle('below',drop<0);
    sheet.style.setProperty('--lift',drop+'px');
    $('map-model').hidden = !(solid && model);
    const toggle=$('solid');
    toggle.setAttribute('aria-busy',solid && !!loading);
    toggle.title=!solid || model ? t('立体视图') :
      loading ? t('正在绘制立体地图') : t('模型暂不可用，当前为倾斜地图');
    if (modelNotice && (!solid || model || loading || isFloor(region))) clearModelNotice();
    const film=region==='film';
    $('visit-castle').hidden=solid;
    $('viewpoints').hidden = !solid || isFloor(region) || film && !model;
    for (const button of viewpoints) button.hidden=button.hasAttribute('data-film-view')!==film;
    $('cutaway').hidden=film;
    $('window-view').hidden = !model || film;
    const light=$('light');
    light.hidden=!solid || !model || isFloor(region);
    $('world').classList.toggle('night',scenery.value==='night' && !light.hidden);
    const symbol={day:'sun',night:'moon',snow:'snow'}[scenery.value];
    light.querySelector('use').setAttribute('href','#i-'+symbol);
    light.querySelector('span').textContent=scenery.selectedOptions[0].textContent;
    $('room-view').hidden = !solid || !isFloor(region) || !!journey;
    if (!$('room-view').hidden && !rooms.length) roomMenu();
    $('exterior').hidden = !solid || !isFloor(region);
  }

  function namePin(key, button) {
    const stop = byKey.get(key);
    let title = key === 'castle' ? t('霍格沃茨城堡') : stop.name;
    if (key==='lake' && locale==='en') title='Black Lake';
    if (key === 'hogsmeade-village' && region !== 'hogsmeade') title = t('霍格莫德村');
    button.querySelector('span').textContent = title;
    button.setAttribute('aria-label', stop?.featured ? title + ' · ' + t('原著景点') : title);
    if (stop) button.setAttribute('aria-pressed', key === selected);
  }

  function lettering() {
    const castle = {key:'castle',x:1550,y:350,level:0};
    const turrets=plan.id==='towers' || plan.id==='film' ? [] :
      towerTops.map(({key,x,y})=>({key,x,y,exteriorOnly:true}));
    // The boathouse on the film sheet is not the book's underground landing.
    const grounds=plan.id==='film' ? outside.filter(p=>p.key!=='cove') : outside;
    pins = [castle,...grounds.map(pin=>({...pin})),...plan.pins,...turrets];
    const view = new DOMMatrixReadOnly(getComputedStyle(sheet).transform);
    names.replaceChildren();
    for (const pin of pins) {
      pin.crown=tops.get(pin.key);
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
    controls = [...document.querySelectorAll('.map-layers, .map-search, #map-tools, .map-zoom, .map-levels, .map-levels span, .map-guide, .map-brand, #map-place, #journey')]
      .map(el=>el.getBoundingClientRect()).filter(r=>r.width)
      .map(r=>({ x:r.left-view.left+r.width/2, y:r.top-view.top+r.height/2, w:r.width/2+4, h:r.height/2+4 }));
    // When a card covers part of the sheet, pinch, zoom and automatic floor
    // selection use the same visible centre that we used to locate its pin.
    let left = 12, right = width - (journey ? 14 : 60), bottom = height - 32;
    const top = (floor.parentElement.hidden ? document.querySelector('.map-bar') :
      floor.parentElement).getBoundingClientRect().bottom + 8;
    if (!card.hidden) {
      const box = card.getBoundingClientRect();
      if (box.width > width * .7) bottom = box.top - 8;
      else if (box.left < width/2) left = box.right + 8;
      else right = box.left - 8;
    }
    if (journey && card.hidden) bottom=guide.getBoundingClientRect().top-6;
    viewport = { left, right, top, bottom, cx: (left+right)/2, cy: (top+bottom)/2 };
  }

  function underControl(cx, cy, w, h) {
    return controls.some(b => Math.abs(b.x-cx)<b.w+w && Math.abs(b.y-cy)<b.h+h);
  }

  function setRegion(next) {
    if (solid && isFloor(next) && !isFloor(region) && region) {
      // A section has its own readable angle. Keep the complete outdoor camera,
      // without any temporary displacement used to fit a place card.
      exterior = { region, pos:returnView ?? [x,y], scale, tilt, bearing, viewName, width, height };
      tilt = Math.min(36,tilt);
      bearing = 0;
      aim();
    }
    if (!isFloor(next)) exterior = null;
    if (next!==region && roomView()) viewName=null;
    const rename = (next==='hogsmeade') !== (region==='hogsmeade');
    region = next;
    sheet.dataset.region = next;
    sheet.classList.toggle('close-up', isFloor(next) || next==='film');
    floor.parentElement.hidden = !isFloor(next) || !!journey;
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
    const closeUp=roomView();
    const letters=closeUp ? closeLabels : showLabels;
    if (names.hidden===letters) {
      names.hidden=!letters;
      $('labels').setAttribute('aria-pressed',letters);
      if (letters) measure();
    }
    const showTrail=journey || selected==='cove';
    trail.toggleAttribute('hidden',!showTrail);
    const onPath = p => projectPoint(model ? p : [p[0],p[1],0]);
    if (showTrail) drawTrail(trail,journey,onPath,scale);
    marks.hidden=!journey || !showLabels;
    if (journey) {
      if (showLabels && journey.labels) placeJourney(journey,onPath,viewport,underControl);
      return;
    }
    const indoor = isFloor(region) || region === 'film';
    const scenic = viewName==='gate' || viewName==='lake';
    const architecture=solid && model && exteriorViews[viewName]?.film;
    const vista = windowNames[viewName];
    const roofs = solid && model && !indoor;
    const nameTowers = roofs && (viewName==='above' || !viewName && !overviewZoom && scale>1.05);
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
      const visible = solid && isFloor(region) ? room && !pin.exteriorOnly :
        architecture ? focus || architecture.includes(key.replace(/^movie-/,'')) :
        vista ? focus || (viewName==='office' ? key==='quidditch-pitch' : key==='whomping-willow' || key==='hagrids-hut') :
        pin.crown && !indoor ? nameTowers || roofs && focus :
        room ? indoor && !pin.exteriorOnly : key==='castle' ? !indoor && !nameTowers : focus ||
        (scenic ? key==='cove' && viewName==='lake' || key==='lake' : overview || pin.level <= level);
      const [px,py] = spot(pin);
      const important = region==='world' && (key==='castle' || key==='lake' || key==='hogsmeade-station');
      const off = !visible || px<5 || px>width-5 || py<(important?-25:5) || py>height-5 ||
        !room && !focus && !vista && key!=='castle' && (drop>0 ? eclipsed(px,py) :
          solid && model && !indoor && [.2,.4,.6].some(part=>eclipsed(px,py,part*roof)));
      button.classList.toggle('outside',off);
      button.tabIndex = visible && letters ? 0 : -1;
      // A newly visible name must start at its old geographic position.
      if (off) {
        button.style.transform = `translate3d(${px}px,${py}px,0)`;
        continue;
      }
      const w = pin.w/2+2, h = pin.h/2;
      const cx = clamp(px,w+12,width-w-12);
      const shift = pin.crown && roofs ? -25 : room || pin.area ? 0 :
        key==='cove' && solid ? Math.max(30,scale*43) : Math.min(39,14+scale*17);
      const blocked = cy => cy<h || cy>height-h ||
        underControl(cx,cy,w,h) ||
        boxes.some(b=>Math.abs(b.x-cx)<b.w+w && Math.abs(b.y-cy)<b.h+h-5);
      let cy = py+shift;
      if (shift && blocked(cy)) cy = py-shift;
      if (important && blocked(cy)) {
        // Keep the three bearings of the first journey on short screens.
        // The name can sit just inside the bar while the pin stays put.
        cy = [py+30,py-30,py+51,viewport.top+h,py-52].find(v=>Math.abs(py-v)<90 && !blocked(v)) ?? cy;
      }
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
    if (sheet.getAnimations().length || tween) return;
    sheet.style.willChange = '';
    camera.classList.remove('glide');
    ink?.(x,y,scale,width,height,!solid);
  }
  sheet.ontransitionend = event => {
    if (event.target === sheet) settleCamera();
  };

  function project(animate=false, follow=false, scaleChanged=false) {
    // Reuse the drawn surface in motion, then let the browser rasterise
    // the vectors at the final zoom so fine pen strokes stay sharp.
    animate = animate && !still.matches;
    clearTimeout(settle);
    if (animate || follow) {
      sheet.style.willChange = 'transform';
      settle = setTimeout(settleCamera, navTime);
    } else sheet.style.willChange = '';
    // Leave room to move a station at the edge clear of the place preview.
    // From a low viewpoint the pivot on the ground can be several
    // hundred units beyond the facade, especially on a portrait screen.
    const margin = selected || journey || solid && tilt>60 ? Math.max(width,height)/2 : Math.min(160,410*scale);
    const bound = (v,size,span) => {
      const edge = Math.min(0,(size-span)/2);
      return clamp(v,(size-span)/2+edge-margin,(size-span)/2-edge+margin);
    };
    x = bound(x,width,3200*scale);
    y = bound(y,height,2000*scale);
    ink?.(x,y,scale,width,height,!solid && !animate && !follow);
    // A pan, including one around an edge of the castle, never opens a
    // different layer. Use separate entry and exit thresholds for pinches.
    // The movie castle has its own footprint. At a low angle the ray
    // through a tower meets the ground well outside that footprint.
    if (scaleChanged && !journey && !(solid && (isFloor(region) || region==='film'))) {
      const [fx,fy] = selected ? flat(viewport.cx,viewport.cy) : [width/2, height/2];
      const cx = (fx-x)/scale, cy = (fy-y)/scale;
      const close = scale>=Math.max(.65,Math.min(width/1200,height/780))*(isFloor(region) ? .86 : 1);
      const overSchool = cx>1090 && cx<2010 && cy>428 && cy<1050;
      let next = 'world';
      if (close && overSchool && (!solid || isFloor(region) || region==='film')) next = plan.id;
      else if (scale>overviewScale()*(region === 'world' ? 1.24 : 1.08)) next = cx>1950 && cy>916 ? 'hogsmeade' : 'grounds';
      if (next!==region) {
        const previousLayer = byKey.get(selected)?.region;
        setRegion(next);
        if ((isFloor(previousLayer) || previousLayer === 'film') && previousLayer !== region) preview(null);
      }
    }
    const guided = solid || journey || selected==='cove';
    camera.classList.toggle('glide',animate && !guided);
    cancelAnimationFrame(tween);
    tween = 0;
    if (guided && animate) travel();
    else paint();
  }

  function paint() {
    const view = solid
      ? `${optics} translate3d(${x}px,${y}px,${-drop*scale}px) scale3d(${scale},${scale},${scale})`
      : `translate3d(${x}px,${y}px,0) scale(${scale})`;
    sheet.style.transform = view;
    const deg = Math.PI/180;
    // Project the map's left-pointing north onto the tilted screen.
    const north = solid ? Math.atan2(Math.sin(bearing*deg)*Math.cos(tilt*deg), Math.cos(bearing*deg))/deg-90 : -90;
    $('world').style.setProperty('--north',north+'deg');
    for (const button of viewpoints) button.setAttribute('aria-pressed',button.dataset.view === viewName);
    $('window-view').classList.toggle('active',!!windowNames[viewName]);
    const {room,view:shot,light}=framing();
    if (!selected && (lastRoom!==room || shot!==lastView || lastLight!==light)) {
      lastView=shot;
      lastLight=light;
      shareView();
    }
    if (room!==lastRoom || rooms.value!==(room?.key ?? '')) {
      lastRoom=room;
      rooms.value=room?.key ?? '';
      $('room-view').classList.toggle('active',!!room);
      $('room-name').textContent=room?.name ?? t('室内近景');
    }
    layout();
    $('closer').disabled = scale>=zoomLimit();
    $('farther').disabled = scale<=fit;
    shown = [x,y,scale,tilt,bearing,drop];
    if (solid) model?.draw(new DOMMatrix(view).translate(campus.x,campus.y).scale3d(campus.scale),width,height,reach,
      region==='film' ? null : isFloor(region) ? { id:region, z:rise(region)/campus.scale, ...plan.solid } : undefined,
      isFloor(region) ? 'day' : scenery.value);
  }

  // The model is drawn by script, so in relief the camera moves by script as
  // well. The view state holds the destination between frames.
  function travel() {
    const from = shown.slice(), to = [x,y,scale,tilt,bearing,drop], began = performance.now();
    from[4] += 360*Math.round((bearing-from[4])/360);
    (function step(now) {
      const k = Math.min(1,(now-began)/navTime), eased = 1-(1-k)**3;
      [x,y,scale,tilt,bearing,drop] = to.map((v,i) => from[i]+(v-from[i])*eased);
      aim();
      paint();
      [x,y,scale,tilt,bearing,drop] = to;
      aim();
      tween = k<1 && requestAnimationFrame(step);
      if (!tween) settleCamera();
    })(began);
  }

  function overviewScale() {
    return Math.max(fit,Math.min(width/2020,height/2050));
  }

  function centre(px,py,high=0,cx=width/2,cy=height/2) {
    const [fx,fy] = flat(cx,cy,high*scale);
    x = fx-px*scale;
    y = fy-py*scale;
  }

  // Frame the room's own outline. Project both floor and furniture height
  // so a round tower or a long hall still fits on a portrait phone.
  function inspectRoom(room,animate) {
    returnView=null;
    setRegion(room.region);
    viewName=room.key;
    overviewZoom=false;
    preview(null);
    const zone=pins.find(pin=>pin.key===room.key).zone;
    const box=zone.getBBox();
    const guardian=room.key==='headmaster-entrance';
    const walk=room.key==='petrified-corridor'||room.key==='gregory-corridor';
    // The guardian stands just outside the headmaster's round stair.
    const px=campus.x+(guardian ? 988 : box.x+box.width/2)*campus.scale;
    const py=campus.y+(guardian ? 319 : box.y+box.height/2)*campus.scale;
    const portrait=width<height*.88;
    const circle=region==='towers' || ['headmaster-entrance','headmaster-office','hufflepuff-common-room'].includes(room.key);
    const turn=portrait && box.width>box.height*1.45;
    const reverse=['dada-classroom','history-of-magic-classroom','transfiguration-classroom','charms-classroom',
      'umbridge-office','dada-office','filchs-office','one-eyed-witch','flitwick-office'].includes(room.key);
    bearing=turn ? (reverse ? 106 : 77) : walk ? -6 : reverse ? 163 :
      ({entrance:12, stairs:10, 'headmaster-entrance':148, 'chamber-of-secrets':8,
      'hospital-wing':22, 'gryffindor-tower':-23, 'north-tower-divination':20})[room.key] ?? -14;
    tilt=walk ? 25 : room.key==='chamber-of-secrets' ? 53 : portrait || guardian ? 38 : 46;
    aim();
    const margin=width<520 ? 10 : 46;
    const top=viewport.top+4, bottom=$('room-view').getBoundingClientRect().top-10;
    const cx=width/2, cy=(top+bottom)/2;
    const corners=circle ? Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)])
      : [[-1,-1],[-1,1],[1,1],[1,-1]];
    const points=corners.flatMap(([u,v])=>[0,18].map(rise=>[
      px+u*box.width*campus.scale/2, py+v*box.height*campus.scale/2, drop+rise,
    ]));
    const fitAt=value=>{
      scale=value;
      centre(px,py,7,cx,cy);
      return points.every(p=>{
        const screen=projectPoint(p);
        return screen && screen[0]>=margin && screen[0]<=width-margin && screen[1]>=top && screen[1]<=bottom;
      });
    };
    let min=fit, max=zoomLimit();
    for(let i=0;i<10;i++) {
      const step=(min+max)/2;
      if (fitAt(step)) min=step;
      else max=step;
    }
    fitAt(Math.max(fit,min*.94));
    project(animate);
  }

  function lookAt(name, animate=true) {
    const stop=byKey.get(name);
    if (isFloor(stop?.region)) return inspectRoom(stop,animate);
    const view = windowNames[name] ? windowView(name) : exteriorViews[name];
    viewName = name;
    overviewZoom = false;
    returnView = null;
    setRegion(view.film ? 'film' : 'grounds');
    preview(null);
    // A low angle reveals the skyline but would flatten the fallback
    // drawing to a thin strip before the renderer is available.
    tilt = model ? view.tilt : Math.min(view.tilt,54);
    bearing = name==='lake' && width<height*.8 ? 150 : view.bearing;
    aim();
    if (view.distance) {
      scale=reach/view.distance;
      centre(view.x,view.y);
      return project(animate);
    }
    const room = height - viewport.top - (height<=530 ? 62 : 96);
    scale = Math.max(fit, Math.min(width/view.width,room/view.height));
    centre(view.x,view.y,model ? view.high : 0,width/2,viewport.top+room/2);
    project(animate);
  }

  function frame(animate) {
    viewName = null;
    aim();
    const [left,top,w,h] = bounds[district(region)];
    const phone = width<=860 && height>530;
    const available = height-(height<460 ? 74 : phone ? 224 : 118);
    scale = Math.max(fit,Math.min(available/h,width/w*(width<520?2:1.2)));
    if (region==='world') scale = overviewScale();
    // The film layer has no floor cut. Include the height of its central
    // tower in the frame so the crown clears the layer switcher.
    const stage=solid && region==='film';
    if (stage) scale=Math.max(fit,Math.min(available/775,width/1120));
    // Narrow sheets crop the sides. Keep the station, crossing and castle
    // together, leaving the reader free to pan towards the forest.
    overviewZoom = region==='world' || region==='grounds';
    const offset = region==='world' ? clamp((3200-width/scale)*.28,0,340) : 0;
    const dy=region==='world' && !solid ? clamp(viewport.top+12-height/2+721*scale,0,height*.1) :
      phone && isFloor(region) ? 48 : 0;
    centre(left+w/2+offset,top+h/2,stage && model ? 116 : 0,width/2,height/2+dy);
    project(animate);
  }

  const zoomLimit=()=>solid && isFloor(region) ? 13 : 5;

  function zoom(value,cx=selected ? viewport.cx : width/2,cy=selected ? viewport.cy : height/2,animate=true) {
    returnView = null;
    viewName = null;
    const next = clamp(value,fit,zoomLimit());
    const changed = Math.abs(next/scale-1) > .0001;
    [cx,cy] = flat(cx,cy);
    x = cx+(x-cx)*next/scale;
    y = cy+(y-cy)*next/scale;
    scale = next;
    // The + button has no pointer target. Ease the castle into the centre
    // from a portrait overview. Panning or pinching takes over immediately.
    if (overviewZoom && animate && !selected) {
      const focus = clamp((scale/overviewScale()-1)/.96,0,1);
      const offset = clamp((3200-width/overviewScale())*.28,0,340);
      centre(1550+(50+offset)*(1-focus),1000-260*focus,solid ? 86*focus : 0);
    } else overviewZoom = false;
    project(animate,true,changed);
  }

  function takeControl() {
    overviewZoom = false;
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
    const plane = (pinHeight(pin)-drop)*scale;
    const [fx,fy] = flat(cx, cy, plane);
    x = fx-pin.x*scale;
    y = fy-pin.y*scale;
    project(animate);
  }

  function preview(key, index = 0, center = false, animate = true) {
    const pin = journey && key===journey.stop.key ? journeyPin() : pins.find(pin => pin.key === key);
    const stop = byKey.get(key);
    selected = key;
    for (const marker of pins) {
      if (marker.key !== 'castle') marker.button.setAttribute('aria-pressed',marker.key === key);
      marker.zone?.classList.toggle('chosen',marker.key === key);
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
    endJourney(false);
    if (layer==='film' && solid && model) return lookAt('film',animate);
    if (solid && !isFloor(layer)) [tilt,bearing]=[54,-18];
    else if (roomView()) [tilt,bearing]=[42,-12];
    setRegion(layer);
    returnView = null;
    preview(null);
    frame(animate);
  }

  function locate(key, index = 0, animate = true) {
    endJourney(false);
    const layer = byKey.get(key).region;
    if (solid && !isFloor(layer)) [tilt,bearing]=[54,-18];
    else if (roomView()) [tilt,bearing]=[42,-12];
    setRegion(layer);
    returnView = null;
    frame(false);
    preview(key, index, true, animate);
    if (animate) $('dismiss').focus({preventScroll:true});
  }

  function journeyPin() {
    const [px,py,altitude]=journey.stop.position;
    return {x:px,y:py,altitude,w:116,h:44};
  }

  function frameJourney(animate) {
    const {stop,index,route}=journey;
    let [px,py,high,span,pitch,turn]=stop.view;
    if (solid && route==='r1' && index===2) {
      const lake=exteriorViews.lake;
      [px,py,high,span,pitch,turn]=[lake.x,lake.y,lake.high,lake.width,lake.tilt,lake.bearing];
    }
    const available=viewport.bottom-viewport.top;
    tilt=pitch;
    bearing=turn;
    aim();
    const ratio = solid && route==='r1' && index===2 ? .82 : index===0 && route==='r2' ? .85 : .63;
    scale=clamp(Math.min(width/span,available/(span*ratio)),fit,5);
    centre(px,py,model ? high : 0,width/2,viewport.cy);
    project(animate);
  }

  function goToStop(route,index,animate=true) {
    if (!journey) {
      beforeJourney={region,solid,tilt,bearing,scale,pos:returnView ?? [x,y],width,height,
        exterior,viewName,overviewZoom,floor:floor.value};
      guide.hidden=false;
      $('world').classList.add('travelling');
      $('arrive').setAttribute('aria-expanded','true');
    }
    const list=arrivals[route], stop=list[index];
    journey={route,index,list,stop};
    viewName=null;
    returnView=null;
    overviewZoom=false;
    setRegion(stop.inside ? '1f' : index ? 'grounds' : 'world');
    preview(null);
    for (const pin of pins) {
      pin.zone?.classList.toggle('waypoint',stop.inside && pin.key===stop.key);
    }
    presentJourney(journey);
    reserveControls();
    frameJourney(animate);
  }

  function endJourney(restore) {
    if (!journey) return;
    const saved=beforeJourney;
    journey=beforeJourney=null;
    guide.hidden=marks.hidden=true;
    trail.setAttribute('hidden','');
    $('world').classList.remove('travelling');
    $('arrive').setAttribute('aria-expanded','false');
    for (const pin of pins) pin.zone?.classList.remove('waypoint');
    if (!restore) return;
    returnView=null;
    solid=saved.solid;
    $('solid').setAttribute('aria-pressed',solid);
    prepareModel();
    setFloor(saved.floor);
    setRegion(saved.region);
    preview(null);
    ({tilt,bearing,exterior,viewName,overviewZoom}=saved);
    aim();
    if (width!==saved.width || height!==saved.height) {
      if (viewName) lookAt(viewName);
      else frame(true);
    } else {
      [x,y]=saved.pos;
      scale=saved.scale;
      project(true);
    }
    $('arrive').focus({preventScroll:true});
  }

  $('arrive').onclick=()=>{
    goToStop('r1',0);
    $('choose-stop').focus({preventScroll:true});
  };
  for (const button of document.querySelectorAll('[data-journey]')) button.onclick=()=>{
    if (journey.route!==button.dataset.journey) goToStop(button.dataset.journey,0);
  };
  $('choose-stop').onchange=event=>goToStop(journey.route,Number(event.target.value));
  $('previous-stop').onclick=()=>goToStop(journey.route,journey.index-1);
  $('next-stop').onclick=()=>goToStop(journey.route,journey.index+1);
  $('leave-route').onclick=()=>endJourney(true);
  $('read-stop').onclick=()=>{
    preview(journey.stop.key);
    $('dismiss').focus({preventScroll:true});
  };

  // Labels are offset from the thing they name. A tap on the roof or shore
  // beneath the lettering should select the same place.
  function featureAt(event) {
    if (solid && model && isFloor(region)) return;
    const view = sheet.getBoundingClientRect();
    let [fx,fy] = flat(event.clientX,event.clientY,-drop*scale);
    const visibleScale = solid ? scale : view.width/3200;
    let px = solid ? (fx-x)/scale : (event.clientX-view.left)/visibleScale;
    let py = solid ? (fy-y)/scale : (event.clientY-view.top)/visibleScale;
    let nearest, limit = Math.max(35*visibleScale,20);
    for (const pin of pins) {
      if (pin.zone || pin.exteriorOnly || pin.button.tabIndex<0 && showLabels) continue;
      const [sx,sy] = solid ? spot(pin) : [view.left+pin.x*visibleScale, view.top+pin.y*visibleScale];
      const d = Math.hypot(event.clientX-sx,event.clientY-sy);
      if (d<limit) {
        nearest = pin.key;
        limit = d;
      }
    }
    if (nearest) return nearest;
    const water = sheet.querySelector('[data-water]');
    if (solid && model) {
      [fx,fy] = flat(event.clientX,event.clientY,(lakeLevel-drop)*scale);
      if (water.isPointInFill(new DOMPoint((fx-x)/scale,(fy-y)/scale))) return 'lake';
      [fx,fy] = flat(event.clientX,event.clientY,(surface(...sites['quidditch-pitch'])-drop)*scale);
      px=(fx-x)/scale;
      py=(fy-y)/scale;
    } else if (water.isPointInFill(new DOMPoint(px,py))) return 'lake';
    const [pitchX,pitchY] = sites['quidditch-pitch'];
    if (Math.hypot((px-pitchX)/232,(py-pitchY)/148)<1) return 'quidditch-pitch';
    if (!(solid && model) && region!=='film' && !isFloor(region) && px>1225 && px<1865 && py>545 && py<945) return 'castle';
  }

  for (const tab of tabs) tab.onclick = () => {
    const layer = tab.dataset.layer==='castle' ? floor.value : tab.dataset.layer;
    browse(layer);
  };
  for (const button of viewpoints) button.onclick = () => lookAt(button.dataset.view);
  function openView(name,light) {
    solid=true;
    scenery.value=light==='night' || light==='snow' ? light : 'day';
    $('solid').setAttribute('aria-pressed',true);
    prepareModel();
    lookAt(name,false);
  }
  $('visit-castle').onclick=event=>{
    const name=region==='film' ? 'film' : 'lake';
    openView(name,'night');
    if (!event.detail) (name==='film' ? $('solid') : document.querySelector('[data-view=lake]')).focus({preventScroll:true});
  };
  scenery.onchange=()=>{
    stack();
    reserveControls();
    paint();
  };
  rooms.onchange=()=>{
    if (rooms.value==='*') return browse(region);
    if (rooms.value) lookAt(rooms.value);
  };
  $('window-pick').onchange=event=>{
    lookAt(event.target.value);
    event.target.value='';
  };
  $('cutaway').onclick = () => {
    browse(floor.value);
    floor.focus({preventScroll:true});
  };
  $('exterior').onclick = () => {
    const last = exterior;
    if (!last) lookAt('gate');
    else if (last.viewName && (last.width !== width || last.height !== height)) lookAt(last.viewName);
    else {
      returnView = null;
      setRegion(last.region);
      preview(null);
      viewName = last.viewName;
      tilt = last.tilt;
      bearing = last.bearing;
      aim();
      scale = clamp(last.scale,fit,5);
      centre((last.width/2-last.pos[0])/last.scale,(last.height/2-last.pos[1])/last.scale);
      project(true);
    }
    (region==='film' ? document.querySelector('[data-view=film]') : $('cutaway')).focus({preventScroll:true});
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
    const step = event.target.closest('[data-step], [data-sight]');
    if (journey && step) {
      if (step.dataset.sight) return preview(step.dataset.sight);
      const index=Number(step.dataset.step);
      if (index!==journey.index || step.classList.contains('offscreen')) return goToStop(journey.route,index);
      return $('read-stop').click();
    }
    const marker = event.target.closest('[data-pin], [data-room]');
    // The towers stand well clear of their own footprint on the lawn.
    const box = camera.getBoundingClientRect();
    // Trees and peaks stand in the model too, on its own ground: only what rises over the castle is the castle.
    const cx = event.clientX-box.left, cy = event.clientY-box.top;
    const raised = solid && !isFloor(region) && region!=='film' && model?.hit(cx,cy) &&
      [0,.3,.6,.9,1.2,1.5].some(part=>eclipsed(cx,cy,part*roof));
    const paperRoof=!(solid && model) && event.target.closest('#castle-roof');
    const key = marker?.dataset.pin ?? marker?.dataset.room ?? (raised || paperRoof ? 'castle' : featureAt(event));
    if (key==='castle') {
      if (journey) return goToStop(journey.route,journey.list.findIndex(leg=>leg.inside));
      return browse(floor.value);
    }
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
  // After a drag Chromium can send a complete touch sequence to a tool
  // without its compatibility click. Activate a single short tap here and
  // cancel only that click. Native selects, map pins and mouse/keyboard
  // activation keep their own handlers.
  let toolTap;
  const terrain=$('terrain');
  terrain.addEventListener('touchstart',event=>{
    const button=event.target.closest('button');
    toolTap=event.touches.length===1 && button && !camera.contains(button) ?
      {button,touch:event.touches[0]} : null;
  },{passive:true});
  terrain.addEventListener('touchcancel',()=>{toolTap=null;});
  terrain.addEventListener('touchend',event=>{
    const tap=toolTap;
    toolTap=null;
    if (!tap || !event.cancelable || event.touches.length) return;
    const end=event.changedTouches[0];
    if (tap.touch.identifier!==end.identifier ||
        Math.hypot(tap.touch.clientX-end.clientX,tap.touch.clientY-end.clientY)>9) return;
    event.preventDefault();
    tap.button.click();
  },{passive:false});
  function dismiss() {
    const button = pins.find(pin => pin.key === selected)?.button;
    const keyboard = card.contains(document.activeElement);
    preview(null);
    if (keyboard) (journey ? $('read-stop') : roomView() ? rooms :
      button && !names.hidden && !button.classList.contains('outside') ? button : $('find')).focus({preventScroll:true});
  }
  $('dismiss').onclick = dismiss;
  $('labels').onclick = () => {
    if (roomView()) closeLabels=!closeLabels;
    else showLabels=!showLabels;
    if (journey && showLabels) presentJourney(journey);
    layout();
  };
  $('closer').onclick = () => zoom(scale*1.4);
  $('farther').onclick = () => zoom(scale/1.4);
  $('recenter').onclick = () => {
    returnView = null;
    if (journey) return frameJourney(true);
    if (solid && model && region==='film') return lookAt('film');
    [tilt,bearing] = solid && isFloor(region) ? [42,-12] : [54,-18];
    aim();
    frame(true);
  };
  const canvas=$('map-model');
  function clearModelNotice() {
    clearTimeout(modelNotice.timer);
    if ($('notice').textContent===modelNotice.message) $('notice').textContent='';
    modelNotice=null;
  }
  function prepareModel() {
    if (!solid || model || loading) return;
    const task=import('./castle-model.js').then(({createModel})=>createModel(canvas)).catch(()=>null);
    loading=task;
    task.then(made=>{
      if (task!==loading) return;
      loading=null;
      model=made;
      stack();
      if (!solid) return;
      if (!made && viewName) {
        modelNotice={message:$('solid').title, timer:setTimeout(clearModelNotice,3600)};
        $('notice').textContent=modelNotice.message;
      }
      if (viewName && !selected) lookAt(viewName,false);
      else if (journey && !selected) frameJourney(false);
      else if (!tween) paint();
    });
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    model=loading=null;
    if (windowNames[viewName]) viewName=null;
    stack();
    if (solid) project();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    prepareModel();
    stack();
  });
  $('solid').onclick = () => {
    const preset=exteriorViews[viewName];
    returnView = null;
    viewName = null;
    solid = !solid;
    if (!solid) {
      exterior=null;
      // The ground pivot of a low shot can lie far behind the school.
      if (preset && !selected) centre(preset.x,preset.y);
      if (scale>5) {
        const fx=(width/2-x)/scale, fy=(height/2-y)/scale;
        scale=5;
        centre(fx,fy);
      }
    }
    $('solid').setAttribute('aria-pressed',solid);
    // Tip the sheet while the photographs load. The flat drawing remains
    // available if WebGL is unsupported or its context is lost.
    prepareModel();
    stack();
    if (solid && region==='film' && !selected) return lookAt('film',true);
    // A crown has a label only on the model. Carry its card and chapter
    // over to the corresponding unfolded tower on the flat sheet.
    if (!solid && !journey && !isFloor(region) && tops.has(selected)) {
      return locate(selected,Number($('episode').value),false);
    }
    // Tip the sheet up from where it lies.
    shown = [x,y,scale,0,0,drop];
    if (journey && !selected) frameJourney(true);
    else project(true);
  };
  camera.oncontextmenu = event => { if (solid) event.preventDefault(); };
  camera.onwheel = event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    resizeMap();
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
    // Input may beat ResizeObserver on the first frame after rotation.
    // Reframe before a pan, never after accepting its first displacement.
    resizeMap();
    // A layer change can remove the old capture target during a drag.
    if (event.isPrimary) pointers.clear();
    if (pointers.size >= 2) return;
    dragged = pointers.size > 0;
    pointers.set(event.pointerId, event);
    (event.target.closest('button, [data-room], #castle-roof') ?? camera).setPointerCapture(event.pointerId);
    start = gesture();
  };
  camera.onpointermove = event => {
    if (!pointers.has(event.pointerId)) return;
    // When capture is lost outside the map, a mouse can return after
    // its release. Do not turn that first hover into a drag.
    if (event.type==='pointermove' && !event.buttons && event.pointerType==='mouse') {
      pointers.delete(event.pointerId);
      return;
    }
    pointers.set(event.pointerId, event);
    const next = gesture();
    if (!dragged && pointers.size === 1 && Math.hypot(next.x - start.x, next.y - start.y) < 5) return;
    if (!dragged) takeControl();
    returnView = null;
    viewName = null;
    dragged = true;
    if (orbit) {
      bearing += (next.x - start.x) * .3;
      tilt = clamp(tilt - (next.y - start.y) * .3, 0, 80);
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
    // A new press can inherit a delayed capture-loss event when switching
    // between touch and mouse. Losing capture does not release a held button.
    if (event.type==='lostpointercapture' && event.buttons) return;
    // The last movement can be coalesced into the release on a busy frame.
    if (event.type==='pointerup' && pointers.size===1 && pointers.has(event.pointerId) &&
        Math.hypot(event.clientX-start.x,event.clientY-start.y)>=1) camera.onpointermove(event);
    if (!pointers.delete(event.pointerId)) return;
    if (pointers.size) start = gesture();
    else if (event.type === 'pointerup' && !dragged && event.isPrimary && !event.button &&
        Math.hypot(event.clientX-start.x, event.clientY-start.y) < 5) selectAt(event);
  };

  function resizeMap() {
    if (plan && camera.clientWidth && (width!==camera.clientWidth || height!==camera.clientHeight)) {
      returnView = null;
      measure();
      if (journey) {
        presentJourney(journey);
        reserveControls();
        frameJourney(false);
      } else if (viewName && !selected) lookAt(viewName,false);
      else frame(false);
      if (selected) reveal(journey && selected===journey.stop.key ? journeyPin() : pins.find(pin=>pin.key===selected), true, false);
    }
  }
  new ResizeObserver(resizeMap).observe(camera);
  const clearance = new ResizeObserver(() => {
    if (!plan || !camera.clientWidth) return;
    reserveCard();
    labels();
  });
  for (const el of [card, floor.parentElement, $('map-tools'), document.querySelector('.map-guide'),guide]) clearance.observe(el);

  return {
    locate,
    refreshCard() {
      reserveCard();
      labels();
    },
    framing,
    show(stop, index, room, view, light) {
      init();
      if (!stop && isFloor(room?.region)) {
        measure();
        solid=true;
        $('solid').setAttribute('aria-pressed',true);
        prepareModel();
        inspectRoom(room,false);
      } else if (stop) locate(stop.key, index, false);
      else if (Object.hasOwn(exteriorViews,view)) {
        measure();
        openView(view,light);
      } else browse('world', false);
    },
    translate() {
      for (const option of floor.options) option.textContent = t(regions[option.value]);
      if (rooms.length) roomMenu();
      stack();
      lettering();
      if (journey) presentJourney(journey);
      reserveCard();
      project();
    },
    keydown(event) {
      if (event.key==='+' || event.key==='=') $('closer').click();
      if (event.key==='-') $('farther').click();
      if (event.key==='0') $('recenter').click();
      if (event.key==='Escape' && selected) dismiss();
      else if (event.key==='Escape' && journey) endJourney(true);
      else if (event.key==='Escape' && roomView()) browse(region);
      if (journey && !selected) {
        if (event.key==='ArrowRight') $('next-stop').click();
        if (event.key==='ArrowLeft') $('previous-stop').click();
      }
    },
  };
}
