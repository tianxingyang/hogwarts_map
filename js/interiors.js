import { court, openings, storey, towerSites } from './castle-plan.js';
import { finishes, interiorKit, lightField } from './interior-kit.js';
import { wallRuns, roundRooms } from './interior-shell.js';
import { stair } from './interior-stairs.js';
import { entranceHall, greatHall } from './interior-hall.js';
import { caverns, cellars } from './interior-below.js';
import { headmaster, furnishTowers } from './interior-towers.js';
import { specialRoom, libraryWell } from './interior-rooms.js';
import { passages } from './interior-passages.js';
import { furnishCell } from './interior-cells.js';

const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const wells={
  '2f':['hall','entrance'], '3f':['hall'], '5f':['library'],
};

// The outside model closes each wing with a horizontal cap at the setback.
// Leave the same openings in those caps as in the exposed floor above.
export function voids(id) {
  return (wells[id] ?? []).map(name=>rect(...openings[name]));
}

function railing(k,width) {
  const n=Math.ceil(width/26);
  k.box('stone',width/2,0,0,width,5,2.8);
  k.box('walnut',width/2,0,11.5,width,4,2);
  for (let i=0;i<n;i++) {
    const x=i*width/n;
    k.box('marble',x,0,2.8,4,4,10);
    k.box('brass',x,0,13.5,5,5,1);
    for (const j of [1,2]) k.box('bronze',x+width*j/(3*n),0,2,1.3,1.3,10);
  }
}

// Build the same tables, hourglasses and bookcases one or two storeys
// down. Looking obliquely through the balustrade reveals the inner walls.
function gallery(s,k,base,field,id,name) {
  const [x,y,w,h]=openings[name];
  const d=id==='3f' ? 2*storey : storey;
  const rim=k.at(x,y);
  for(const [u,v,a,length] of [[0,0,0,w],[w,0,90,h],[w,h,180,w],[0,h,-90,h]]) {
    const edge=rim.at(u,v,0,a);
    edge.face('plaster',[[0,0,-d],[length,0,-d],[length,0,0],[0,0,0]]);
    if (name!=='library') railing(edge,length);
  }
  const below=lightField();
  const lower=interiorKit(s,base-d,below);
  lower.face(name==='library' ? 'parquet' : 'tile',rect(x,y,w,h).map(p=>[...p,0]));
  if (name==='hall') greatHall(lower);
  if (name==='entrance') entranceHall(lower);
  if (name==='library') libraryWell(lower);
  field.borrow(below,openings[name]);
}

// The grass and fountain remain at ground level through the open court.
// Only the cloister arcade and its balustrade follow the current floor.
function cloister(k,ground) {
  if (ground) {
    k.face('flag',court.map(p=>[...p,0]));
    for (const x of [323,468]) for (const y of [371,539]) {
      k.box('stone',x,y,0,112,132,2);
      k.box('lawn',x,y,2,106,126,1);
      for (const side of [-1,1]) {
        k.box('moss',x+46*side,y,3,7,114,5.7);
        k.box('leaf',x,y+55*side,3,86,8,5);
        for (const t of [-1,1]) {
          k.lathe('leaf',x+side*45,y+t*55,[[9,3],[10,9],[7,15],[0,21]],8);
          for (let j=0;j<5;j++) k.disc(j%2 ? 'paper':'gold',x+side*(13+j*5),y+t*(54+j%2*4),8,1.65,1.6,5);
        }
      }
    }
    const fountain=k.at(395.5,455);
    fountain.lathe('marble',0,0,[[31,0],[31,2],[27,3],[27,8],[29,9],[29,11],[24,11],[24,6]],20);
    fountain.disc('water',0,0,6,24,2.8,20);
    fountain.lathe('bronze',0,0,[[8,8],[8,10],[4.5,12],[3,19],[12,22],[12,24],[10,24],[0,20]],12);
    fountain.disc('glass',0,0,22.6,10,1,12);
    fountain.lathe('brass',0,0,[[5,23],[3,26],[1.5,31],[0,33]],8);
    for (let i=0;i<6;i++){
      const jet=fountain.at(0,0,0,60*i);
      const arc=[[0,10,23],[0,13,24],[0,16,21],[0,19,15],[0,20,8.8]];
      for (let j=1;j<arc.length;j++) jet.rod('glass',arc[j-1],arc[j],.8,4);
    }
  }
  for (const [i,[x,y]] of court.entries()) {
    const [x2,y2]=court[(i+1)%4], length=Math.hypot(x2-x,y2-y);
    const side=k.at(x,y,0,i*90), span=length/5;
    if (!ground) railing(side,length);
    for (let j=0;j<5;j++) {
      const x=j*span;
      side.box('stone',x,0,0,13,13,3);
      side.lathe('marble',x,0,[[6.3,3],[4,5],[3.4,19],[6,21],[6,22],[0,22]],8);
      side.box('stone',x,0,22,12,12,2);
      const rib=[[x,0,21],[x+5,0,26],[x+span/2,0,31],[x+span-5,0,26],[x+span,0,21]];
      for (let b=1;b<rib.length;b++) side.rod('marble',rib[b-1],rib[b],2.2,5);
    }
  }
}

function surfacing(room) {
  if (room.kind==='wash' || room.kind==='pool') return 'mosaic';
  if (['study','ward','lounge','common','room'].includes(room.kind) ||
      room.key?.startsWith('library')) return 'parquet';
  if (room.kind==='trophy' || room.kind==='mirror') return 'tile';
  return 'flag';
}

export function floors(s,cut,outer,circle) {
  const {id,z,rooms,turrets}=cut, base=z+1.8;
  const field=lightField();
  const k=interiorKit(s,base,field);
  const fill=(material,paths,lift=0)=>s.fill(paths,base+lift,finishes[material]);
  const storeys=id.endsWith('f');
  if (storeys) {
    fill('flag',[...outer,court,...voids(id)],-.28);
    for (const room of rooms) {
      const {x,y,w,h}=room;
      const material=surfacing(room);
      if (material==='flag') continue;
      const paths=[rect(x,y,w,h)];
      if (room.key==='library') paths.push(rect(...openings.library));
      fill(material,paths);
    }
    if (id==='1f') {
      fill('tile',[[[570,506],[846,506],[846,620],[882,620],[882,735],[570,735]]]);
      fill('flag',[rect(578,80,296,100)]);
    }
  } else if (id!=='towers') fill('flag',outer,-.28);
  if (id==='1f' || id==='dungeon') {
    fill('tile',[[[882,620],[1215,620],[1215,840],[830,840],[830,735],[882,735]]]);
  }
  for (const [x,y,r,,steps] of turrets) {
    const room=towerSites.find(([,cx,cy])=>cx===x && cy===y)?.[0];
    const wood=!steps && (room==='gryffindor-tower' || room==='north-tower-divination' || id==='8f');
    const stone=steps ? 'flag' : wood ? 'parquet' : 'tile';
    s.face(finishes[stone],circle(x,y,r+3,32).map(p=>[...p,base+(steps ? .11 : .045)]),[0,0,1]);
  }
  // Only floors are omitted from the shadow caster. All furnishings, stairs
  // and arches below take part in both the camera pass and the shadow pass.
  const hidden=s.faces.length/9;
  wallRuns(k,field,cut,cut.trace);
  roundRooms(k,cut);
  for (const flight of cut.flights) stair(k,flight);
  if (storeys) {
    cloister(k,id==='1f');
    passages(k,cut);
    for (const room of rooms) if (!specialRoom(k,room)) furnishCell(k,room);
    for (const name of wells[id] ?? []) gallery(s,k,base,field,id,name);
    if (id==='1f') {
      entranceHall(k);
      greatHall(k);
      for (let i=0;i<6;i++) k.lathe('stone',598+51*i,80,[[7,0],[7,5],[5,7],[5,20],[7,22],[0,22]],8);
    }
    if (id==='8f') headmaster(k);
  } else if (id==='towers') furnishTowers(k);
  else if (id==='deep') caverns(k);
  else if (id==='dungeon') {
    cellars(k);
    greatHall(k,true);
  }
  return {hidden,lighting:field.data,flames:field.flames};
}
