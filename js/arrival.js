import { t } from './i18n.js';
import { campus } from './survey.js';
import { approaches, course, forecourtLevel, harbour, lakeLevel, stationLevel, steps, surface } from './relief.js';
import { doors } from './castle-plan.js';

// A stop is a viewpoint on a real path. Several views can open the same
// illustrated place. The little beach and the way out need no new atlas IDs.
const point = ([x,y])=>[campus.x+x*campus.scale,campus.y+y*campus.scale];
const entry = point(doors);
const indoor = points => points.map(p=>[...point(p),0]);
const road = (name,kind) => {
  const [line]=course(approaches[name]);
  return line.map(([x,y],i) => {
    const height = name==='climb' ? lakeLevel+(surface(...harbour.exit)-lakeLevel)*i/(line.length-1) :
      kind==='water' || kind==='tunnel' ? lakeLevel : surface(x,y);
    return [x,y,height];
  });
};
const stop = (key,title,note,kind,leg,view) => {
  let samples;
  return {key,title,note,kind,view,inside:kind==='inside',
    get path() { return samples ??= typeof leg==='string' ? road(leg,kind) : leg; },
    get position() { return this.path.at(-1); }};
};
// View is [centre x, centre y, focus height, span, tilt, bearing] in survey
// units. Keep the first view wide enough to read both sides of the lake.
function station(y) {
  return stop('hogsmeade-station','霍格莫德车站','从站台出发，选一条路进校。','start',
    [[2804,305,stationLevel]],[2075,y,-57,1860,31,-6]);
}
const landing = stop('black-lake-landing','黑湖渡口','走下湖边的小路，四人一船。','walk','landing',[2610,306,lakeLevel+20,620,54,-18]);
const crossing = stop('lake','横渡黑湖','向崖下划去，留意水面上的藤帘。','water','crossing',[1860,470,0,1320,44,165]);
const cove = stop('cove','藤帘水洞','低下头，小船要穿过常春藤了。','water','inlet',[1370,457,lakeLevel+38,380,59,166]);
const beach = stop('cove','地下碎石滩','在碎石滩上岸，沿虚线穿过岩道。','tunnel','tunnel',[1410,667,lakeLevel/2,709,21,0]);
const exit = stop('cove','岩道出口','走出岩道，向右穿过湿草地。','tunnel','climb',[1490,891,15,415,55,-7]);
const lakeside = stop('carriage-road','绕湖车道','马车沿湖绕行，前面是村口。','coach','road',[2820,798,-76,1450,42,24]);
const street = stop('carriage-road','霍格莫德村口','沿大街过桥，顺着围墙向校门走。','coach','street',[2460,1470,-86,1280,40,9]);
const gate = stop('main-gates','带翼野猪正门','穿过两座石柱之间的铁门。','coach','wall',[1400,1505,-45,565,54,-8]);
const drive = stop('great-lawn','门前下车','沿坡上行，在石阶前的砾地上下车。','coach','drive',[1544,1060,52,879,55,-16]);
const stair = route => stop('doors','草地石阶','登上石阶，走到橡木门前。','walk',route==='r1'?'grass':'apron',[1544,893,20,430,58,-7]);
const threshold = stop('doors','橡木大门','门后是门厅，正对大理石楼梯。','walk',
  [[steps.x,steps.foot,forecourtLevel],[steps.x,steps.top,0],[...entry,0]],[1544,878,28,295,62,0]);
const hall = stop('entrance','门厅','前方是大楼梯，右侧双门通向大礼堂。','inside',
  indoor([doors,[708,686]]),[1562,833,0,496,22,0]);
const waiting = stop('waiting-chamber','新生等候室','先到侧室等候，再折回门厅。','inside',
  indoor([[708,686],[708,694],[570,694],[516,694]]),[1525,840,0,385,18,0]);
const greatHall = fromSide => stop('hall','大礼堂','穿过双扇门，四排长桌就在眼前。','inside',
  indoor([...(fromSide ? [[516,694],[570,694],[708,694]] : []),[708,686],[857,686],[882,678],[900,678],[900,730],[1022.5,730]]),
  [1666,861,0,407,17,0]);

export const arrivals = {
  r1: [station(585),landing,crossing,cove,beach,exit,stair('r1'),threshold,hall,waiting,greatHall(true)],
  r2: [station(965),lakeside,street,gate,drive,stair('r2'),threshold,hall,greatHall(false)],
};
const stairPosition=indoor([[708,558]])[0];
const tunnelLegs=[beach,exit];
const target = [campus.x+1022.5*campus.scale,campus.y+730*campus.scale,0];

// Render in screen coordinates so that ink keeps its weight under zoom
// and the track can follow a slope or a staircase in relief.
const xy = ([x,y]) => Math.round(x*10)/10+','+Math.round(y*10)/10;
const stroke = points => 'M'+points.map(xy).join('L');
function footprints(points) {
  let d='',distance=6,side=1;
  for (let i=1;i<points.length;i++) {
    const [ax,ay]=points[i-1], [bx,by]=points[i];
    const len=Math.hypot(bx-ax,by-ay);
    if (len<.01) continue;
    const dx=(bx-ax)/len,dy=(by-ay)/len;
    for (;distance<len;distance+=12) {
      const x=ax+distance*dx-side*2.6*dy, y=ay+distance*dy+side*2.6*dx;
      d+='M'+xy([x,y])+'l'+xy([dx*3,dy*3])+'M'+xy([x-dx*3.5,y-dy*3.5])+'l'+xy([dx*.3,dy*.3]);
      side=-side;
    }
    distance-=len;
  }
  return d;
}

export function drawTrail(svg,journey,project,scale) {
  const current=journey?.stop;
  const paths=journey ? journey.list.flatMap((leg,i)=>{
    if (!i || leg.inside!==current.inside) return [];
    if (leg.kind==='tunnel' && current!==beach) return [];
    if (!journey.index && journey.route==='r1' && i>3) return [];
    if (!current.inside && journey.index && (i<journey.index-1 || i>journey.index+1)) return [];
    if (current.inside && i>journey.index+1) return [];
    return [{leg,hot:i===journey.index || !journey.index && i===1}];
  }) : tunnelLegs.map(leg=>({leg,hot:true}));
  let art='';
  for (const {leg,hot} of paths) {
    // A part of the road can pass behind the camera at very high zoom.
    // Break the subpath there instead of connecting it across the sheet.
    let path=[],d='',feet='';
    const walk=leg.kind==='inside'||leg.kind==='walk';
    const flush=()=>{
      if(path.length>1) {
        d+=stroke(path);
        if (walk) feet+=footprints(path);
      }
      path=[];
    };
    for (const pos of leg.path) {
      const p=project(pos);
      if (p && Math.abs(p[0])<20000 && Math.abs(p[1])<20000) path.push(p);
      else flush();
    }
    flush();
    if (!d) continue;
    art+='<g class="'+leg.kind+(leg===beach?' channel':'')+(hot?' current':'')+'"><path class="edge" d="'+d+'"/>';
    if (leg.kind==='tunnel') art+='<path class="rock" d="'+d+'"/>';
    art+='<path class="ink" d="'+(feet||d)+'"/></g>';
  }
  if (!journey || current===beach) {
    const p=project(beach.position);
    if (p) {
      const k=Math.min(1.45,Math.max(.55,scale*.7));
      art+='<g transform="translate('+xy(p)+') scale('+k+')" class="shingle">'+
        '<path d="M-21 2Q-10-13 9-11T23 3Q11 13-6 12T-21 2Z"/>'+
        '<path d="M-15 1h4m-2 4h2m6-10h3m7 6h3m4-5h4m-3 8h3M-5 7h3"/></g>';
    }
  }
  if (journey) {
    const pos=project(current.position);
    if(pos) art+='<circle class="here" cx="'+pos[0]+'" cy="'+pos[1]+'" r="6"/>';
  }
  svg.innerHTML=art;
}

export function routeLabels(journey) {
  const {list,index,stop}=journey;
  const label=i=>({i,title:t(list[i].title),pos:list[i].position,leg:list[i]});
  const tags=[label(index)];
  if(index+1<list.length) tags.push(label(index+1));
  if(stop===hall) tags.push({title:t('大楼梯'),pos:stairPosition,key:'stairs'});
  if(index<list.length-2 && (!index || stop.inside)) tags.push({...label(list.length-1),pos:target});
  if (index>0 && !stop.inside && index<3) tags.push(label(0));
  return tags;
}

// Only rebuild the controls and remeasure the lettering on a change of
// language, viewport or stop. A pan moves the same buttons under the pointer.
export function presentJourney(journey) {
  const $=id=>document.getElementById(id);
  const {route,index,list,stop}=journey;
  for (const button of document.querySelectorAll('[data-journey]')) {
    button.setAttribute('aria-pressed',button.dataset.journey===route);
  }
  $('previous-stop').disabled=index===0;
  $('next-stop').disabled=index===list.length-1;
  $('step-count').textContent=(index+1)+' / '+list.length;
  $('step-title').textContent=t(stop.title);
  $('step-note').textContent=t(stop.note);
  $('choose-stop').replaceChildren(...list.map((leg,i)=>new Option((i+1)+' · '+t(leg.title),i)));
  $('choose-stop').value=index;
  const layer=$('route-marks');
  layer.hidden=false;
  const labels=routeLabels(journey);
  layer.replaceChildren(...labels.map(tag=>{
    const b=document.createElement('button');
    if (tag.key) b.dataset.sight=tag.key;
    else b.dataset.step=tag.i;
    if (tag.i===index) b.setAttribute('aria-current','step');
    const span=document.createElement('span');
    span.textContent=tag.title;
    b.append(span);
    tag.button=b;
    return b;
  }));
  journey.labels=labels.map(tag=>({...tag,w:tag.button.offsetWidth/2+2,h:tag.button.offsetHeight/2}));
}

export function placeJourney(journey,project,viewport,underControl) {
  const {left,top,right,bottom}=viewport, boxes=[];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  for (const {button,pos,i,leg,w,h} of journey.labels) {
    const point=project(pos);
    button.hidden=true;
    if (!point) continue;
    const [x,y]=point;
    const off=x<left || y<top || x>right || y>bottom;
    if (off && i!==journey.index+1 && i!==journey.index) continue;
    const side=leg===cove || leg===beach || leg===exit || leg===threshold || leg?.key==='doors' || journey.stop===threshold;
    const sign=leg===exit || leg===beach || leg===threshold ? -1 : 1;
    const adjacent=[[sign*(w+32),6],[-sign*(w+32),6]];
    const above=[[0,-35],[0,35],[0,-78],[0,78]];
    const candidates = off ? [[0,0],[0,52],[0,-52]] : side ? [...adjacent,...above.slice(2)] : [...above,...adjacent];
    const position=candidates.map(([dx,dy])=>[clamp(x+dx,left+w,right-w),clamp(y+dy,top+h,bottom-h)])
      .find(([a,b])=>!underControl(a,b,w,h) && (off || Math.abs(a-x)>w+9 || Math.abs(b-y)>h+6) &&
        !boxes.some(box=>Math.abs(box.x-a)<box.w+w && Math.abs(box.y-b)<box.h+h-4));
    if (!position) continue;
    const [cx,cy]=position;
    button.hidden=false;
    button.classList.toggle('offscreen',off);
    if (off) {
      button.style.setProperty('--direction',Math.atan2(y-cy,x-cx)+'rad');
      button.classList.toggle('left',x<cx);
    }
    button.style.transform='translate3d('+cx+'px,'+cy+'px,0)';
    boxes.push({x:cx,y:cy,w,h});
  }
}
