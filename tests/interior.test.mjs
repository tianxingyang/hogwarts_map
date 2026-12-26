// Inspect the buffers sent to WebGL, including the furnishings on the far
// side of a gallery opening. Run with node tests/interior.test.mjs.
import assert from 'node:assert/strict';
import { CASTLE_FLOOR_ORDER } from '../data/castle_spatial.js';
import { arrivals } from '../js/arrival.js';
import { castle, level } from '../js/castle-model.js';
import { castlePlan, openings, storey, tableRows, towerSites } from '../js/castle-plan.js';
import { finishes as m, lightHeight, lightWidth } from '../js/interior-kit.js';
import { campus } from '../js/survey.js';

// Clip a triangle to one half-space, retaining intersections on its edges.
// A wide table can cross the aisle even if none of its vertices is in it.
function clip(poly,axis,limit,sign) {
  const out=[];
  for (const [i,a] of poly.entries()) {
    const b=poly[(i+1)%poly.length];
    const u=(a[axis]-limit)*sign, v=(b[axis]-limit)*sign;
    if (u>=0) out.push(a);
    if ((u<0)!==(v<0)) out.push(a.map((q,j)=>q+(b[j]-q)*u/(u-v)));
  }
  return out;
}

// A six-unit-wide passage from just above the rugs to below the lintels.
// Transform into each leg's own frame to test diagonals as well as doorways.
function clearAisles({faces:a,indoorCount}) {
  for (const [route,legs] of Object.entries(arrivals)) for (const leg of legs.filter(s=>s.inside)) {
    const path=leg.path.map(([x,y])=>[(x-campus.x)/campus.scale,(y-campus.y)/campus.scale]);
    for (let i=1;i<path.length;i++) {
      const [x,y]=path[i-1], dx=path[i][0]-x, dy=path[i][1]-y, length=Math.hypot(dx,dy);
      if (!length) continue;
      const c=dx/length, s=dy/length;
      const minX=Math.min(x,x+dx)-3, maxX=Math.max(x,x+dx)+3;
      const minY=Math.min(y,y+dy)-3, maxY=Math.max(y,y+dy)+3;
      for (let j=0;j<indoorCount*9;j+=27) {
        if (Math.max(a[j],a[j+9],a[j+18])<minX || Math.min(a[j],a[j+9],a[j+18])>maxX ||
            Math.max(a[j+1],a[j+10],a[j+19])<minY || Math.min(a[j+1],a[j+10],a[j+19])>maxY) continue;
        let p=[j,j+9,j+18].map(v=>[(a[v]-x)*c+(a[v+1]-y)*s,(a[v+1]-y)*c-(a[v]-x)*s,a[v+2]]);
        for (const [axis,min,max] of [[2,3,18],[1,-3,3],[0,0,length]]) {
          p=clip(clip(p,axis,min,1),axis,max,-1);
          if (!p.length) break;
        }
        assert.equal(p.length,0,route+' blocked on '+leg.key+' near '+[a[j],a[j+1],a[j+2]]);
      }
    }
  }
}

// Cast a vertical ray down the middle of the gallery. Both the floor mesh
// and the outer model up to its clipping plane must leave a clear view.
function topAt(a,[x,y,w,h],cut=Infinity) {
  x+=w/2;
  y+=h/2;
  let top=-Infinity;
  for (let i=0;i<a.length;i+=27) {
    const ax=a[i]-x, ay=a[i+1]-y, bx=a[i+9]-x, by=a[i+10]-y, cx=a[i+18]-x, cy=a[i+19]-y;
    const u=bx*cy-by*cx, v=cx*ay-cy*ax, t=ax*by-ay*bx;
    if (u+v+t===0 || Math.min(u,v,t)<0 && Math.max(u,v,t)>0) continue;
    const z=(u*a[i+2]+v*a[i+11]+t*a[i+20])/(u+v+t);
    if (z<=cut) top=Math.max(top,z);
  }
  return top;
}

// Characteristic raised details, in addition to the stonework and frames.
const details={
  'house-hourglasses':[m.ruby,m.emerald,m.sapphire], hall:[m.wax,m.linen], kitchen:[m.bronze,m.silver],
  'potions-classroom':[m.potion,m.glass], 'hospital-wing':[m.linen,m.paper], 'dada-office':[m.ink,m.paper],
  'trophy-room':[m.silver,m.brass], library:[m.paper,m.leather], 'prefects-bathroom':[m.water,m.ruby],
  'slughorn-office':[m.purple,m.emerald], 'gryffindor-common-room':[m.red,m.fire],
  'philosophers-stone-chambers':[m.ruby,m.glass], 'gryffindor-tower':[m.linen,m.red],
  'ravenclaw-tower':[m.blue,m.paper], tower:[m.glass,m.brass], owlery:[m.paper,m.ink],
  'north-tower-divination':[m.purple,m.glass],
};
const galleries={'2f':['entrance','hall'],'3f':['hall'],'5f':['library']};
const checked=new Set(), materials=new Set(Object.values(m)), shell=castle().faces;
assert.equal(new Set(tableRows).size,4);
for (const [index,id] of CASTLE_FLOOR_ORDER.entries()) {
  const plan=castlePlan(id), {solid,pins}=plan;
  const z=storey*(id==='towers'?10.4:index-CASTLE_FLOOR_ORDER.indexOf('1f'));
  const mesh=level({...solid,z}), {faces:a,hidden,indoorCount,lighting}=mesh;
  assert.equal(solid.id,id);
  assert.ok(hidden>0 && hidden<indoorCount && indoorCount*9<=a.length,id+' floor and furnishings');
  assert.equal(indoorCount%3,0);
  assert.ok(a.every(Number.isFinite),id+' non-finite geometry');
  assert.equal(lighting.length,2*lightWidth*lightHeight);
  // Ignore the perimeter so wall trims alone cannot furnish a room.
  const probes=solid.rooms.filter(r=>r.key).map(({key,x,y,w,h})=>({
    key,x:x+w/2,y:y+h/2,w:w/2-12,h:h/2-12,seen:new Set(),
  }));
  for (const p of pins) if (details[p.key] && !probes.some(r=>r.key===p.key)) {
    const r=towerSites.find(t=>t[0]===p.key)?.[3] ?? 55;
    probes.push({...p,w:r-10,h:r-10,seen:new Set()});
  }
  const tables=new Set(), palette=new Set();
  let lit=false, shaded=false;
  for (let i=0;i<indoorCount*9;i+=9) {
    const x=a[i],y=a[i+1],h=a[i+2]-z,finish=Math.floor(a[i+6]+.05);
    // Unfolded tower rooms can overhang the edge of the 2D drawing.
    if (x<0 || y<0 || x>plan.width+storey || y>plan.height+storey || h < -2*storey || h>storey+2)
      assert.fail(id+' misplaced interior vertex '+[x,y,h]);
    if (!(a[i+3]||a[i+4]||a[i+5])) assert.fail(id+' zero normal at '+[x,y,h]);
    if (!materials.has(finish)) assert.fail(id+' invalid finish '+finish);
    if (i<hidden*9) continue;
    const texel=2*(Math.floor(y/2)*lightWidth+Math.floor(x/2));
    if (lighting[texel]>64 && h<4) shaded=true;
    if (lighting[texel+1]>40 && h>4 && (finish===m.fire || finish===m.glow)) lit=true;
    if (h<=3 || i%27) continue;
    palette.add(finish);
    const cx=(x+a[i+9]+a[i+18])/3, cy=(y+a[i+10]+a[i+19])/3;
    for (const p of probes) if (Math.abs(cx-p.x)<p.w && Math.abs(cy-p.y)<p.h) p.seen.add(finish);
    if ((finish===m.oak || finish===m.pine) && a[i+5]>.99 && h>10 && h<16 &&
        Math.max(x,a[i+9],a[i+18])-Math.min(x,a[i+9],a[i+18])>160) {
      const centre=(Math.max(y,a[i+10],a[i+19])+Math.min(y,a[i+10],a[i+19]))/2;
      if (cx>900 && tableRows.includes(centre)) tables.add(centre);
    }
  }
  assert.ok(lit && shaded,id+' lights and contact shade should meet the geometry');
  assert.ok(palette.size>=12,id+' lacks furnishing materials');
  for (const {key,seen} of probes) {
    assert.ok(seen.size>=3,id+' lacks raised details in '+key);
    if (details[key]) {
      assert.ok(details[key].every(finish=>seen.has(finish)),id+' missing furnishings in '+key);
      checked.add(key);
    }
  }
  for (const name of galleries[id] ?? []) {
    const depth=id==='3f' ? 2*storey : storey;
    const top=Math.max(topAt(a,openings[name]),topAt(shell,openings[name],z));
    assert.ok(top>z-depth && top<z-depth+storey,id+' obstructed or missing lower floor in '+name);
  }
  if (id==='1f' || id==='dungeon') assert.deepEqual(tables,new Set(tableRows),id+' long table alignment');
  if (id==='1f') clearAisles(mesh);
}
assert.deepEqual(checked,new Set(Object.keys(details)));
console.log('  OK: 3D furniture, lights and arrival aisles across',CASTLE_FLOOR_ORDER.length,'floors');
