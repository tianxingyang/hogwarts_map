import { storey } from './castle-plan.js';

// Shared stonework for the two interpretations of the castle. Distances
// are in floor-plan units. A local front looks along +y before rotation.
export const STONE=0, PLAIN=1, SLATE=2, DOOR=6, RUBBLE=10, BOARD=12, WATER=22, PATCH=23;
// The shader decodes these paint and metal finishes in steps of .04.
export const [SCARLET, BLACK, GILT, SKY, STEEL, PUMPKIN, POT, LEAD, MAROON, CREAM, REED, TIMBER, LAMP] =
  Array.from({length:13},(_,i)=>25+.04*i);
export const TRACERY=27, CLOCK=28, ROSE=28.04;
export const circle = (x,y,r,n=24,turn=0) => Array.from({length:n},(_,i) =>
  [x+r*Math.cos(i*2*Math.PI/n+turn),y+r*Math.sin(i*2*Math.PI/n+turn)]);
export const frame = (x,y,turn) => {
  const c = Math.cos(turn*Math.PI/180), s = Math.sin(turn*Math.PI/180);
  return (lx,ly) => [x+lx*c-ly*s,y+lx*s+ly*c];
};
export const oblong = (x,y,w,h,turn=0) => {
  const put=frame(x,y,turn);
  return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([lx,ly])=>put(lx/2,ly/2));
};

export function block(s,x,y,w,h,z0,z1,m=PLAIN,turn=0) {
  const loop=oblong(x,y,w,h,turn);
  s.ring(loop,z0,z1,m);
  s.face(m,loop.map(p=>[...p,z1]),[0,0,1]);
}

// A leaded window set into a deep stone reveal. The panel carries a
// normalised outline so the same glazing can fill a gable or a narrow bay.
export function lancet(s,x,y,z,w,h,turn=0,glass=0) {
  const put=frame(x,y,turn), a=put(-w/2,0), b=put(w/2,0);
  s.face(TRACERY+.04*glass,[[...a,z],[...b,z],[...b,z+h],[...a,z+h]],
    [a[1]-b[1],b[0]-a[0],0],[-1,1,1,-1],[0,0,1,1]);
  block(s,x,y,w+5,7,z-3,z,PLAIN,turn);
  if (h>46) s.warm(...put(0,8),z+h*.34,Math.max(w*1.54,h*.66),glass===2 ? .23 : .39);
}

export function roundel(s,x,y,z,r,turn=0,m=ROSE) {
  const put=frame(x,y,turn), a=put(-r,0), b=put(r,0);
  s.face(m,[[...a,z-r],[...b,z-r],[...b,z+r],[...a,z+r]],
    [a[1]-b[1],b[0]-a[0],0],[-1,1,1,-1],[-1,-1,1,1]);
  const rim=circle(0,0,r,24).map(([u,v])=>[...put(u,.6),z+v]);
  rim.forEach((v,i)=>s.tube(v,rim[(i+1)%rim.length],r*.085,PLAIN,4));
}

// Open spandrels, seen through from either side and from beneath the arch.
// Each half springs vertically from the abacus and ends at the same point.
export function arch(s,x,y,width,depth,spring,rise,cap,turn=0,m=PLAIN) {
  const put=frame(x,y,turn);
  for (const sign of [-1,1]) {
    const at=(i,side)=>[...put(sign*width*.5*(1-i*i/25),side*depth/2),spring+rise*i/5];
    for (let i=0;i<5;i++) {
      const a=at(i,-1), b=at(i+1,-1), c=at(i+1,1), d=at(i,1);
      for (const [p,q] of [[a,b],[c,d]]) {
        const points=[p,q,[q[0],q[1],cap],[p[0],p[1],cap]];
        s.face(m,points,s.lean(points));
      }
      s.face(m,[a,b,c,d],s.lean([a,b,c]));
    }
  }
}

// A row of paired shafts under a projecting stone coping. No opaque
// backing: the shadow on the walk and the view through the arches are real.
export function arcade(s,x,y,length,bays,z,height,turn=0,depth=12) {
  const put=frame(x,y,turn), step=length/bays, shaft=step*.102;
  const top=z+height, rise=Math.min(step*.53,height*.46), start=top-rise-9;
  for (let i=0;i<=bays;i++) {
    const u=step*i-length/2, [a,b]=put(u,0);
    block(s,a,b,shaft*2.9,depth+4,z,z+7,PLAIN,turn);
    s.lathe(a,b,[[shaft*1.34,z+7],[shaft,z+10],[shaft*.87,start-5],[shaft*1.36,start]],8,PLAIN);
    block(s,a,b,shaft*2.9,depth+3,start-2,start+2,PLAIN,turn);
    if (i<bays) arch(s,...put(u+step/2,0),step,depth,start+1,rise,top,turn);
  }
  block(s,x,y,length+10,depth+7,top,top+5,PLAIN,turn);
}

// A slate cap with a bell-cast foot, folded seams and a brass finial.
// Small satellite turrets can omit seams at little loss of silhouette.
export function steeple(s,x,y,r,bottom,height,metal=0) {
  const flare=height*.09, m=SLATE+metal*.04;
  const sides=r<32 ? 12 : 24;
  s.lathe(x,y,[[r*.78,bottom-5],[r,bottom-1],[r,bottom],[r*.83,bottom+flare],
    [r*.47,bottom+height*.44],[r*.026,bottom+height],[0,bottom+height+1]],sides,m);
  if (r>=32) for (let j=0;j<8;j++) {
    const a=Math.PI*j/4, seam=(radius,z)=>[x+radius*Math.cos(a),y+radius*Math.sin(a),bottom+z];
    s.tube(seam(.83*r,flare),seam(.47*r,.44*height),1.15,LEAD,4);
    s.tube(seam(.47*r,.44*height),seam(.026*r,height),.9,LEAD,4);
  }
  s.tube([x,y,bottom+height-2],[x,y,bottom+height+12],r<32 ? 1 : 1.6,GILT,5);
  if (r>=32) s.lathe(x,y,[[0,bottom+height+1],[4,bottom+height+5],[0,bottom+height+9]],8,GILT);
}

// Brackets below a projecting gallery. The widening lip casts a band of
// shade and the gaps between the corbels remain visible at a distance.
export function cornice(s,x,y,r,top,reach=9,count=18) {
  s.lathe(x,y,[[r-1,top-9],[r+reach,top-5],[r+reach,top],[r-1,top+1]],24,PLAIN);
  for (let i=0;i<count;i++) {
    const p=frame(x,y,i*360/count), w=Math.min(11,Math.PI*r/count);
    const a=[...p(r-2,0),top-24], b=[...p(r+reach-1,-w/2),top-5], c=[...p(r+reach-1,w/2),top-5];
    for (const f of [[a,b,c],[a,b,[...p(r-2,-w/2),top-6]],[a,c,[...p(r-2,w/2),top-6]]]) s.face(PLAIN,f,s.lean(f));
  }
}

export function bartizan(s,x,y,r,bottom,top,rise,metal=0) {
  s.lathe(x,y,[[1,bottom-1.6*r],[r*.57,bottom-.65*r],[r,bottom-6],[r+2,bottom],[r,bottom+3]],12,PLAIN);
  s.drum(x,y,r,bottom,top,STONE+.08,Math.max(3,Math.round(r*.16)));
  s.lathe(x,y,[[r,top-6],[r+3,top],[r+3,top+4]],12,PLAIN);
  steeple(s,x,y,r*1.21,top+5,rise,metal);
}

// A flue can pass through a sloping roof. Set its foot below the tiles,
// both pots above them, with an individual copestone at the top.
export function chimney(s,x,y,base,top,turn=0) {
  const p=frame(x,y,turn);
  block(s,x,y,23,13,base,top,PLAIN,turn);
  block(s,x,y,27,17,top-10,top-6,PLAIN,turn);
  block(s,x,y,27,17,top,top+4,LEAD,turn);
  for (const sign of [-1,1]) s.lathe(...p(sign*5.6,0),[[4,top+4],[4,top+14],[5,top+14],[5,top+17],[0,top+17]],6,RUBBLE+.25);
}

// A gabled roof has masonry ends, slate on both slopes and an exposed
// verge. Hips can be used instead where two lower ranges meet.
export function slateRoof(s,x,y,w,h,turn,last,rise,hips,metal=0) {
  const z=last*storey, put=frame(x,y,turn), e=hips ?? Math.min(h/2,w/3);
  const m=SLATE+.04*metal;
  s.hip(x,y,w,h,turn,z,rise,m,0,e);
  if (!e) for (const end of [0,w]) {
    const a=[...put(end,0),z], b=[...put(end,h),z], peak=[...put(end,h/2),z+rise];
    s.face(PLAIN,[a,b,peak],s.lean([a,b,peak]));
    for (const foot of [a,b]) s.tube(foot,peak,3.5,PLAIN,4);
    if (rise>=80) roundel(s,...put(end+(end?1:-1),h/2),z+rise*.34,Math.min(27,h*.14),turn+(end ? -90 : 90));
  }
  if (w-e*2<38 || rise<40) return;
  s.tube([...put(e,h/2),z+rise],[...put(w-e,h/2),z+rise],2.6,LEAD,5);
  const margin=e*.65+12, span=w-2*margin, count=Math.floor(span/62);
  for (const side of [1,-1]) {
    block(s,...put(w/2,side>0 ? 0 : h),w,7,z-6,z+1,PLAIN,turn);
    for (let i=0;i<count;i++) {
      const u=margin+span*(i+.5)/count, base=z+3, depth=h*23/rise;
      const p=(dx,dy)=>put(u+dx*side,side>0 ? h*.04+dy : h*.96-dy);
      const a=p(-12,0), b=p(12,0);
      s.ring([a,b,p(12,depth),p(-12,depth)],base,base+26,PLAIN);
      s.face(PLAIN,[[...a,base+26],[...b,base+26],[...p(0,0),base+49]],[a[1]-b[1],b[0]-a[0],0]);
      s.hip(...p(15,-3),depth+3,30,turn+side*90,base+24,26,m,0,0);
      s.opening(a,b,12,base+6,11,20,0,(i+last)%4 ? 8 : 24);
    }
  }
}

// Tapering buttress with sloping offsets and a stone pinnacle.
export function buttress(s,x,y,bottom,top,turn=0,size=1) {
  const put=frame(x,y,turn), h=top-bottom;
  const courses=[[0,18,26],[.24,18,26],[.28,14,17],[.69,14,17],[.73,11,11],[1,11,11]];
  let prior;
  for (const [fraction,w,d] of courses) {
    const z=bottom+fraction*h;
    const loop=oblong(...put(0,(d/2-2)*size),w*size,d*size,turn).map(p=>[...p,z]);
    if(prior) for (let j=0;j<4;j++) {
      const k=(j+1)%4, face=[prior[j],prior[k],loop[k],loop[j]];
      s.face(PLAIN,face,s.lean(face));
    }
    prior=loop;
  }
  const [a,b]=put(0,4*size);
  block(s,a,b,16*size,16*size,top-2,top+4,PLAIN,turn);
  s.cone(a,b,0,top+4,34*size,PLAIN,0,oblong(a,b,13*size,13*size,turn));
}

export function lantern(s,x,y,z,r=5) {
  s.lathe(x,y,[[0,z-r],[r,z],[r*1.14,z+2*r],[0,z+3.55*r]],6,BLACK);
  s.lathe(x,y,[[r*1.07,z+.15*r],[r*1.23,z+1.9*r]],6,LAMP);
  s.light(x,y,z+r,15*r,.9);
}

// Trails of ivy grow down from ledges, splitting into shorter sprays.
// The leaf cards cast their own cut-out shadows on the stone beneath.
export function ivy(s,x,y,top,length,turn=0,spread=25) {
  const p=frame(x,y,turn);
  for (let row=0;row<7;row++) {
    const u=(row-3)*spread/3;
    const reach=length*(.69+.19*Math.sin(row*7.4+x)-.32*Math.abs(u/spread));
    const count=Math.ceil(reach/11);
    for (let j=0;j<count;j++) {
      const z=top-j*11-11*Math.abs(u/spread)+6*Math.sin(row*14+x), d=3.4+(row%3)*1.7;
      const w=spread*(.42-.26*j/count+.095*Math.cos(x+j+row*3));
      const v=u+7*Math.sin(j*.72+row+x);
      s.card([[...p(v-w,d),z+6],[...p(v-w+2,d+2),z-21],[...p(v+w,d+2),z-21],[...p(v+w,d),z+6]],
        .31+.28*Math.cos(row*2.3+j*3.5),1);
    }
  }
}
