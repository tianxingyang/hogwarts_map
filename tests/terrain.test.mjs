// Run with node tests/terrain.test.mjs. Survey units, with the threshold at zero.
import assert from 'node:assert/strict';
import { arrivals } from '../js/arrival.js';
import { grounds } from '../js/castle-model.js';
import { course, forecourtLevel, groundHeight, lakeLevel, stationLevel, streamLevel, surface } from '../js/relief.js';
import { bounds, campus, paths, river, sites, track, villageBridge } from '../js/survey.js';

const height = key => surface(...sites[key]);
const grade = path => path.slice(1).map(([x,y,z],i)=>{
  const [u,v,w]=path[i];
  return (z-w)/Math.hypot(x-u,y-v);
});
assert.equal(height('lake'),lakeLevel);
assert.equal(height('hogsmeade-station'),stationLevel);
assert.ok(stationLevel>lakeLevel && height('main-gates')<forecourtLevel);
assert.ok(height('hagrids-hut')<height('greenhouses'));
assert.ok(height('whomping-willow')<height('great-lawn'));
assert.ok(height('quidditch-pitch')<height('great-lawn'));
assert.ok(height('shrieking-shack')>height('three-broomsticks'));
assert.ok(height('sirius-cavern')>height('stile-end-road'));
assert.ok(surface(968,1194)>Math.max(height('hagrids-hut'),height('whomping-willow')));
assert.ok(groundHeight(1550,545)-groundHeight(1550,432)>100,'castle bluff');
assert.ok(grade(arrivals.r1[1].path).every(s=>s<=.001 && s>-.5),'station descent');
for (const leg of arrivals.r2.filter(leg=>leg.kind==='coach')) {
  assert.ok(grade(leg.path).every(s=>Math.abs(s)<.36),'carriage gradient at '+leg.title);
}
for (const path of Object.values(paths)) for (const line of course(path)) {
  // Straight stretches can cross several slopes between survey points.
  const samples=line.flatMap(([x,y],i)=>{
    if (!i) return [[x,y]];
    const [u,v]=line[i-1],count=Math.ceil(Math.hypot(x-u,y-v)/4);
    return Array.from({length:count},(_,j)=>[u+(x-u)*(j+1)/count,v+(y-v)*(j+1)/count]);
  });
  const points=samples.map(([x,y])=>[x,y,surface(x,y)]);
  assert.ok(grade(points).every(s=>Math.abs(s)<.5),'path '+path);
}
for (const [x,y] of course(track)[0]) assert.ok(Math.abs(surface(x,y)-stationLevel)<.5);
for (const line of course(river)) for (const [x,y] of line) {
  assert.ok(Math.abs(groundHeight(x,y)-streamLevel(x))<.2,'blocked stream at '+[x,y]);
}
assert.ok(surface(...villageBridge)-groundHeight(...villageBridge)>15,'room for water under the bridge');

// Measure the plan area, not the number of triangles. A single triangle
// may cover a long run of flat ground. Sample each unit square at its centre.
// Land under buildings counts, water and the faded outer margins do not.
const [,,width,heightOfMap]=bounds.world;
const mask=new Uint8Array(width*heightOfMap);
const [flat,slope,water]=[1,2,3];
const land=grounds().faces;
const samples={road:0,rail:0,crops:0};
const xAt=(p,q,y)=>p[0]+(y-p[1])*(q[0]-p[0])/(q[1]-p[1]);
for (let i=0;i<land.length;i+=27) {
  const m=land[i+6];
  if (m!==20 && m!==21 && m!==22 && !(m===23 && land[i+7]===1)) continue;
  const vertices=[i,i+9,i+18].map(k=>[campus.x+land[k]*campus.scale,campus.y+land[k+1]*campus.scale,land[k+2]*campus.scale]);
  const [a,b,c]=vertices.sort((p,q)=>p[1]-q[1]);
  if (m===20 || m===23) {
    // A correct centreline alone does not guarantee that the actual
    // triangle clears the ground on the outside of a bend.
    for (const [u,v,w] of [[1,1,1],[1,1,0],[0,1,1],[1,0,1]]) {
      const [x,y,z]=a.map((n,j)=>(n*u+b[j]*v+c[j]*w)/(u+v+w));
      if (x<0 || y<0 || x>=width || y>=heightOfMap) continue;
      const gap=z-surface(x,y);
      assert.ok(gap>0 && gap<1,'buried or floating surface at '+[x,y,z,gap]);
      samples[m===23?'crops':land[i+7]===3?'rail':'road']++;
    }
    continue;
  }
  if (a[1]===c[1]) continue;
  const value=m===22 ? water : a[2]===b[2] && b[2]===c[2] ? flat : slope;
  for (let j=Math.max(0,Math.ceil(a[1]-.5));j<Math.min(heightOfMap,c[1]-.5);j++) {
    const y=j+.5, xl=xAt(a,c,y), xr=y<b[1]?xAt(a,b,y):xAt(b,c,y);
    const left=Math.max(0,Math.ceil(Math.min(xl,xr)-.5)), right=Math.min(width,Math.ceil(Math.max(xl,xr)-.5));
    for (let x=left;x<right;x++) {
      const key=j*width+x;
      if (mask[key]!==water) mask[key]=value;
    }
  }
}
for (const [key,count] of Object.entries(samples)) assert.ok(count>0,'missing '+key);
assert.ok(!mask.includes(0),'terrain does not cover the map');
for (const name of ['world','grounds','hogsmeade']) {
  const [x,y,w,h]=bounds[name];
  const counts=[0,0,0,0];
  for (let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) counts[mask[j*width+i]]++;
  const total=counts[flat]+counts[slope];
  console.log('  '+name+' horizontal land '+counts[flat]+'/'+total+' ('+(counts[flat]/total*100).toFixed(1)+'%)');
  assert.ok(counts[slope]/total>.6,'flat terrain dominates '+name);
}
console.log('  OK: terrain, channel, approaches and draped surface samples',samples);
