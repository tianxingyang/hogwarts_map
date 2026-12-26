import { towerSites } from './castle-plan.js';
import { spiral } from './interior-stairs.js';

// Room outlines share whole edges, parts of an edge and the outer shell.
// Build the union once. Otherwise a second, narrower wall can close a
// window or put a dark seam through a cut end.
export function courses(walls,trace) {
  const lines=new Map(), runs=[];
  for (const [d,w] of walls) for (const points of trace(d)) {
    points.forEach((a,i)=>{
      const b=points[i+1] ?? (points.closed && points[0]);
      if (!b) return;
      const vertical=a[0]===b[0];
      if (!vertical && a[1]!==b[1]) {
        runs.push({a,b,w});
        return;
      }
      const j=Number(vertical), fixed=a[1-j], key=j+':'+fixed;
      if (!lines.has(key)) lines.set(key,{vertical,fixed,segments:[]});
      lines.get(key).segments.push([Math.min(a[j],b[j]),Math.max(a[j],b[j]),w]);
    });
  }
  for (const {vertical,fixed,segments} of lines.values()) {
    const point=t=>vertical ? [fixed,t] : [t,fixed];
    const stops=[...new Set(segments.flatMap(([a,b])=>[a,b]))].sort((a,b)=>a-b);
    let prev;
    for (let i=1;i<stops.length;i++) {
      const from=stops[i-1], to=stops[i];
      const w=segments.reduce((w,[l,r,t])=>l<=from && r>=to ? Math.max(w,t) : w,0);
      if (!w) { prev=null; continue; }
      if (prev?.w===w) prev.b=point(to);
      else runs.push(prev={a:point(from),b:point(to),w});
    }
  }
  return runs;
}

function doorway(k,w,depth) {
  const double=w>40, tall=double ? 25 : 19;
  for (const sign of [-1,1]) {
    const x=sign*(w/2-1.2);
    k.box('walnut',x,0,0,3.6,depth+1.7,tall);
    k.box('oak',x,0,0,5,depth+3,3);
    k.box('brass',x,0,tall-3.5,4.6,depth+2,.9);
    k.box('oak',x,0,tall,4.7,depth+3,1.7);
    if (double) {
      // The doors have been thrown back into the reveals. The aisle
      // between them stays visible through the pointed arch.
      k.box('oak',x-sign*3,0,0,2.2,depth+10,19);
      for (const z of [3,14]) k.box('iron',x-sign*3,0,z,2.6,depth+10.4,1.7);
      k.disc('brass',x-sign*3,3,18.6,1.65,1.6,6);
      const rib=[[x,0,tall],[x*.82,0,tall+5],[0,0,tall+10]];
      for(let i=1;i<rib.length;i++) k.rod('oak',rib[i-1],rib[i],1.75,6);
    }
  }
  k.box('bronze',0,0,.09,w-3,2,.24);
}

// A recessed pair of lights with a stone sill, mullions and leaded glass.
function windowBay(k,w,d,open=false) {
  k.box('stone',0,0,0,w,d,4);
  k.box('marble',0,0,4,w+2,d+2.6,1.4);
  for (const side of [-1,1]) {
    k.box('stone',side*(w/2-1),0,5.4,2,d,15.2);
    const u=side*w/2;
    k.rod('stone',[u,0,18],[u*.66,0,22],1.6,5);
    k.rod('stone',[u*.66,0,22],[0,0,25.5],1.6,5);
  }
  if (open) return;
  k.box('bronze',0,0,5.4,1.55,3,20);
  k.box('bronze',0,0,13,w,2.7,1.05);
  const edge=w/2-1;
  k.face('window',[[-edge,0,5.4],[edge,0,5.4],[edge,0,18],[edge*.65,0,22],[0,0,25.5],[-edge*.65,0,22],[-edge,0,18]]);
}

// Cut each straight wall back to the outside of a circular stair, even
// at corners. The stair should never have a second wall across its treads.
export function wallRuns(k,field,cut,trace) {
  for (const {a,b,w} of courses(cut.walls,trace)) {
    const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
    if (!length) continue;
    const c=dx/length, s=dy/length, turn=Math.atan2(dy,dx)*180/Math.PI;
    const wall=k.at(...a,0,turn);
    const station=(x,y)=>[(x-a[0])*c+(y-a[1])*s,(y-a[1])*c-(x-a[0])*s];
    const gaps=[];
    for (const [x,y,r] of cut.turrets) {
      const [mid,bias]=station(x,y);
      if (Math.abs(bias)>=r+w/2) continue;
      const reach=Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(bias)-w/2)**2));
      if (mid+reach>0 && mid-reach<length) gaps.push([mid-reach,mid+reach]);
    }
    function opening(x,y,half,angle,draw) {
      const [mid,bias]=station(x,y);
      if (Math.abs(bias)>3.5 || mid<=0 || mid>=length ||
          Math.abs(Math.sin((turn-angle)*Math.PI/180))>.01) return;
      // A door may be near a corner. Keep the thresholds in their survey
      // positions, but do not draw a jamb inside a tower.
      if (gaps.some(([a,b])=>mid>=a && mid<=b)) return;
      if (draw===windowBay && (mid-half<3 || mid+half>length-3 ||
          gaps.some(([a,b])=>mid+half>a-3 && mid-half<b+3))) return;
      gaps.push([mid-half,mid+half]);
      draw(wall.at(mid,0),half*2,w);
    }
    for (const [x,y,half,angle] of cut.doors) opening(x,y,half,angle,doorway);
    if (w>10) for (const [x,y,angle] of cut.windows) opening(x,y,11,angle,windowBay);
    gaps.sort((a,b)=>a[0]-b[0]);
    let from=-w*.5;
    for (const [left,right] of [...gaps,[length+w*.5]]) {
      const to=Math.min(left,length+w*.5);
      if (to>from+.05) {
        const mid=(to+from)*.5, size=to-from;
        const height=w>10 ? 19 : 17;
        wall.box(cut.z<0 ? 'stone' : 'plaster',mid,0,-2,size,w,height+2);
        wall.box('cut',mid,0,height,size,w,1.48);
        field.shadow(a[0]+mid*c,a[1]+mid*s,size,w,c,s,height,0);
      }
      from=Math.max(from,right);
    }
  }
}

export function roundRooms(k,cut) {
  for (const [x,y,r,angle,steps] of cut.turrets) {
    const ring=k.at(x,y,0,angle);
    const key=towerSites.find(([,cx,cy])=>cx===x && cy===y)?.[0];
    const lookout=key==='tower'||key==='owlery';
    const count=r>=80 ? 32 : 24;
    const gap=Math.asin(14/(r-7));
    const sweep=(2*Math.PI-2*gap)/count;
    const reach=Math.cos(sweep/2);
    const pt=(i,radius,h)=>[-radius*Math.sin(gap+i*sweep),radius*Math.cos(gap+i*sweep),h];
    for (let i=0;i<count;i++) {
      // The top rooms have windows all round. The smaller stair towers
      // have solid parapets, so the inner spiral is easy to follow.
      if (!steps && key && i%4===1) {
        const a=gap+(i+.5)*sweep;
        const [u,v]=pt(i+.5,r*reach);
        windowBay(ring.at(u,v,0,a*180/Math.PI),2*r*Math.sin(sweep/2),14,lookout);
        continue;
      }
      for (const radius of [r+7,r-7]) {
        ring.face(cut.z<0?'stone':'plaster',[pt(i,radius,-2),pt(i+1,radius,-2),pt(i+1,radius,19),pt(i,radius,19)]);
      }
      ring.face('cut',[pt(i,r-7,19),pt(i+1,r-7,19),pt(i+1,r+7,19),pt(i,r+7,19)]);
      if (i===0 || i===count-1 || !steps && key && i%4!==3) {
        const j=i===0 || i%4===2 ? i : i+1;
        ring.face('stone',[pt(j,r-7,0),pt(j,r+7,0),pt(j,r+7,19),pt(j,r-7,19)]);
      }
    }
    doorway(ring.at(0,r* Math.cos(gap)),30,14);
    if (steps) spiral(k,{x,y,r,angle});
  }
}
