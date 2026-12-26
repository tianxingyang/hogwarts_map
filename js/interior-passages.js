// Small scenes in the walks between rooms. Leave the full width of each
// door clear, including the approach to the round stair at (1000,352).
const sides=[-1,1];

// Variable banks rather than intersecting discs. The strips share edges
// so there is no overlap on the reflective water surface.
function pool(k,banks) {
  for (let i=1;i<banks.length;i++) {
    const [x,a,b]=banks[i-1], [u,c,d]=banks[i];
    k.face('water',[[x,a,.16],[u,c,.16],[u,d,.16],[x,b,.16]]);
  }
}

function sconce(k) {
  k.box('iron',0,0,10,4,1.2,9);
  k.rod('bronze',[0,.5,11],[0,4,17],1);
  k.lathe('bronze',0,4,[[.8,15],[3.2,18],[3.2,19],[0,19]],8);
  k.lathe('fire',0,4,[[1.7,19],[2.3,21],[0,27]],7);
  k.lathe('glow',1.3,4,[[.9,19],[1.1,20],[0,24.5]],6);
  k.light(0,5,21,35,1.05);
}

function flooded(k) {
  // The water starts just inside the arch from Myrtle's bathroom.
  pool(k,[[900,522,523],[917,518,524],[931,519,528],[956,512,530],
    [969,514,529],[975,513,529],[977,512,536],[993,513,536],[995,514,529],[1011,515,531],
    [1022,512,527],[1033,513,528],[1044,516,526],[1050,516,521],[1063,517,518]]);
  for (const x of [956,1042]) {
    sconce(k.at(x,509.7));
    // A broken reflection roughly follows each flame.
    for (let i=0;i<5;i++) k.box(i===1?'glow':'brass',x+Math.sin(i*4),517+i*1.2,.32,5-i*.75,.64,.14,5*i-10);
  }
  // Muddy heels and toes turn east as they leave the bathroom.
  for (let i=0;i<10;i++) {
    const a=-4+Math.min(i,3)*32;
    const p=k.at(985+Math.max(0,i-1)*6,533-6*Math.min(2,i),.34,a);
    const dx=i%2 ? 1.8 : -1.8;
    p.box('walnut',dx,-1,0,1.85,2.2,.14);
    p.box('walnut',dx,1.3,0,1.55,1.05,.14);
  }
  for (const [x,y,r] of [[1070,518,1.5],[1061,523,1.2],[942,515,1.5],[909,527,1.35]]) {
    k.disc('water',x,y,0,r,.21,7);
  }
  // The caretaker's pail and long-handled mop are tucked against the
  // stonework just beyond the last light, clear of the door opposite.
  const pail=k.at(1102,515);
  pail.lathe('oak',0,0,[[3.7,0],[4.7,8.5],[4,8.5],[3.7,6.8]],10);
  pail.disc('water',0,0,6.5,3.86,.4,10);
  for (const z of [1.2,7.4]) {
    const r=3.82+.12*z;
    pail.lathe('iron',0,0,[[r,z],[r+.08,z+.68],[r-.12,z+.68]],10);
  }
  pail.rod('walnut',[0,0,6.8],[10,-4,27],.93,6);
  for (const sign of sides) {
    pail.rod('iron',[4.6*sign,0,7.8],[4.6*sign,3,11.6],.45,5);
    pail.rod('iron',[4.6*sign,3,11.6],[0,3.5,13.2],.45,5);
  }
}

// The stone guardian has stepped to one side. Its broad bat wings and
// folded haunches straddle the plinth without covering the spiral.
function gargoyle(k) {
  const g=k.at(962,292,0,33);
  g.lathe('stone',0,0,[[11,0],[11,2.5],[8,3.6],[8,9],[11,10],[11,12],[0,12]],8);
  g.disc('bronze',0,0,8.5,8.8,1,8);
  g.lathe('slate',0,2,[[6,12],[8,15],[5,21],[7,25],[4.5,28],[0,29]],9);
  g.lathe('stone',0,-3,[[3,24],[7.6,27],[7.1,32],[4.6,34],[0,35]],9);
  g.box('slate',0,-9,25,8,5,4);
  g.box('ink',0,-11,26,6,1.6,1.3);
  g.lathe('stone',0,-9,[[4.7,28],[4.7,30],[2,31],[0,31.2]],7);
  for (const s of sides) {
    const p=(x,y,z)=>[x*s,y,z];
    // Double ridges give the wings a carved edge and an angled membrane.
    const claw=p(16,6,39), elbow=p(9,2,30);
    const tips=[p(6,4,23),p(9,9,20.5),p(14,10,26),p(18,11,21),p(20,9,30)];
    g.face('slate',[p(4,2,26),elbow,tips[0]]);
    for (let i=1;i<tips.length;i++) g.face(i%2?'stone':'slate',[elbow,tips[i-1],tips[i]]);
    g.face('stone',[claw,elbow,tips[4]]);
    for (const [a,b] of [[p(4,2,23),elbow],[elbow,claw],[claw,tips[4]]]) g.rod('stone',a,b,1.6,5);
    for (const tip of [tips[1],tips[3]]) g.rod('slate',elbow,tip,.85,5);
    g.lathe('stone',s*5,3,[[3,12],[4,16],[3.4,20],[0,22]],7);
    g.rod('stone',p(4,0,24),p(6,-5,14),2.2,7);
    g.lathe('stone',s*5,-6,[[3.4,12],[3.1,14.5],[0,16]],7);
    for (let i=0;i<3;i++) g.rod('marble',p(3+i*1.8,-7,13.7),p(3+i*1.8,-9.9,12.7),.6,5);
    g.rod('slate',p(1,-9,31),p(6,-7.2,33),1.55,5);
    g.rod('brass',p(3.5,-8.3,30.4),p(3.5,-9.8,30.4),1.05,6);
    g.lathe('marble',s*2.5,-11.75,[[0,25],[.85,28.2]],5);
    g.lathe('slate',s*5,-1,[[2.6,31],[2,34],[0,39]],6);
  }
}

// The curtain rises across the right edge of the door. All embroidery is
// sewn onto the folds, and the free end of the fringe hangs clear of the rail.
function tapestry(k) {
  for (const x of [469,559]) {
    k.lathe('walnut',x,660,[[3,0],[3,2],[1.5,4],[1.5,34],[2.5,36],[0,36]],8);
    k.lathe('brass',x,660,[[2.6,36],[1.5,37],[2.6,39],[0,41]],8);
  }
  k.rod('brass',[466,660,36],[562,660,36],.95,8);
  const point=(i,h,side=0)=>{
    const x=472+6*i, low=5+29*Math.pow(i/14,1.68);
    return [x,659.88+.45*Math.cos(i*Math.PI)+side*.2,low+(35.8-low)*h];
  };
  for (let i=0;i<14;i++) {
    const strip=(m,a,b)=>k.face(m,[point(i,a),point(i+1,a),point(i+1,b),point(i,b)]);
    strip('red',0,.07);
    strip('gold',.07,.12);
    strip('red',.12,.89);
    strip('gold',.89,.94);
    strip('red',.94,1);
    // Fold the brocade at each seam, alternating the half-diamonds so
    // the gold surrounds a row of blue and scarlet jewels.
    const centre=i+(i%2 ? 0 : 1), edge=i+(i%2 ? 1 : 0);
    for (const front of sides) {
      const tip=point(edge,.5,front);
      k.face('brass',[tip,point(centre,.2,front),point(centre,.8,front)]);
      const mid=point(centre,.5,front);
      const halfway=mid.map((v,j)=>(v+tip[j])*.5);
      halfway[1]+=.17*front;
      k.face(i%4<2?'blue':'ruby',[halfway,point(centre,.36,front*1.85),point(centre,.64,front*1.85)]);
    }
    const [x,y,z]=point(i,0);
    k.lathe('gold',x,y,[[.56,z-2.8],[.38,z-.5],[.65,z]],5);
    k.disc('brass',x,y,35.2,1.2,1.6,6);
  }
  // The golden egg has rolled to one side of the lower landing.
  k.lathe('brass',556,708,[[3,0],[5.7,3],[6.2,7],[4.4,13],[2,16],[0,16.6]],12);
  k.disc('bronze',556,708,6.8,6.45,.94,12);
  k.lathe('ruby',556,708,[[1.85,15],[1.25,17],[0,17.55]],7);
}

function reeds(k) {
  k.disc('moss',0,0,.2,3.3,.36,7);
  for (let i=0;i<8;i++) {
    const blade=k.at(0,0,.46,45*i);
    const h=5+(i*7)%6;
    blade.face(i%2?'moss':'leaf',[[.5,0,0],[2,-.9,3],[4,0,h],[2,.9,3]]);
  }
  for (const s of sides) {
    const t=9+2*s;
    k.rod('leaf',[s,0,.4],[2*s,0,t],.49,4);
    k.rod('leather',[2*s,0,t],[2.4*s,0,t+4],.96,5);
  }
}

function punt(k) {
  k.box('oak',0,0,.3,43,9,1.4);
  for (const s of sides) {
    k.box('walnut',0,s*4.8,1.4,43,1.2,4);
    k.box('pine',0,s*4.8,5.4,43,1.6,.72);
    k.box('oak',s*13,0,4,6,8.8,1);
    k.face('walnut',[[21.5*s,-5.4,1],[21.5*s,5.4,1],[24*s,5.4,6],[24*s,-5.4,6]]);
    for (const d of sides) k.face('walnut',[[21.5*s,d*5.4,1],[21.5*s,d*5.4,6],[24*s,d*5.4,6]]);
  }
  k.rod('pine',[-22,-4.6,6.6],[26,5.3,7],.79);
}

function marsh(k) {
  pool(k,[[888,280,281],[899,268,287],[911,266,292],[929,265,289],[946,265,292],[964,264,288],
    [987,264,291],[1009,264,288],[1033,269,291],[1051,265,288],[1074,265,292],[1094,273,285]]);
  punt(k.at(986,270.6));
  for (const [x,y] of [[901,272],[949,286],[981,287],[1020,284],[1062,270],[1071,286]]) reeds(k.at(x,y));
  for (const [x,y] of [[917,272],[935,284],[955,270],[966,285],[994,286],[1014,270],[1035,285],[1054,286],[1082,271]]) {
    k.disc('leaf',x,y,.24,3.9,.26,8);
    k.disc('moss',x+3.2,y+2.4,.56,2.2,.2,7);
    for (let i=0;i<5;i++) {
      const petal=k.at(x,y,.5,72*i);
      petal.face('linen',[[0,0,0],[1,-1,.6],[2.6,0,1.7],[1,1,.6]]);
    }
    k.lathe('gold',x,y,[[1,.5],[.8,1.5],[0,1.7]],6);
  }
}

export function passages(k,cut) {
  if (cut.id==='2f') flooded(k);
  if (cut.id==='3f') gargoyle(k);
  if (cut.id==='5f') tapestry(k);
  if (cut.id==='6f') marsh(k);
}
