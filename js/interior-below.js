// The dungeon and kitchen stairs open into different wings. Keep the long
// aisle to the lake rooms and the west entrance of the round parlour clear.
const sides = [-1,1];
const elixirs = ['glass','emerald','ruby','potion','sapphire','bronze','glow'];

function bottle(k,x,y,z,r,h,m) {
  k.lathe(m,x,y,[[r*.7,z],[r,z+h*.17],[r,z+h*.62],[r*.44,z+h*.77],[r*.44,z+h]],6);
  k.disc('oak',x,y,z+h,r*.56,.9,6);
}

// Rear board at -y. The upper shelf sits back so both tiers can be seen.
function specimens(k,count) {
  const w = 7*count+2;
  k.box('walnut',0,-5,0,w,1.6,21);
  for (const s of sides) k.box('oak',s*(w/2-.8),0,0,1.6,12,21);
  for (let j=0;j<2;j++) {
    const z = 2+j*10;
    k.box('oak',0,1-j*3,z,w,12-j*6,1.5);
    for (let i=0;i<count;i++) {
      const n = i+3*j;
      bottle(k,7*i-3.5*(count-1),3-j*5,z+1.5,2+n%2*.6,5+n%3,elixirs[n%7]);
    }
  }
}

function workbench(k,w,d) {
  for (const s of sides) k.box('walnut',s*(w/2-5),0,0,4,d-2,9);
  k.box('walnut',0,0,2,w-6,2,2);
  k.box('oak',0,0,9,w,d,2);
}

function cauldron(k,n) {
  const m = elixirs[(n+1)%elixirs.length];
  k.disc('bronze',0,0,11,6,1.3,8);
  k.disc('fire',0,0,12.3,4.6,1,8);
  k.lathe('iron',0,0,[[4,13.3],[7,15],[7.5,18],[6.3,21],[7.4,22],[5.5,22],[5.4,20]],10);
  k.disc(m,0,0,20,5.5,.6,10);
  for (const s of sides) k.box('brass',s*7.8,0,18,3,4,1.6);
  const spoon = k.at(0,0,0,n*137);
  spoon.rod('pine',[1,1,20],[4,-3,25+n%4],.62,5);
  if (n%3) {
    spoon.lathe('glass',-2,1,[[1.55,20.6],[1,21.4],[0,21.7]],6);
    spoon.disc('silver',-1,-2,20.6,.72,.4,5);
  }
}

function notes(k,w,h) {
  k.box('paper',0,0,0,w,h,.4);
  for (const s of sides) k.rod('paper',[-w/2,s*h/2,.7],[w/2,s*h/2,.7],.72,6);
  for (let i=0;i<4;i++) {
    const length = w*(i===3 ? .42 : i===1 ? .72 : .61);
    k.box('ink',.5*length-.36*w,2*i-3,.4,length,.42,.23);
  }
}

function laboratory(k) {
  // Pairs of brewers share a trestle. The four centres match the plan.
  for (let j=0;j<3;j++) for (const s of sides) {
    const bench = k.at(495+34*s,584+j*52);
    workbench(bench,57,21);
    for (const side of sides) {
      const x = side*17;
      cauldron(bench.at(x,0),j*4+(s+1)+(side+1)/2);
      bench.disc('walnut',x,18,0,2.5,5,6);
      bench.disc('leather',x,18,5,5.3,1.8,8);
    }
    notes(bench.at(0,2,11,11*s-3*j),10,10);
    bottle(bench,1,-7,11,2,4,'glass');
  }
  for (const s of sides) {
    specimens(k.at(495+31*s,720,0,180),8);
    specimens(k.at(495+49*s,558),4);
    k.light(495+34*s,636,23,66,.55);
  }

  // The bottom corner of the office is taken up by a stair turret.
  specimens(k.at(345,608,0,-90),15);
  specimens(k.at(408,608,0,90),15);
  k.rug('green',376,625,.16,44,90);
  const desk = k.at(376,632);
  workbench(desk,44,19);
  desk.box('leather',0,21,0,15,14,6);
  desk.box('walnut',0,27,5,16,3,15);
  notes(desk.at(2,0,11,-9),15,12);
  bottle(desk,14,5,11,2.5,4,'ink');
  desk.rod('paper',[14,5,15],[18,4,23],.7,5);
  desk.candle(15,-5,11,7);
  desk.light(15,-5,18,40);
  desk.lathe('silver',-13,0,[[4,11],[2,12],[7,16],[5.8,16],[5,14]],10);
  desk.disc('water',-13,0,14,5.3,.7,10);
  k.box('walnut',396,709,0,31,14,23);
  for (const s of sides) k.box('oak',396+7*s,701,1,13,2,20);
  k.box('brass',396,699,8,4,2,5);
}

function cask(k,x,y,r=10) {
  k.lathe('oak',x,y,[[.85*r,0],[r,r],[.85*r,2*r],[0,2*r]],9);
  for (const z of [.3*r,1.5*r]) k.lathe('iron',x,y,[[.96*r,z],[.96*r,z+.2*r]],9);
  k.box('bronze',x+3,y-3,r*2,2.5,2.5,.7);
}

function chest(k,x,y) {
  k.box('oak',x,y,0,23,13,12);
  for (const s of sides) k.box('iron',x+s*7,y,0,2,13.5,12.4);
  k.box('brass',x,y-7,6,3,1,3);
}

function bed(k,cloth) {
  k.box('walnut',0,0,0,20,41,4);
  k.box('linen',0,0,4,19,40,3);
  k.box('linen',0,-14,7,15,8,2);
  k.box(cloth,0,6,7,19.5,28,1.2);
  k.box(cloth==='green'?'silver':'ebony',0,13,8.2,19.5,3,.5);
  for (const s of sides) k.box('oak',0,s*21,0,20,2,s===1 ? 9 : 14);
}

// Both lounges have a projecting hearth, but very different surrounds.
function hearth(k,cold) {
  const frame = cold ? 'slate' : 'walnut', trim = cold ? 'silver' : 'brass';
  k.box('slate',0,1,0,40,14,2);
  k.box('ebony',0,-4,2,33,4,17);
  for (const s of sides) {
    k.box(frame,s*15,0,2,6,11,16);
    k.box(trim,s*15,6,4,2,1,13);
    k.box('oak',0,2,2.4,21,2.2,2,s*13);
  }
  k.box(frame,0,0,18,37,12,3);
  k.box(trim,0,0,21,39,13,1);
  for (let i=-1;i<=1;i++) k.lathe('fire',i*5,2,[[3,4],[2.4,8],[0,15-4*Math.abs(i)]],6);
  k.light(0,8,10,52,1.3);
}

function sofa(k,cloth,w) {
  const frame = cloth==='green' ? 'ebony' : 'walnut';
  const trim = cloth==='green' ? 'silver' : 'brass';
  k.box(frame,0,0,0,w,16,5);
  k.box(cloth,0,-6,5,w,4,12);
  k.box(frame,0,-6,17,w+1,4.5,1.5);
  for (const s of sides) {
    k.box(cloth,s*(w-5)/4,2,5,(w-6)/2,11.7,3.2);
    k.box(frame,s*(w/2-1),2,5,3,12,6);
    k.box('leather',s*(w/2-1),2.2,11,3.5,12.4,2);
    k.box(trim,s*(w/2-1),8.1,9,1.3,.45,1.3);
    const x = s*(w-5)/4;
    k.face(trim,[[x,-3.8,10],[x+2,-3.8,13],[x,-3.8,16],[x-2,-3.8,13]]);
  }
}

function tea(k,wood) {
  k.lathe(wood,0,0,[[10,0],[9,2],[4,4],[4,8],[13,9],[13,11],[0,11]],12);
  k.box('paper',3,1,11,9,10,.5,21);
  k.candle(-6,-4,11,5);
  k.disc('linen',-5,4,11,2.5,3,7);
  k.disc('ink',-5,4,14,1.8,.2,7);
}

// Round windows just below the grass, and the stack of barrels that
// disguises the entrance on the side of the kitchen passage.
function barrelEntrance(k) {
  for (const angle of [-150,-120,-33,33,90,150]) {
    const bay = k.at(0,0,0,angle);
    bay.rod('brass',[0,-70.1,10],[0,-67,10],8.6,14);
    bay.rod('window',[0,-67,10],[0,-66.5,10],7,14);
    bay.box('walnut',0,-66,2.5,1.2,1,15);
    bay.box('walnut',0,-66,9.4,15,1,1.2);
    bay.light(0,-63,10,32,.8);
  }
  for (const y of [-27,27]) {
    k.box('slate',-97,y,0,24,23,2);
    for (const h of [11,29]) {
      k.rod('oak',[-107,y,h],[-87,y,h],9,10);
      for (const x of [-105,-91]) k.rod('iron',[x,y,h],[x+2,y,h],9.5,10);
      k.rod('walnut',[-107,y,h],[-108,y,h],6.8,10);
      k.rod('brass',[-108,y,h+3],[-109,y,h+3],1.5,6);
    }
  }
}

function commonRooms(k) {
  const lake = k.at(720,136), den = k.at(1000,500);
  lake.box('mosaic',0,1,.15,148,114,.2);
  lake.rug('green',0,1,.52,111,69);
  hearth(lake.at(0,-48),true);
  tea(lake,'walnut');
  for (const s of sides) {
    for (const t of sides) sofa(lake.at(s*43,t*35,0,(t>0 ? 180 : 0)+s*t*12),'green',39);
    // Round green glass lamps suspended above the sofas.
    for (const y of [-27,27]) {
      const x = 40*s;
      lake.rod('iron',[x,y,29],[x,y,37],.62,5);
      lake.lathe('potion',x,y,[[0,20],[4,22],[5,25],[3,29],[0,30]],8);
      lake.disc('silver',x,y,29,3.5,1,8);
    }
  }
  den.disc('parquet',0,0,.15,70,.23,24);
  den.disc('ebony',0,0,.38,44,.26,24);
  den.disc('gold',0,0,.64,41,.25,24);
  den.disc('walnut',0,0,.89,23,.2,16);
  for (let i=0;i<16;i++) {
    den.at(0,0,1.3,i*22.5).face(i%2 ? 'pine' : 'gold',[[0,15,0],[2,19,0],[0,22,0],[-2,19,0]]);
  }
  barrelEntrance(den);
  hearth(den.at(0,-57),false);
  tea(den,'pine');
  for (const a of [-55,55,-135,135]) {
    const bay = den.at(0,0,0,a);
    sofa(bay.at(0,-36),'gold',28);
    bay.lathe('bronze',0,-57,[[5,0],[7,9],[8,11],[0,11]],8);
    for (let i=0;i<8;i++) {
      const stem = bay.at(0,-57,11,45*i+a);
      const h = 6+(i%3)*3;
      const m = i%2?'moss':'leaf';
      stem.face(m,[[0,0,0],[6,-3,h],[6,3,h]]);
      stem.face(m,[[6,-3,h],[11,0,h-3],[6,3,h]]);
      if (i%3===0) {
        stem.rod('leaf',[0,0,0],[3,0,h+6],.4,4);
        stem.lathe('linen',3,0,[[.8,h+5],[2.3,h+7],[1,h+7],[0,h+6]],6);
        stem.disc('gold',3,0,h+6,.95,1.5,6);
      }
    }
  }
  for (const x of [902,938,974,1010]) cask(k,x,596);
}

// One workroom on each side of the partition below the stores. The still
// feeds a glass receiver, the pantry bench holds a bowl of apples and bread.
function workshops(k) {
  const still = k.at(650,650), pantry = k.at(767,650);
  workbench(still,73,31);
  still.lathe('bronze',-13,0,[[9,11],[12,14],[13,20],[9,25],[4,28],[4,35],[0,35]],12);
  still.disc('brass',-13,0,23,11.5,1.4);
  still.rod('brass',[-13,0,33],[16,0,28],1.8);
  still.rod('brass',[16,0,28],[16,0,19],1.8);
  bottle(still,16,0,11,6,9,'glass');
  for (const x of [600,640,680]) cask(k,x,707,13);
  workbench(pantry,73,31);
  pantry.lathe('oak',-14,0,[[5,11],[10,14],[12,17],[10,17],[0,13]],9);
  for (let i=0;i<6;i++) {
    const angle = i*Math.PI/3;
    pantry.lathe(i%3 ? 'ruby' : 'leaf',-14+6*Math.cos(angle),6*Math.sin(angle),
      [[0,14],[3,17],[2.2,19],[0,20]],6);
  }
  pantry.box('pine',15,0,11,23,20,1.5);
  for (const x of [9,20]) pantry.lathe('leather',x,0,[[4,12.5],[5,15],[3,18],[0,18]],8);
  pantry.candle(31,-8,11,7);
  pantry.light(31,-8,18,54);
  for (const x of [738,765,792]) chest(k,x,709);
}

export function cellars(k) {
  laboratory(k);
  commonRooms(k);
  workshops(k);
  for (const x of [606,841]) {
    for (const s of sides) bed(k.at(x+12*s,111),'green');
    chest(k,x,178);
  }
  for (const x of [1147,1242]) {
    for (let i=-1;i<=1;i++) bed(k.at(x+24*i,470),'gold');
    for (const s of sides) chest(k,x+17*s,541);
    k.rug('gold',x,515,.18,57,22);
  }
  for (let i=0;i<3;i++) {
    const y = 259+i*90, t = 257+i*78;
    for (const x of [634,663,690]) cask(k,x,y,9);
    chest(k,683,y+46);
    if (i===1) {
      workbench(k.at(760,t+17),61,22);
      for (const x of [740,760,780]) bottle(k,x,t+17,11,5,10,'glass');
    } else {
      for (const x of [730,757,784,811]) cask(k,x,t,9);
      for (const x of [730,757,784]) chest(k,x,t+39);
    }
  }
}

// A serpent carved in relief winds up the shaft. Each pair of jaws turns
// towards the central causeway, below a mosaic on the cut capital.
function snakePillar(k) {
  k.box('slate',0,0,.3,43,43,3);
  k.lathe('stone',0,0,[[21,3.3],[21,6],[13,8],[11,11],[11,30],[16,32],[16,35],[0,35]],12);
  k.disc('bronze',0,0,35,14,1,12);
  k.disc('slate',0,0,36,12,1,12);
  k.box('bronze',0,0,37,11,11,.8,45);
  k.box('emerald',0,0,37.8,7,7,1.2,45);
  const point = i => [13*Math.cos(i*Math.PI/8),13*Math.sin(i*Math.PI/8),9+i*1.15];
  for (let i=0;i<16;i++) k.rod('moss',point(i),point(i+1),2.25+i*.08,6);
  // A flared hood tapers to a blunt snout. The ridge of the brow catches
  // the light with the carving viewed from either end of the hall.
  const skull = [[9,4,24,30],[17,10,23,33],[24,8,22,32],[34,5,20,25]];
  const cross = ([x,w,b,t])=>[[x,-w,b],[x,w,b],[x,w,t-4],[x,0,t],[x,-w,t-4]];
  for (let i=1;i<skull.length;i++) {
    const a=cross(skull[i-1]), b=cross(skull[i]);
    for (let j=0;j<5;j++) {
      const next=(j+1)%5;
      k.face('stone',[a[j],b[j],b[next]]);
      k.face('stone',[a[j],b[next],a[next]]);
    }
  }
  k.face('stone',cross(skull.at(-1)));
  k.box('slate',29,0,19,11,9,2);
  for (const s of sides) {
    k.disc('potion',25,s*5,27,1.9,2.5,6);
    k.rod('stone',[17,s*9,29],[24,s*3,32],1.5,5);
    k.lathe('marble',32,s*3,[[0,12],[1.5,20]],6);
  }
}

function brazier(k,x,y) {
  k.lathe('iron',x,y,[[9,0],[8,3],[4,5],[3,14],[11,19],[11,22],[0,22]],8);
  k.disc('brass',x,y,19,11.5,1.4,8);
  for (let i=-1;i<=1;i++) k.lathe('fire',x+5*i,y,[[4,22],[3,27],[0,34-5*Math.abs(i)]],6);
  k.light(x,y,25,58,1.35);
}

// A round seal, a stone arch and the paired locks at its sides.
function seal(k) {
  k.disc('slate',0,0,.2,73,1,24);
  k.disc('bronze',0,9,1.2,42,.5,24);
  k.disc('mosaic',0,9,1.7,39,.6,24);
  for (let i=0;i<12;i++) {
    const spoke = k.at(0,9,0,30*i);
    spoke.box('brass',0,25,2.3,2.8,22,1.4);
    spoke.box(i%2 ? 'slate' : 'emerald',0,32,3.7,6,6,2,45);
  }
  k.disc('bronze',0,9,2.3,17,2,12);
  k.lathe('emerald',0,9,[[14,4.3],[10,8],[0,8]],8);
  for (const s of sides) {
    k.box('stone',s*30,-39,1.2,22,17,27);
    k.box('bronze',s*30,-39,27,26,19,3);
    k.rod('stone',[s*30,-39,27],[0,-39,33],5,8);
    k.rod('brass',[s*30,-33,27],[0,-33,33],1.7,6);
    k.lathe('emerald',s*30,-39,[[8,30],[5,35],[0,38]],8);
    brazier(k,s*54,4);
  }
  k.box('ebony',0,-41,1.2,38,4,27);
  k.face('ebony',[[-19,-39,28.2],[0,-39,33],[19,-39,28.2]]);
  k.box('bronze',0,-38,1.2,2,2,32);
  for (const z of [7,24]) k.box('bronze',0,-38,z,38,2,2);
  k.rod('brass',[0,-38,16],[0,-35,16],6,10);
  k.rod('emerald',[0,-35,16],[0,-33,16],3.8,8);
}

// A small close-up detail next to the stone path, below the fourth column.
function diary(k) {
  k.box('ebony',0,0,0,20,15,.6);
  for (const s of sides) {
    k.box('paper',s*4.8,0,.6,9,13,1.2);
    for (let i=0;i<4;i++) k.box('ink',s*4.8,i*2-4,1.8,6,.45,.2);
  }
  k.disc('ink',4,1,2,3.8,.2,7);
  k.rod('marble',[4,1,2.2],[6,-1,7],1.2);
  k.rod('marble',[6,-1,7],[10,-3,11],1.9);
}

function cistern(k) {
  // Coping and water meet the irregular shoulders of the room in bands.
  const bands = [[297,337,629],[354,265,694],[648,265,694],[717,384,580]];
  for (let i=1;i<bands.length;i++) {
    const [y,a,b] = bands[i-1], [v,c,d] = bands[i];
    k.face('water',[[a,y,.3],[b,y,.3],[d,v,.3],[c,v,.3]]);
  }
  for (const x of [340,620]) {
    for (let j=0;j<5;j++) snakePillar(k.at(x,367+60*j,0,x===340 ? 0 : 180));
  }
  // The flared end splits the water on the approach to the round door.
  k.box('flag',483.5,242,.3,243,110,1.7);
  k.face('flag',[[362,297,2],[605,297,2],[541,365,2],[426,365,2]]);
  k.box('flag',483.5,536.5,.3,115,343,1.7);
  k.box('mosaic',483.5,497,2,66,420,.4);
  for (const s of sides) {
    k.box('brass',483.5+33*s,497,2.4,2,420,.6);
    k.box('slate',483.5+55*s,536,2,5,342,2);
    k.rod('slate',[483.5+55*s,365,2.8],[483.5+120*s,297,2.8],2.6);
  }
  for (let j=0;j<7;j++) {
    const y = 328+55*j;
    k.box('slate',483.5,y,2.4,30,30,.5,45);
    k.box('bronze',483.5,y,2.9,23,23,.5,45);
    k.box('mosaic',483.5,y,3.4,19,19,.5,45);
  }
  for (const s of sides) {
    const p=k.at(483.5+s*83,293,2);
    p.box('slate',0,0,0,32,32,2);
    p.box('stone',0,0,2,26,26,2);
    brazier(p.at(0,0,4),0,0);
  }
  seal(k.at(484,196,2));
  diary(k.at(503,574,2.4,-15));
}

// Twisting creepers on either side of the path from the trapdoor.
function snare(k,r) {
  k.disc('moss',0,0,.25,r,.4,12);
  for (let i=0;i<10;i++) {
    const vine = k.at(0,0,0,i*36), reach = r*(i%2 ? .88 : 1.11);
    let last = [0,0,3.8];
    for (let j=1;j<=6;j++) {
      const p = [reach*j/6,Math.sin(j+i)*6,3+Math.sin(.5*j)*9+(j===6 ? i : 0)];
      vine.rod(i%2?'leaf':'green',last,p,4.2-j*.48,5);
      last = p;
    }
  }
}

function wingedKey(k) {
  // The two sides of the bow are open, with the teeth pointing forwards.
  for (const s of sides) {
    k.rod('brass',[0,-8,0],[s*3,-5,0],.85,5);
    k.rod('brass',[s*3,-5,0],[0,-2,0],.85,5);
    for (let i=0;i<3;i++) k.face(i===1 ? 'glass' : 'silver',
      [[0,-2+i,0],[s*(10-i),-8+i*3,4],[s*8,-4+i*3,3]]);
  }
  k.rod('brass',[0,-2,0],[0,9,0],1,6);
  for (const y of [5,8]) k.box('brass',2,y,-.85,4,1.6,1.7);
}

function keyRoom(k) {
  k.box('slate',478,204,.06,176,132,.24);
  k.disc('bronze',473,221,.3,44,.3,24);
  k.disc('blue',473,221,.6,42,.3,24);
  for (let i=0;i<12;i++) {
    const ray = k.at(473,221,.9,30*i);
    ray.face('brass',[[-7,-15,.18],[0,i%2 ? -28 : -39,.18],[7,-15,.18]]);
  }
  k.disc('bronze',473,221,.9,16,.3,12);
  k.disc('sapphire',473,221,1.2,13,.3,12);
  for (const x of [420,473,526]) {
    k.lathe('stone',x,162,[[12,0],[12,4],[8,6],[8,24],[12,26],[12,30],[0,30]],8);
    k.disc('brass',x,162,30,9,1,8);
    k.lathe('glow',x,162,[[7,31],[5,36],[0,39]],8);
    k.light(x,162,32,67,.72);
  }
  for (let i=0;i<15;i++)
    wingedKey(k.at(400+i%5*34+5*Math.cos(3*i),196+Math.floor(i/5)*26+4*Math.sin(5*i),12+(13*i)%19,i*77));
}

function chessman(k,m,kind) {
  const h = kind==='pawn' ? 8 : kind==='king' ? 15 : 12;
  k.lathe(m,0,0,[[5.4,0],[5.4,1.3],[3.5,3],[2,h-3],[3.5,h-1],[3.5,h],[0,h]],8);
  if (kind==='knight') {
    k.rod(m,[-2,0,h],[1,0,h+6],3,6);
    k.rod(m,[0,0,h+6],[5,0,h+4],2.4,6);
    for (const s of sides) k.lathe(m,0,1.25*s,[[1.4,h+7],[0,h+11]],5);
  } else if (kind==='rook') {
    for (const x of sides) for (const y of sides) k.box(m,2.1*x,2.1*y,h,2.1,2.1,3);
  } else if (kind==='king') {
    k.box('brass',0,0,h,2,2,8);
    k.box('brass',0,0,h+4,7,2,2);
  } else k.lathe(m,0,0,[[1.8,h],[3.3,h+2],[2.5,h+4],[0,h+5]],7);
}

function chess(k) {
  k.box('walnut',0,0,0,112,112,4);
  k.box('brass',0,0,4,108,108,1);
  k.box('slate',0,0,5,104,104,.3);
  for (let i=0;i<8;i++) for (let j=i%2;j<8;j+=2) {
    const x = 13*i-52, y = 13*j-52;
    k.face('marble',[[x,y,5.5],[x+13,y,5.5],[x+13,y+13,5.5],[x,y+13,5.5]]);
  }
  // Leave a ragged front and open files instead of resetting the board.
  for (const s of sides) {
    const line = k.at(0,0,5.3,s===1 ? 0 : 180), m = s===1 ? 'ebony' : 'linen';
    if (s===1) chessman(line.at(-45.5,-45.5),m,'rook');
    for (const [x,y,kind] of [[2,1,'pawn'],[4,0,'king'],[6,2,'knight'],
      [7,0,'rook'],[5,1,'pawn'],[3,3,'knight'],[1,3,'pawn']])
      chessman(line.at(13*x-45.5,13*y-45.5),m,kind);
  }
  // One ivory rook has fallen across the middle two squares.
  const fallen = k.at(12,-6.5,10.5,13);
  fallen.rod('linen',[-9,0,0],[-6,0,0],5,8);
  fallen.rod('linen',[-6,0,0],[5,0,0],2.6,8);
  fallen.rod('linen',[5,0,0],[8,0,0],4,8);
  for (const y of sides) for (const z of sides) fallen.box('linen',9,2*y,2*z,2,2,2);
}

function brokenColumn(k,x,y,h) {
  k.box('slate',x,y,0,28,28,3);
  k.lathe('stone',x,y,[[14,3],[12,6],[9,8],[9,h],[0,h]],8);
  for (let i=0;i<5;i++) {
    const f = k.at(x,y,0,72*i);
    f.box(i%2 ? 'marble' : 'stone',12,12,0,5+i,6,3+i,i*23);
  }
}

function puzzle(k) {
  // Seven different bottles and the written riddle between two fires.
  k.rug('purple',210,517,.28,136,56);
  const table = k.at(210,517);
  workbench(table,119,28);
  const heights = [13,15,7,18,11,16,12];
  heights.forEach((h,i)=>bottle(table,15*i-45,0,11,4+i%3,h,elixirs[i]));
  table.candle(-55,6,11,9);
  table.light(-55,6,20,58);
  const stand = k.at(377,518,0,16);
  workbench(stand,43,27);
  notes(stand.at(0,0,11),28,18);
  stand.candle(17,-8,11,8);
  stand.light(17,-8,19,48);
  for (const s of sides) {
    const torch = k.at(302+26*s,538);
    torch.lathe('iron',0,0,[[8,0],[8,3],[4,5],[8,9],[8,11],[0,11]],8);
    for (const x of [-4,0,4]) torch.lathe('purple',x,0,[[3,11],[4,16],[0,29-Math.abs(x)]],6);
    torch.lathe('sapphire',0,-2,[[5,11],[4,16],[0,22]],6);
  }
}

// Tilt the glass backwards so it still catches light in an overhead view.
function mirror(k) {
  k.rug('red',0,29,.48,95,108);
  k.box('slate',0,0,.4,81,31,2);
  k.box('marble',0,0,2.4,73,25,2);
  for (const s of sides) {
    k.box('brass',s*25,0,4.4,13,16,3);
    k.rod('brass',[s*25,0,7.4],[s*25,-13,33],2.8,8);
    k.rod('brass',[s*25,-13,33],[0,-16,39],2.2,8);
    k.rod('bronze',[s*25,-13,33],[s*25,-13,4.4],2,6);
  }
  k.rod('brass',[-25,0,7.4],[25,0,7.4],2.5,8);
  const glass = (x,z,inset=0)=>[x,(7.4-z)*.5+inset,z];
  k.face('glass',[glass(-25,7.4),glass(25,7.4),glass(25,33),glass(0,39),glass(-25,33)]);
  k.face('silver',[glass(-21,20,.25),glass(-21,24,.25),glass(10,33,.25),glass(22,33,.25)]);
  k.lathe('marble',0,41,[[11,.4],[11,3],[6,5],[5,11],[10,14],[10,16],[0,16]],10);
  k.lathe('ruby',0,41,[[2,16],[6,21],[3,25],[0,25]],6);
  for (const s of sides) brazier(k,51*s,6);
}

function candleStand(k,x,y) {
  k.box('slate',x,y,0,28,28,3);
  k.lathe('stone',x,y,[[13,3],[13,5],[8,8],[8,19],[13,22],[13,24],[0,24]],8);
  k.disc('brass',x,y,24,12,1,8);
  k.candle(x,y,25,12);
  for (let i=0;i<6;i++) k.at(x,y,25,60*i).candle(8,0,0,5+i%3*2);
  k.light(x,y,31,60,.96);
}

export function caverns(k) {
  cistern(k);
  // Keep the obstacles in the same local grid as the offset vault plan.
  const v = k.at(740,0);
  v.box('slate',224,240,.02,166,176,.17);
  v.box('slate',330,273,.02,46,110,.17);
  snare(v.at(242,295),30);
  snare(v.at(277,190),24);
  brokenColumn(v,174,294,19);
  keyRoom(v);
  chess(v.at(507,436));
  // The club and the fallen masonry left behind in the guard room.
  brokenColumn(v,251,367,16);
  brokenColumn(v,398,436,11);
  v.rod('walnut',[258,399,4],[363,378,4],4);
  v.rod('oak',[320,387,12],[364,378,12],11,9);
  for (let i=0;i<3;i++) v.rod('iron',[326+i*13,386-i*2.6,12],[330+i*13,385.2-i*2.6,12],12,9);
  puzzle(v);
  v.box('slate',328,687,.04,246,116,.26);
  for (const [x,y] of [[162,591],[251,591],[230,659],[230,716]]) candleStand(v,x,y);
  mirror(v.at(396,654));
}
