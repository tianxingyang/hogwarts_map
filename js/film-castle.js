// A second reading of the survey. Only the film sheet has the clock
// court, viaduct and boathouse. The floor cut always belongs to the book.
import { storey } from './castle-plan.js';
import { campus, shoreSteps } from './survey.js';
import { lakeLevel } from './relief.js';
import { arcade, arch, bartizan, block, buttress, chimney, circle, cornice, frame, ivy, lancet, lantern,
  oblong, roundel, slateRoof, steeple, BLACK, BOARD, CLOCK, GILT, LEAD, PATCH, PLAIN, RUBBLE,
  SLATE, STONE, TIMBER, WATER } from './masonry.js';

const k=1/campus.scale, footing=lakeLevel*k;
const at=(x,y)=>[(x-campus.x)*k,(y-campus.y)*k];
const landing=96;

function parapet(s,x,y,r,z,count) {
  cornice(s,x,y,r,z,9,count);
  s.face(PLAIN,circle(x,y,r+8).map(p=>[...p,z+.6]),[0,0,1]);
  s.ring(circle(x,y,r+6),z,z+10,PLAIN);
  s.ring(circle(x,y,r-3),z,z+10,PLAIN);
  s.fill([circle(x,y,r+6),circle(x,y,r-3)],z+10,PLAIN);
  circle(x,y,r+1,count).forEach(([a,b],i)=>block(s,a,b,11,Math.PI*r/count,z+10,z+22,PLAIN,i*360/count));
}

// Four projecting turrets flank the square bell chamber. Both faces of
// the clock can be seen on the approach from the timber bridge.
function clockTower(s,x,y,r) {
  const size=r*1.61, base=7*storey;
  const shaft=oblong(x,y,size,size);
  s.ring(shaft,0,landing,STONE+.08);
  s.ring(shaft,landing,base,PLAIN);
  block(s,x,y,size+13,size+13,base-7,base+5);
  block(s,x,y,size,size,base+5,base+117);
  block(s,x,y,size+16,size+16,base+117,base+126);
  for (const turn of [0,90,180,270]) {
    const put=frame(x,y,turn);
    roundel(s,...put(0,size/2+1),base+61,48,turn,CLOCK);
    for (const sign of [-1,1]) buttress(s,...put(sign*50,size/2),0,base+8,turn,.87);
    lancet(s,...put(0,size/2+.9),landing+18,64,159,turn,2);
  }
  for (const [a,b] of shaft) {
    bartizan(s,a,b,19,base-82,base+146,89);
    block(s,a,b,21,21,0,base-83);
  }
  const z=base+126;
  s.cone(x,y,0,z,158,SLATE,0,oblong(x,y,size+7,size+7));
  s.lathe(x,y,[[24,z+125],[17,z+138],[17,z+166],[23,z+172]],8,LEAD);
  steeple(s,x,y,25,z+172,58,1);
}

// Two tiers of projecting stonework interrupt the broad stair drum.
// Small stair turrets grow through the roof at uneven heights.
function stairs(s,x,y,r) {
  const z=12*storey;
  s.drum(x,y,r,0,z,STONE+.08,21);
  cornice(s,x,y,r,z,17,32);
  s.drum(x,y,r+13,z,z+2*storey,STONE+.04,18);
  cornice(s,x,y,r+13,z+2*storey,7,30);
  steeple(s,x,y,r+25,z+2*storey+2,317);
  for (const [turn,base,rise] of [[7,96,123],[120,37,83],[249,120,143]]) {
    bartizan(s,...frame(x,y,turn)(0,r*.76),22,z+95,z+95+base,rise);
  }
  for (const a of [32,158,267]) {
    const put=frame(x,y,a);
    bartizan(s,...put(0,r-3),25,172,345,94);
  }
}

function highKeep(s,x,y,r) {
  // A square lantern with a steep transverse ridge, clustered pinnacles
  // and an open crown at each end. The circular footing follows the plan.
  const w=1.54*r, h=r*1.33, z=10*storey;
  s.drum(x,y,r,0,z-2*storey,STONE+.04,17);
  cornice(s,x,y,r,z-2*storey,10,28);
  const loop=oblong(x,y,w,h);
  s.ring(loop,z-2*storey,z,STONE+.16);
  block(s,x,y,w+18,h+18,z-8,z+4);
  block(s,x,y,w,h,z+4,z+158);
  for (const a of [0,90,180,270]) {
    const p=frame(x,y,a);
    const depth=(a%180 ? w : h)/2;
    for (let j=-1;j<2;j++) lancet(s,...p(j*47,depth+1),z+17,38,124,a,2);
  }
  block(s,x,y,w+14,h+14,z+157,z+166);
  slateRoof(s,x+w/2,y-h/2,h,w,90,(z+166)/storey,149,0);
  loop.forEach(([a,b],i)=>bartizan(s,a,b,25,z-78,z+201+(i%2)*27,118));
  for (const i of [-1,1]) {
    bartizan(s,x+i*w/2,y,24,z+44,z+175,84);
    s.tube([x,y+i*(h/2-5),z+303],[x,y+i*(h/2-5),z+347],3,GILT,6);
  }
}

function tower(s,x,y,r,role) {
  s.ring(circle(x,y,r),footing,0,RUBBLE+.1,true);
  if (role==='dark' || role==='central') {
    // Two stepped courses along the exposed face of the cliff. A bay
    // projects out over the water, carried by a tapering stone bracket.
    s.lathe(x,y,[[r+13,-53],[r+8,-10],[r+11,-6],[r+11,0],[r,6]],24,PLAIN);
    const bearing=role==='dark' ? 209 : 177;
    const [a,b]=frame(x,y,bearing)(0,r-4);
    s.lathe(a,b,[[4,27],[28,67],[29,75],[25,78],[25,193],[31,195],[31,201]],10,PLAIN);
    for (const angle of [bearing-54,bearing-18,bearing+18,bearing+54]) {
      lancet(s,...frame(a,b,angle)(0,24.5),89,13,87,angle,2);
    }
    steeple(s,a,b,33,202,72,2);
    for (const angle of [bearing-29,bearing+32]) ivy(s,...frame(x,y,angle)(0,r+6),31,112,angle,19);
  }
  if (role==='clock') return clockTower(s,x,y,r);
  if (role==='stairs') return stairs(s,x,y,r);
  if (role==='central') return highKeep(s,x,y,r);

  if (role==='dark') {
    const height=9*storey;
    s.drum(x,y,r,0,height,STONE+.08,16);
    parapet(s,x,y,r,height,24);
    const upper=oblong(x-16,y,114,122);
    s.ring(upper,height,height+131,PLAIN);
    for (const a of [0,90,180,270]) {
      const q=frame(x-16,y,a);
      for (const u of [-23,23]) lancet(s,...q(u,a%180 ? 58 : 62),height+34,22,77,a,2);
    }
    block(s,x-16,y,126,134,height+126,height+138);
    s.cone(x-16,y,0,height+138,148,SLATE,0,oblong(x-16,y,133,138));
    for (const [a,b] of upper) bartizan(s,a,b,14,height+56,height+153,59);
    bartizan(s,x+77,y+25,26,height-130,height+89,77,2);
    return;
  }
  const [floors,rise,metal]={
    spire:[7,173,2],belfry:[6,117,0],
    south:[6,158,0],east:[6,158,0],watch:[4,69,2],
  }[role];
  const z=floors*storey, slender=role==='spire';
  s.drum(x,y,r,0,z,slender ? STONE+.08 : STONE+.04,Math.round(r*.15));
  if (role==='watch') {
    parapet(s,x,y,r,z,12);
    steeple(s,x,y,r*.81,z+10,rise,metal);
  } else if (role==='belfry') {
    // A ring of open, pointed belfry lights and a recessed spire.
    parapet(s,x,y,r,z,19);
    const loop=circle(x,y,r*.72,10);
    loop.forEach(([a,b],i)=>{
      const [u,v]=loop[(i+1)%loop.length];
      s.tube([a,b,z],[a,b,z+69],6.6,PLAIN,7);
      arch(s,(a+u)/2,(b+v)/2,Math.hypot(u-a,v-b),12,z+65,20,z+91,Math.atan2(v-b,u-a)*180/Math.PI);
    });
    steeple(s,x,y,r*.92,z+91,rise);
  } else {
    cornice(s,x,y,r,z,10,18);
    s.drum(x,y,r+7,z,z+storey,STONE+.12,slender ? 9 : 8);
    steeple(s,x,y,r+16,z+storey,rise,metal);
    if (slender) for (const a of [33,177,278]) bartizan(s,...frame(x,y,a)(0,r-4),16,z-94,z+76,83);
  }
}

// The narrow, high windows of the hall sit between two-stage piers. The
// flying stone ribs stand clear of the wall, casting shadows on the glass.
function hall(s,x,y,w,h) {
  const z=6*storey, bays=7, start=x-159, step=48;
  s.ring(oblong(x,y,w,h),0,z,PLAIN);
  for (const side of [-1,1]) {
    const v=y+side*h/2, turn=side===1 ? 0 : 180;
    for (let i=0;i<=bays;i++) {
      const a=start+step*i;
      buttress(s,a,v,0,z+21,turn,.92);
      if (i<bays) {
        lancet(s,a+step/2,v+side,98,35,135,turn,1);
        lancet(s,a+step/2,v+side,22,23,48,turn,2);
      }
      if (side>0) {
        const b=v+33;
        buttress(s,a,b,-22,z-52,turn,.84);
        const rib=[[a,b+4,z-63],[a,b+4,z-40],[a,v+3,z-9],[a,v+3,z-24],[a,b-11,z-43]];
        for (const dx of [-4,4]) s.face(PLAIN,rib.map(([u,v,z])=>[u+dx,v,z]),[1,0,0]);
        rib.forEach(([u,v,z],j)=>{
          const [q,t,h]=rib[(j+1)%rib.length];
          const f=[[u-4,v,z],[u+4,v,z],[q+4,t,h],[q-4,t,h]];
          s.face(PLAIN,f,s.lean(f));
        });
      }
    }
    for (const course of [81,z-4]) block(s,x,v,w,12,course,course+6);
  }
  slateRoof(s,x-w/2,y-h/2,w,h,0,6,112,0);
  s.lathe(x,y,[[23,z+69],[16,z+107],[16,z+147],[21,z+150]],8,LEAD);
  steeple(s,x,y,25,z+150,92,1);
}

function wing(s,x,y,w,h,turn,role) {
  // The timber walk and the roof marked on the plan describe one bridge.
  if (role==='bridge') return;
  const put=frame(x,y,turn), loop=oblong(x,y,w,h,turn);
  s.ring(loop,footing,0,RUBBLE+.1,true);
  if (role==='hall') return hall(s,x,y,w,h);
  const [last,rise,tint]={
    abbey:[5,108,0],north:[4,81,2],gallery:[3,61,1],library:[7,99,0],
    chapter:[4,93,0],cliff:[5,126,0],east:[4,100,2],gate:[4,83,0],cloister:[2,68,1],
  }[role];
  const z=last*storey;
  s.ring(loop,0,z,role==='gallery' || role==='cloister' ? PLAIN : STONE+(last>4 ? .16 : .04));
  slateRoof(s,...loop[0],w,h,turn,last,rise,role==='cliff' || role==='east' ? 0 : undefined,tint);
  if (last>3) {
    chimney(s,...put(-w*.24,9),z+rise*.53,z+rise+19,turn);
    chimney(s,...put(w*.2,3),z+rise*.48,z+rise+37,turn);
  }
  for (const side of [-1,1]) {
    const v=h*side/2, bays=Math.max(3,Math.floor(w/64)), step=w/bays;
    if (last<=3) {
      for (let j=0;j<bays;j++) lancet(s,...put((j+.5)*step-w/2,v+side),14,step*.64,z-24,turn+(side>0 ? 0 : 180),2);
    }
    for (let j=1;j<bays;j++) {
      const [a,b]=put(j*step-w/2,v);
      if (role==='cliff' && side<0 && Math.abs(a-at(...shoreSteps.at(-1))[0])<41) continue;
      buttress(s,a,b,-5,z+5,turn+(side>0 ? 0 : 180),.7);
    }
  }
}

// A cross-braced walk under a segmented slate roof. The truss bows
// slightly between supports, and the ends rest on stone abutments.
function timberWalk(s,a,b,width,roofed) {
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI, p=frame(...a,turn);
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]), count=roofed ? 16 : 24;
  const deck=landing+(roofed ? 0 : 173);
  const at=(j,v,z)=>[...p(length*j/count,v),deck+z-14*Math.sin(Math.PI*j/count)];
  const panel=(m,points)=>s.face(m,points,s.lean(points));
  for (let j=0;j<count;j++) {
    const w=width/2;
    panel(BOARD+.19,[at(j,-w,0),at(j+1,-w,0),at(j+1,w,0),at(j,w,0)]);
    for (const side of [-1,1]) {
      const edge=side*(w-2);
      for (const z of [-3,15]) s.tube(at(j,edge,z),at(j+1,edge,z),z<0 ? 4 : 1.6,TIMBER,4);
      s.tube(at(j,edge,-6),at(j,edge,roofed ? 52 : 19),2.1,TIMBER,4);
      if (roofed) {
        panel(SLATE,[at(j,edge+side*8,50),at(j+1,edge+side*8,50),at(j+1,0,77),at(j,0,77)]);
        panel(BOARD+.19,[at(j,edge,0),at(j+1,edge,0),at(j+1,edge,12),at(j,edge,12)]);
        s.tube(at(j,edge,49),at(j+1,edge,49),3,TIMBER,4);
        for (const sign of [-1,1]) s.tube(at(j+.5,edge,49),at(j+(1+sign)/2,edge,33),1.7,TIMBER,4);
        for (const l of [0,1]) s.tube(at(j+l,edge,-52),at(j+1-l,edge,0),2.6,TIMBER,4);
        s.tube(at(j,edge,-52),at(j+1,edge,-52),2.4,TIMBER,4);
      } else if (j%6===0) {
        block(s,...p(length*j/count,edge),13,15,0,deck+7,PLAIN,turn);
      } else {
        s.tube(at(j,edge,15),at(j+1,edge,0),1.4,TIMBER,4);
      }
    }
    if (roofed && !(j%4)) {
      block(s,...p(length*j/count,0),21,width+4,footing,deck-49,PLAIN,turn);
      for (const v of [-w,w]) block(s,...p(length*j/count,v),16,12,footing,deck-49,PLAIN,turn);
      for (const v of [-w,w]) for (const dx of [-2,2]) {
        if (j+dx>=0 && j+dx<=count) s.tube(at(j,v,-92),at(j+dx,v,-1),4,TIMBER,4);
      }
    }
    if (j%4===2) lantern(s,...p(length*j/count,-w+3),at(j,0,roofed ? 27 : 15)[2],3.6);
  }
  if (roofed) {
    for (const j of [3,8,13]) {
      const [x,y,z]=at(j,0,72);
      s.lathe(x,y,[[12,z-12],[10,z+10]],6,BOARD+.13);
      steeple(s,x,y,14,z+9,33);
    }
    for (let i=0;i<16;i++) block(s,...p(-4-i*6,0),6,width,-45,deck-i*6,PLAIN,turn);
  }
}

// The high wooden crossing fixed to the two cliff towers. The main
// cables sag more deeply than the deck, with a hanger at each joint.
function suspension(s,a,b,width) {
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
  const p=frame(...a,turn), length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const count=28, step=length/count;
  const point=(i,v,dz=0,cable=false)=>{
    const bow=4*(i/count)*(1-i/count);
    return [...p(step*i,v),(cable ? 318-98*bow : 231-36*bow)+dz];
  };
  for (let i=0;i<count;i++) {
    const z=point(i+.5,0)[2];
    block(s,...p((i+.5)*step,0),step+.5,width,z-6,z,BOARD+.22,turn);
    for (const v of [-width/2,width/2]) {
      const rope=j=>point(j,v,0,true);
      s.tube(rope(i),rope(i+1),2.3,TIMBER,5);
      s.tube(rope(i),point(i,v,-5),1.2,BLACK,4);
      for (const dz of [-4,15]) s.tube(point(i,v,dz),point(i+1,v,dz),2,TIMBER,4);
      if (i%7===0 && i>0) lantern(s,...point(i,v,17),3.2);
    }
  }
}

// Each viaduct is a sequence of deep, open vaults. The span begins at
// the edge of the court so a handrail never crosses the paving or basin.
function viaduct(s,a,b,width,role) {
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
  const p=frame(...a,turn), length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const from=role==='viaduct' ? 156 : 0, end=role==='stone' ? length-72 : length;
  const z=landing;
  const n=Math.ceil((end-from)/86), step=(end-from)/n, half=width/2;
  for (let i=0;i<=n;i++) {
    const u=from+i*step;
    block(s,...p(u,0),17,width-6,footing,z-12,PLAIN,turn);
    for (const side of [-1,1]) {
      const edge=half*side;
      block(s,...p(u,edge),16,17,footing,z+23,PLAIN,turn);
      block(s,...p(u,edge),21,19,z+21,z+26,PLAIN,turn);
      if (i%2===0) lantern(s,...p(u,edge),z+27,4);
      if (i<n) {
        block(s,...p(u+step/2,edge),step,8,z,z+16,PLAIN,turn);
        block(s,...p(u+step/2,edge),step,11,z+16,z+19,LEAD,turn);
      }
    }
    if (i<n) arch(s,...p(u+step/2,0),step,width-3,z-61,43,z-11,turn);
  }
  block(s,...p((end+from)/2,0),end-from,width+9,z-12,z-1,PLAIN,turn);
  s.fill([oblong(...p((end+from)/2,0),end-from,width,turn)],z,PATCH,7);
}

function forecourt(s,x,y,w,h) {
  // Square gatehouse between the two entrance towers. Layer the portal
  // reveals, leaving room for the central stair and the side walks.
  const cx=x+w/2, cy=y+h/2, front=y+36;
  block(s,cx,y-4,191,79,landing,265);
  block(s,cx,y-4,202,88,258,269);
  slateRoof(s,cx-96,y-45,192,82,0,269/storey,96,0);
  const door=[[cx+39,front],[cx-39,front]];
  s.opening(...door,39,landing,70,87,4,0);
  for (const sign of [-1,1]) {
    buttress(s,cx+sign*83,front,landing,287,0,1.2);
    lancet(s,cx+sign*61,front+1,landing+13,24,115,0,1);
    for (let i=0;i<3;i++) {
      const foot=cx+sign*(36+i*5), v=front+4+i*4;
      s.tube([foot,v,landing],[foot,v,landing+57],3.6,PLAIN,5);
      let prev=[foot,v,landing+57];
      for (let j=1;j<=6;j++) {
        const next=[cx+(foot-cx)*(1-j*j/36),v,landing+57+(36+i*4)*j/6];
        s.tube(prev,next,3.5,PLAIN,5);
        prev=next;
      }
    }
    lantern(s,cx+sign*49,front+18,landing+46,5);
    const a=cx+sign*134;
    for (const v of [cy-20,cy+49]) {
      block(s,a,v,13,45,landing,landing+11);
      lantern(s,a,v,landing+12,4.5);
    }
  }
  roundel(s,cx,front+1,230,26);
  for (const side of [-1,1]) {
    ivy(s,cx+side*83,front+13,253,137,0,19);
    ivy(s,cx+side*128,y+37,185,91,0,23);
  }
  // A low loggia at the front and two returns. The opening to the east
  // is as wide as the deck which leaves for the viaduct.
  const walks=[[cx+28,y+h-8,240,5,0],[x+10,cy+2,178,4,90],[x+w-10,cy-32,80,2,-90]];
  for (const [u,v,span,count,turn] of walks) {
    arcade(s,u,v,span,count,landing,55,turn);
    const p=frame(u,v,turn);
    s.hip(...p(-span/2-8,-19),span+16,38,turn,landing+60,25);
    for (let j=0;j<=count;j+=2) {
      const [a,b]=p(span*(j/count-.5),0);
      block(s,a,b,12,12,landing+55,landing+88);
      s.cone(a,b,9,landing+88,27);
    }
  }
  const basin=circle(cx,cy+16,29,20);
  s.ring(basin,landing,landing+10,PLAIN);
  s.fill([basin,circle(cx,cy+16,24,20)],landing+10,PLAIN);
  s.fill([circle(cx,cy+16,24,20)],landing+7,WATER);
  s.lathe(cx,cy+16,[[8,landing+5],[4,landing+22],[17,landing+26],[15,landing+30],[0,landing+29]],12,PLAIN);
}

// A vaulted undercroft carries each raised terrace. The stone entrance
// on the lower walk meets the path that comes up from the grounds.
function undercroft(s,x,y,w,h,entrance) {
  const front=y+h, cx=x+w/2, z=landing-13;
  const piers=entrance ? [x+25,x+80,x+130,x+192,x+248,x+w-13] :
    [x+15,x+80,cx-37,cx+37,x+w-80,x+w-15];
  block(s,cx,y+(h-37)/2,w,h-37,footing,z,PLAIN);
  block(s,cx,y+h/2,w+6,h+4,z,landing-.7);
  for (const [i,u] of piers.entries()) {
    block(s,u,front-13,17,42,footing,42);
    block(s,u,front-13,25,48,38,47);
    if (i===piers.length-1) continue;
    const width=piers[i+1]-u;
    arch(s,u+width/2,front-15,width,40,45,29,z);
    if (entrance && i===2) {
      s.opening([u+width,front-36],[u,front-36],width/2,-23,56,90,4,0);
      for (const dx of [-23,23]) {
        s.tube([cx+dx,front+7,12],[cx+dx,front+7,44],2,BLACK,5);
        lantern(s,cx+dx,front+7,42,4.5);
      }
    } else {
      lancet(s,u+width/2,front-36,1,Math.min(24,width*.5),53,0,1);
    }
  }
  for (const u of [x+14,x+w-13]) {
    const r=entrance ? 15 : 24;
    s.drum(u,front,r,footing,z,STONE+.08,4);
    cornice(s,u,front,r,z,5,9);
    s.cone(u,front,r+3,z+1,33,SLATE);
    ivy(s,u,front+r,z,118,0,r*.7);
  }
}

function court(s,x,y,w,h,role) {
  const z=role==='entrance' || role==='clock' ? landing : 2;
  const yard=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  if (z===landing) undercroft(s,x,y,w,h,role==='entrance');
  else s.ring(yard,footing,z,RUBBLE+.1,true);
  s.fill([yard],z,PATCH,7);
  if (role==='entrance') return forecourt(s,x,y,w,h);
  if (role==='clock') {
    for (const a of [x+59,x+w-59]) {
      arcade(s,a,y+h,110,3,z,55);
      s.hip(a-64,y+h-17,128,34,0,z+60,16);
    }
    return;
  }
  // A planted garth and two long covered walks in the open quadrangle.
  if (role==='quad') {
    for (const v of [y+96,y+h-97]) {
      arcade(s,x+225,v,265,6,z,60);
      s.hip(x+85,v-25,280,50,0,z+65,24);
    }
    for (const u of [x+155,x+263]) for (const v of [y+171,y+318]) {
      const loop=oblong(u,v,81,102);
      s.fill([loop],z+1,5);
      s.ribbon([...loop,loop[0]],-4,4,z+6,PLAIN,0,[-1,1],true);
    }
  }
}

// An open channel between two wooden quays, below the tall pointed
// arch. The turret stands above the water door, not in the boat slip.
function boathouse(s,x,y,w,h,turn) {
  const p=frame(x,y,turn), front=h/2, top=footing+68;
  for (const sign of [-1,1]) {
    const u=sign*w/2;
    block(s,...p(u*.74,0),w*.27,h+12,footing-4,footing+8,BOARD+.12,turn);
    for (const v of [-front+4,-22,front-4]) {
      block(s,...p(u-sign*4,v),9,11,footing,top,PLAIN,turn);
    }
    // Leave a way out onto the first flight of stone steps.
    for (const v of [-37,34]) {
      block(s,...p(u,v),5,31,footing+7,top,BOARD+.25,turn);
      lancet(s,...p(u+sign*3,v),footing+19,20,39,turn-sign*90,2);
    }
    block(s,...p(u*.76,front),w*.26,13,footing-2,top);
    lantern(s,...p(u*.76,front+8),footing+26,4);
  }
  arch(s,...p(0,front),w*.52,13,footing+28,32,top,turn);
  block(s,...p(0,-front),w,8,footing-2,top,BOARD+.22,turn);
  lancet(s,...p(0,6-front),footing+12,43,52,turn);
  slateRoof(s,...p(w/2,-front),h,w,turn+90,top/storey,58,0);
  const [cx,cy]=p(0,front-25);
  s.lathe(cx,cy,[[23,top+24],[21,top+87],[25,top+92]],8,BOARD+.24);
  for (let i=0;i<8;i++) {
    const a=i*45+22.5;
    lancet(s,...frame(cx,cy,a)(0,21),top+51,12,29,a,2);
  }
  steeple(s,cx,cy,29,top+92,71);
}

// Switchbacks on the lake side. Run each flight between the same surveyed
// landings as on the paper plan. Pillars leave open water below the steps.
function shoreStair(s) {
  const stations=shoreSteps.map(([x,y,z])=>[...at(x,y),z*k]);
  stations.forEach(([x,y,z],i)=>{
    block(s,x,y,31,31,footing-4,z);
    if (!i) return;
    const [u,v,base]=stations[i-1], length=Math.hypot(x-u,y-v);
    const turn=Math.atan2(y-v,x-u)*180/Math.PI, p=frame(u,v,turn);
    const count=Math.max(1,Math.ceil((z-base)/3)), step=length/count;
    const tread=t=>base+(z-base)*t/count;
    for (let j=0;j<count;j++) {
      const height=tread(j+1);
      block(s,...p(step*(j+.5),0),step+.4,25,height-20,height,PLAIN,turn);
    }
    const outer=turn<45 ? -1 : 1;
    const post=(t,side,dh)=>[...p(length*t,side*12),tread(t*count)+dh];
    for (const side of [-1,1]) {
      s.tube(post(0,side,10),post(1,side,10),2.2,PLAIN,5);
      s.tube(post(0,side,-11),post(1,side,-11),4,PLAIN,5);
      for (let j=0;j<5;j++) s.tube(post(j/5,side,-3),post(j/5,side,11),2,PLAIN,5);
    }
    lantern(s,...post(.92,outer,12),3.8);
    if (base>footing+48) {
      for (const side of [-1,1]) {
        const a=p(0,side*10), b=p(length,side*10);
        const wall=[[...a,base-23],[...b,base-23],[...b,z-11],[...a,base-11]];
        s.face(PLAIN,wall,s.lean(wall));
      }
      arch(s,...p(length/2,0),length,21,base-51,26,base-22,turn);
    }
  });
  const [x,y,z]=stations.at(-1);
  block(s,x,y-3,76,32,z-8,z+82);
  slateRoof(s,x+38,y-21,36,76,90,(z+82)/storey,41,0);
  s.opening([x-23,y-19],[x+23,y-19],23,z,43,62,4,0);
  arch(s,x,y-23,46,9,z+42,25,z+76);
  for (const sign of [-1,1]) {
    block(s,x+sign*28,y-23,10,10,z,z+45);
    lantern(s,x+sign*29,y-30,z+38,4);
  }
}

export function filmArchitecture(s,plan) {
  for (const [x,y,turn,w,h,kind,role] of plan.house) {
    if (kind==='boathouse') boathouse(s,...at(x,y),w*k,h*k,turn);
    if (!kind) wing(s,...at(x,y),w*k,h*k,turn,role);
  }
  shoreStair(s);
  for (const [x,y,,r,role] of plan.tower) tower(s,...at(x,y),r*k,role);
  for (const [x,y,,w,h,role] of plan.court) court(s,...at(x,y),w*k,h*k,role);
  for (const [x,y,,u,v,width,role] of plan.span) {
    if (role==='suspension') suspension(s,at(x,y),at(u,v),width*k);
    else if (role==='timber' || role==='crossing') timberWalk(s,at(x,y),at(u,v),width*k,role==='timber');
    else viaduct(s,at(x,y),at(u,v),width*k,role);
  }
  // The upper passage spans the actual gap between the broad stair drum
  // and the central keep. Its single arch frames the opposite hills.
  const a=plan.tower.find(t=>t[4]==='stairs'), b=plan.tower.find(t=>t[4]==='central');
  const turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI, p=frame(...at(a[0],a[1]),turn);
  const span=k*(Math.hypot(a[0]-b[0],a[1]-b[1])-a[3]-b[3])+44;
  const middle=k*a[3]+span/2-22;
  const z=13*storey;
  arch(s,...p(middle,0),span,38,z-105,86,z-3,turn);
  for (const side of [-1,1]) {
    block(s,...p(middle,side*18),span,8,z,z+13,PLAIN,turn);
    for (let i=-2;i<=2;i++) {
      const [x,y]=p(middle+span*i/5,side*18);
      block(s,x,y,11,11,z-13,z+24,PLAIN,turn);
      if (i===0) lantern(s,x,y,z+24,4);
    }
  }
  block(s,...p(middle,0),span,48,z-6,z,PLAIN,turn);
}
