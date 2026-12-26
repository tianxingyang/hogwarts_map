// The ordinary ranges share furniture, but named rooms use the objects in
// their place cards. Work from the top left of the cell in the floor plan.
const both = [-1,1];
const bindings = ['red','green','leather','blue','walnut','gold','purple'];
const house = ['green','red','blue','gold'];

function folio(k,x,y,z,turn=0) {
  const a = k.at(x,y,z,turn);
  a.box('leather',0,0,0,13,8,.65);
  for (const d of both) a.box('paper',3*d,0,.65,5.6,7,.44);
  a.box('red',1,2.5,1.1,.6,4,.2);
}

function books(k,x,y,z,n) {
  for (let i=0;i<n;i++) {
    const a = k.at(x,y,z+i*2.5,i%2 ? 5 : -5);
    a.box(bindings[i%7],0,0,0,14,10,2.5);
    a.box('paper',0,-.3,.6,14.3,9.8,1.3);
  }
}

// The spines are inset into a single bank of books. At overview scale
// these strips read as bindings without hundreds of hidden book faces.
function shelves(k,w,files=false) {
  k.box('walnut',0,0,0,w,9,20);
  k.box('oak',0,0,20,w+2,11,1.6);
  for (const z of [1,7,13]) {
    k.box('oak',0,0,z,w,10,.9);
    const n = Math.floor((w-4)/(files ? 10 : 3.8)), step = (w-4)/n;
    for (let i=0;i<n;i++) {
      const x = 2-w/2+i*step, end = x+step-.28;
      const h = z+6-(files ? .3 : (i*3+z)%5*.35);
      k.face(files ? 'oak' : bindings[(i*3+z)%7],[[x,4.7,z+1],[end,4.7,z+1],[end,4.7,h],[x,4.7,h]]);
      if (files) k.box('brass',(x+end)/2,5,z+3,4,1,1.7);
    }
  }
}

function table(k,width=40) {
  for (const d of both) k.box('walnut',d*(width/2-4),0,0,2.6,11,9);
  k.box('walnut',0,0,3,width-4,1.6,2);
  k.box('oak',0,0,9,width,14,2);
}

function chair(k,trim) {
  for (const d of both) k.box('walnut',4*d,0,0,1.5,8,5);
  k.box(trim,0,0,5,11,10,2);
  k.box('walnut',0,4.2,7,11,1.6,6);
  k.box(trim,0,4.2,13,10,2,1.5);
}

function pupils(k,trim,width=38,variation=0) {
  table(k,width);
  for (const d of both) chair(k.at(d*width*.26,13),trim);
  const x = width*.24*(variation%2 ? -1 : 1);
  folio(k,-x,0,11,5);
  if (variation===2) books(k,x,0,11,1);
  else k.box('paper',x,0,11,9,6,.35,-8);
}

// A desk faces away from its chair, towards the entry side.
function study(k,trim,lit=false) {
  k.rug(trim,0,-4,.18,50,42);
  table(k);
  chair(k.at(0,-15,0,180),trim);
  folio(k,1,0,11,-6);
  k.disc('ink',11,-2,11,1.8,2.8,6);
  k.rod('paper',[11,-2,13],[14,-4,20],.55,4);
  if (lit) {
    k.disc('brass',-14,0,11,3,1,8);
    k.candle(-14,0,12,7);
    k.light(-14,0,18,32,.9);
  }
}

function board(k,w=42) {
  k.box('walnut',0,0,2,w+3,3,20);
  k.box('slate',0,1.6,5,w,.8,15);
  k.box('oak',0,2,4,w+3,3,1.2);
  for (const d of both) {
    k.box('oak',d*(w/2-2),0,0,3,6,3);
    k.box('oak',d*(w/2-2),-2,3,2,2,19);
    k.box('brass',d*(w/2-2),-2,21,2.5,2.5,2);
  }
  for (let i=0;i<3;i++) k.box('linen',-w*.2,2.2,16-i*3,w*(.32-.055*i),.5,.6);
  k.box('paper',w*.25,2.2,8,7,.5,9);
}

function trunk(k) {
  k.box('leather',0,0,0,24,14,10);
  k.box('oak',0,0,10,25,15,3);
  for (const x of [-8,8]) k.box('bronze',x,0,0,2,15.4,13.3);
  k.box('brass',0,7.5,7,4,1,5);
}

function barrel(k,x,y) {
  k.lathe('oak',x,y,[[8,0],[10,9],[8,18],[0,18]],9);
  for (const z of [3,13]) k.disc('iron',x,y,z,9.35,1.8,9);
  k.disc('walnut',x+4,y,18,1.4,.6,6);
}

function packingCase(k) {
  k.box('pine',0,0,0,20,19,15);
  for (const d of both) k.box('walnut',8*d,0,0,2,19.5,15.5);
  k.box('oak',0,0,15,23,2,1.5,42);
  k.box('oak',0,0,15,19,2,1,-42);
}

function bench(k,w) {
  for (const d of both) k.box('walnut',d*(w/2-5),0,0,3,9,5);
  k.box('oak',0,0,5,w,11,2);
}

// Clip the usable rectangle short of round turrets. Turn it so the door
// is at the bottom, keeping a strip clear for the door at its actual offset.
function ordinary(k,{id,w,h,kind,side,x,y}) {
  if (id==='N0') { x+=79; w-=79; }
  if (id==='S0') h-=81;
  if (id==='S2' || id==='H3' || id==='H2') h-=56;
  if (id==='A3') { y+=56; h-=56; }
  const turn = {S:0,W:90,N:180,E:-90}[side];
  const a = k.at(x+w/2,y+h/2,0,turn);
  if (Math.abs(turn)===90) [w,h]=[h,w];
  const b = a.at(-w/2,-h/2), cx = w/2;
  const variant = Math.floor(x/13+y/7)%4, trim = house[variant];
  if (kind==='class') {
    const cols = Math.min(4,Math.floor((w-16)/48)), rows = Math.max(1,Math.floor((h-31)/34));
    board(b.at(cx,12));
    for (let i=0;i<rows;i++) for (let j=0;j<cols;j++) {
      const px = 10+(j+.5)*(w-20)/cols, py = rows===1 ? h*.45 : 30+i*(h-70)/(rows-1);
      pupils(b.at(px,py),trim,38,(i+j+variant)%3);
    }
  } else if (kind==='study') {
    shelves(b.at(cx,15),Math.min(78,w-26));
    study(b.at(cx,h*.5+8),trim);
    if (w>126) {
      trunk(b.at(w-24,h*.5,0,90));
      books(b,23,h*.45,0,4);
    }
    if (w>165) for (const d of both) {
      const end=cx+d*(w/2-53);
      shelves(b.at(end,15),44);
      chair(b.at(end,h*.58,0,-d*75),trim);
    }
    if (h>125) for (const d of both) chair(b.at(cx+20*d,h*.72,0,d*18),trim);
    if (variant%2) books(b,cx-11,15,21.6,2);
  } else if (kind==='store') {
    if (w<60) {
      barrel(b,cx,22);
      trunk(b.at(cx,46));
    } else {
      if (variant===2) packingCase(b.at(cx-13,21));
      else trunk(b.at(cx-13,21));
      barrel(b,cx+13,22);
      if (h>=73) {
        if (variant===0) packingCase(b.at(cx-10,43));
        else barrel(b,cx-10,44);
      }
      if (w>95) barrel(b,cx+34,23);
    }
  } else if (kind==='bare') {
    // In unused teaching rooms the benches have been pushed aside.
    if (h>120 || w>115) {
      b.rug(trim,cx,h*.46,.18,Math.min(58,w-52),h*.53);
      for (const d of both) {
        const u=cx+d*(w/2-17);
        bench(b.at(u,h*.48,0,90),h*.49);
        b.disc('bronze',u,16,0,5,2,8);
        b.candle(u,16,2,12);
      }
      if (w>155) for (const d of both) trunk(b.at(cx+d*45,20));
    } else if (variant===0) trunk(b.at(cx,20));
    else if (variant===1) bench(b.at(cx,16),w-24);
  }
}

// A clearing instead of desks in the former storeroom.
function grove(k) {
  k.box('lawn',65.5,56,.15,111,92,.3);
  for (const [x,y,r] of [[26,68,12],[37,27,15],[85,29,12],[104,51,10],[54,84,10]]) {
    k.disc('moss',x,y,.45,r*.95,.22,9);
    k.lathe('walnut',x,y,[[4,.45],[2,8],[1.2,21]],6);
    for (let i=0;i<3;i++) {
      const a=2.4*i+x, u=x+r*.56*Math.cos(a), v=y+r*.56*Math.sin(a), z=19+4*i;
      k.rod('walnut',[x,y,3],[u,v,1.4],.88,4);
      k.rod('walnut',[x,y,9],[u,v,z],1.3,5);
      k.lathe(i===1?'moss':'leaf',u,v,[[0,z-4],[r*.55,z-2],[r*.7,z+2],[r*.42,z+6],[0,z+8]],7);
    }
  }
  // A curve of tree stumps and a broken line of starlight.
  for (const [x,y] of [[31,47],[45,59],[65,72],[84,79],[81,48]]) {
    k.disc('walnut',x,y,.45,5,4.5,8);
    k.disc('pine',x,y,4.95,4,.6,8);
  }
  for (const [x,y,z] of [[43,50,27],[51,52,25],[56,59,25],[64,57,24],[74,63,23],[88,60,22]])
    k.lathe('glow',x,y,[[0,z-2],[1,z],[0,z+2]],4);
}

function feather(k,colour='linen') {
  k.rod('brass',[-8,0,0],[6,0,4],.35,4);
  for (const d of both) {
    const side=[1,3*d,3.5];
    k.face(colour,[[-5,0,1],side,[0,0,2]]);
    k.face(colour,[[0,0,2],side,[8,0,4.5]]);
  }
}

// The hanging specimen is a single bent spine with tapered paired ribs,
// open wings and horns. It crosses the aisle above the desks.
function bones(k) {
  const ivory='linen', spine=i=>[Math.sin(i*.58)*3,i*6-38,24+Math.sin(i*.65)*3];
  for (let i=0;i<13;i++) {
    const [x,y,z]=spine(i), r=1.7-.085*i;
    k.rod(ivory,[x,y,z],spine(i+1),r,6);
    k.rod(ivory,[x,y,z],[x,y+1,z+3*r],r*.6,5);
    if (i<3 || i>8) continue;
    const span=12-(i-5)**2*.7;
    for (const d of both) {
      const joint=[x+d*span,y+2,z-1];
      k.rod(ivory,[x,y,z],joint,.86,5);
      k.rod(ivory,joint,[x+d*span*.74,y+4,z-6],.62,5);
    }
  }
  for (const d of both) {
    k.rod(ivory,spine(4),[24*d,-20,32],1,6);
    k.rod(ivory,[24*d,-20,32],[29*d,-4,28],.86,5);
    for (let i=0;i<3;i++) k.rod(ivory,[29*d,-4,28],[d*(31-6*i),14+5*i,23],.59,5);
    k.rod(ivory,[d*3,-38,25],[8*d,-31,29],1.1,5);
  }
  k.lathe(ivory,0,-40,[[0,20],[4,21],[5,25],[3,27],[0,28]],7);
  k.box(ivory,0,-45,21,6,6,4);
  for (const d of both) k.disc('ink',d*2.6,-42,25,1.2,1.8,6);
}

function gramophone(k) {
  k.box('walnut',0,0,0,20,15,5);
  k.disc('black',-2,0,5,6,.7);
  k.disc('brass',-2,0,5.7,1.5,.5,8);
  k.rod('bronze',[8,3,5],[8,3,11],1.4);
  // Faceted horn, flared to one side over the record.
  const rim=i=>[8+8*Math.cos(i*Math.PI/6),9+6*Math.sin(i*Math.PI/6),19-4*Math.sin(i*Math.PI/6)];
  for (let i=0;i<12;i++) {
    k.face(i%2?'brass':'bronze',[[8,3,11],rim(i),rim(i+1)]);
    k.rod('brass',rim(i),rim(i+1),.58,4);
  }
}

function lesson(k,key) {
  switch (key) {
    case 'classroom-11': return grove(k);
    case 'muggle-studies-classroom':
      board(k.at(46,13));
      table(k.at(94,23),32);
      gramophone(k.at(94,22,11));
      for (const x of [35,94]) for (const y of [44,73]) pupils(k.at(x,y),'green',38,x===35?1:2);
      break;
    case 'history-of-magic-classroom':
      k.rug('blue',49,98,.18,17,146);
      board(k.at(49,177,0,180),60);
      table(k.at(49,151));
      books(k,62,151,11,4);
      folio(k,42,151,11);
      for (const x of [24,74]) for (const y of [39,78,117]) pupils(k.at(x,y,0,180),'leather',28);
      for (let i=0;i<4;i++) {
        const x=19+20*i;
        k.box(house[i],x,171,14,10,1,12);
        k.face(house[i],[[x-5,170.5,14],[x+5,170.5,14],[x,170.5,8]]);
        k.box('brass',x,171,26,12,2,1);
      }
      break;
    case 'dada-classroom':
      board(k.at(48,119,0,180));
      pupils(k.at(63,48,0,180),'blue');
      pupils(k.at(32,91,0,180),'blue');
      pupils(k.at(71,91,0,180),'blue',32);
      bones(k.at(55,69));
      // Leave the west side free for stair A and the corner turret.
      trunk(k.at(22,151));
      // Empty pixie cage on the chest.
      k.disc('bronze',22,151,13,7,1);
      for (let i=0;i<8;i++) {
        const a=k.at(22,151,0,45*i);
        a.rod('iron',[6,0,14],[6,0,22],.45,4);
        a.rod('iron',[6,0,22],[0,0,26],.45,4);
      }
      break;
    case 'transfiguration-classroom':
      board(k.at(77,93,0,180));
      table(k.at(76,72));
      for (const x of [32,86]) pupils(k.at(x,41,0,180),'green');
      // Match and silver needle on the teacher's demonstration cloth.
      k.box('green',76,72,11,32,11,.25);
      k.rod('pine',[64,70,12],[73,74,12],.75);
      k.disc('ruby',73,74,11.25,1.4,1.65,6);
      k.rod('silver',[80,74,12],[88,69,12],.63);
      k.lathe('silver',88,69,[[0,11.25],[1.5,12],[0,13]],6);
      break;
    case 'charms-classroom':
      board(k.at(138,101,0,180));
      books(k,138,81,0,6);
      k.rug('blue',138,48,.18,29,48);
      for (const x of [110,166]) k.candle(x,93,0,13);
      k.light(138,93,12,55,.85);
      for (const x of [35,86,190,241]) for (const y of [41,81]) {
        pupils(k.at(x,y,0,180),'blue');
        feather(k.at(x-6,y,16+(x+y)%6,x-y));
      }
      break;
  }
}

function hearth(k) {
  k.box('slate',0,0,0,27,8,17);
  for (const d of both) k.box('stone',d*13,2,0,6,11,17);
  k.box('marble',0,2,17,35,13,3);
  k.box('bronze',0,6,0,20,5,3);
  for (const x of [-6,1,6]) k.lathe('fire',x,6,[[3,3],[2,7],[0,13-Math.abs(x)*.6]],6);
  k.light(0,9,8,38,1.2);
}

// A roundel on a vertical surface, with a raised lip.
function plate(k,m,x,y,z,r) {
  const point=(a,lift)=>[x+r*Math.cos(a),y+lift,z+r*Math.sin(a)];
  const rim=Array.from({length:12},(_,i)=>point(i*Math.PI/6,1));
  k.face(m,rim);
  for (let i=0;i<12;i++)
    k.face('brass',[rim[i],rim[(i+1)%12],point((i+1)*Math.PI/6,0),point(i*Math.PI/6,0)]);
}

function mirror(k,w=26) {
  k.box('bronze',0,0,0,w,3,24);
  plate(k,'brass',0,1,21,w*.4);
  k.box('glass',0,2,3,w-5,.7,19);
  plate(k,'glass',0,1.7,21,w*.3);
  for (const d of both) k.box('brass',d*(w/2-2),0,0,4,7,3);
}

function office(k,key) {
  switch (key) {
    case 'filchs-office':
      for (const d of both) shelves(k.at(48+d*33,74,0,d*90),89,true);
      shelves(k.at(48,125,0,180),54,true);
      study(k.at(48,82,0,180),'red');
      k.box('paper',36,80,11,9,6,.3,-12);
      k.disc('ruby',36,80,11.3,1.1,.5,7);
      // The solitary oil lamp above the papers and a pair of manacles.
      k.lathe('bronze',48,75,[[0,17],[3,18],[3,19],[0,19]],8);
      k.lathe('glow',48,75,[[1.5,19],[2.6,22],[1.8,24]],8);
      k.lathe('bronze',48,75,[[3,24],[.6,27],[0,27]],8);
      k.light(48,75,21,45,1.2);
      k.rod('brass',[48,117,18],[48,121,18],1.6);
      trunk(k.at(24,151,0,-5));
      for (const d of both) {
        k.rod('iron',[48,117,18],[48+10*d,117,11],.75);
        k.lathe('silver',48+10*d,117,[[4,8],[4,11],[3,11],[3,8]],10);
      }
      break;
    case 'mcgonagall-office':
      shelves(k.at(16,58,0,-90),66);
      study(k.at(56,99),'green',true);
      for (const d of both) chair(k.at(62+d*16,136,0,d*22),'red');
      // A tartan hanging on the east wall.
      k.box('green',99,105,3,1,68,17);
      for (let i=0;i<6;i++) k.box('red',98,78+i*11,3,1,3,17);
      for (const z of [6,15]) k.box('gold',97.3,105,z,.6,68,1);
      k.rod('brass',[98,68,21],[98,142,21],1.4);
      trunk(k.at(34,29,0,90));
      books(k,34,29,13,2);
      break;
    case 'dada-office':
      study(k.at(60,56,0,180),'blue',true);
      mirror(k.at(15,59,0,-90));
      // The seven locks, all on the same chest.
      k.box('walnut',62,87,0,49,13,12);
      k.box('leather',62,87,12,50,14,2);
      for (let i=0;i<7;i++) {
        const x=41+i*7;
        k.box('brass',x,80,7,4,2,7.4);
        k.box('ink',x,78.9,9,1,.4,2);
      }
      k.disc('brass',97,62,0,9,2);
      k.lathe('bronze',97,62,[[6,2],[3,7],[2,10]],8);
      k.lathe('glass',97,62,[[0,10],[9,17],[3,22],[0,26]],8);
      k.disc('brass',97,62,16.5,9.3,1,8);
      break;
    case 'umbridge-office':
      study(k.at(52,49,0,180),'pink');
      feather(k.at(55,47,12,-30),'black');
      chair(k.at(52,26,0,180),'pink');
      k.lathe('pink',67,49,[[2,11],[3.6,15],[1.5,18],[2,20]],8);
      hearth(k.at(51,92,0,180));
      for (const d of both) {
        const a=k.at(d<0?12:108,50,0,d*90);
        a.box('pink',0,0,1,64,2,20);
        for (let i=-2;i<=2;i++) {
          const x=12*i,z=12+(i%2)*2;
          plate(a,'marble',x,1,z,5.7);
          // Pointed ears on each little porcelain plate.
          a.face('leather',[[x-2.5,2.2,z+3],[x+2.5,2.2,z+3],[x+1.8,2.2,z-2],[x-1.8,2.2,z-2]]);
          a.face('marble',[[x-2,2.4,z+3.2],[x+2,2.4,z+3.2],[x,2.4,z+1.5]]);
        }
      }
      break;
    case 'slughorn-office':
      hearth(k.at(45,14));
      k.rug('purple',45,40,.2,64,32);
      k.lathe('walnut',45,40,[[8,0],[3,4],[3,9],[13,9],[13,11],[0,11]],12);
      for (const d of both) chair(k.at(45+d*21,41,0,-d*90),'purple');
      for (const [x,y,m] of [[44,44,'emerald'],[39,38,'ruby'],[49,38,'gold']]) {
        k.lathe(m,x,y,[[2.3,11],[2.3,16],[1,17],[1,20]],8);
        k.disc('brass',x,y,20,1.25,.8,8);
      }
      for (const d of both) k.lathe('brass',45+8*d,43,[[2,11],[.6,12],[.6,14],[2.5,16],[2.5,18]],7);
      break;
    case 'flitwick-office':
      shelves(k.at(70,73,0,180),91);
      study(k.at(64,43,0,180),'blue',true);
      books(k,24,48,0,7);
      books(k,113,53,0,4);
      feather(k.at(113,48,17,35));
      break;
  }
}

function basin(k) {
  k.lathe('marble',0,0,[[5,0],[3,7],[8,10],[8,12],[6,12],[5,10],[0,10]],10);
  k.disc('water',0,0,10,5.7,1.1,10);
  k.rod('brass',[0,-7,11],[0,-7,16],.8);
  k.rod('brass',[0,-7,16],[0,-3,16],.8);
}

function wash(k,{key,w,h,side}) {
  if (key==='moaning-myrtle-bathroom') {
    const b=k.at(45,46);
    b.lathe('marble',0,0,[[12,0],[9,8],[10,17],[6,18]],8);
    b.lathe('ebony',0,0,[[6,18],[6,1]],8);
    b.disc('black',0,0,1,6,.6,8);
    for (let i=0;i<4;i++) basin(b.at(0,0,0,i*90).at(0,15));
    // The discoloured tap on the sink that conceals the shaft.
    b.rod('emerald',[0,-8,16],[1,-9,14],.7,5);
    b.rod('emerald',[1,-9,14],[-1,-10,13],.7,5);
    b.disc('water',-16,12,0,8,.22,10);
    b.box('ink',-22,-17,0,8,11,1.7,19);
    b.box('brass',-22,-17,1.7,4,1,.25,19);
  } else {
    const a=side==='E'?k.at(0,h/2,0,-90):k.at(w/2,0);
    for (const d of both) {
      basin(a.at(d*13,25));
      a.box('brass',d*13,11,8,17,2,13);
      a.box('glass',d*13,12,9,15,.5,11);
    }
    if (key==='girls-bathroom-1f') {
      a.rod('walnut',[-20,49,2],[2,43,2],1.7);
      a.rod('oak',[-21,49,3],[-11,46,3],3.3);
    } else {
      const bench=a.at(-17.5,42);
      bench.box('walnut',0,0,0,18,13,5);
      bench.box('linen',0,0,5,15,9,1.6);
      bench.box('linen',0,0,6.6,14,8,1.5,6);
      if (key==='boys-bathroom-7f') folio(bench,0,0,8.1,-10);
    }
  }
}

function forbidden(k) {
  const a=k.at(46.5,93);
  a.box('iron',0,0,0,40,42,1.1);
  for (let i=-2;i<=2;i++) a.box('oak',i*7,0,1.1,6.7,36,1);
  for (const d of both) {
    a.box('iron',0,12*d,2.1,34,2.5,1);
    a.box('bronze',-17,d*12,1.1,6,4,2.5);
    const x=46.5+d*26;
    k.lathe('stone',x,27,[[9,0],[9,3],[5,5],[5,19],[8,21],[8,23],[0,23]],8);
    k.lathe('fire',x,27,[[3,23],[3.5,27],[0,32]],7);
  }
  a.lathe('brass',11,0,[[4,2.1],[4,3.5],[2.8,3.5],[2.8,2.1]],10);
  k.light(46,27,24,61,.9);
  // A harp left beside the hatch.
  const b=k.at(46,46,0,-18);
  b.box('oak',0,0,0,24,8,3);
  b.rod('walnut',[-10,0,3],[-8,0,25],2);
  b.rod('oak',[10,0,3],[-3,0,21],2.4);
  b.rod('brass',[-8,0,25],[-2,0,21],1.5);
  for (let i=0;i<5;i++) b.rod('brass',[-6+i*2,0,3],[-6+i*2,0,23-2.75*i],.3,4);
}

function training(k) {
  shelves(k.at(15,52,0,-90),63);
  k.rug('red',55,54,.18,44,67);
  for (const x of [41,69]) {
    const a=k.at(x,17);
    a.box('walnut',0,0,0,12,6,2);
    a.rod('oak',[0,0,2],[0,0,17],1.6);
    for (let i=0;i<3;i++) plate(a,i%2?'linen':'red',0,1+i*1.1,15,10-3*i);
    k.lathe('purple',x,77,[[9,.2],[10,2],[8,4],[3,4.6],[0,4]],8);
    k.disc('brass',x,77,4,1.1,.7,6);
  }
}

export function furnishCell(k,room) {
  const {key,kind,x,y}=room;
  if (!key) return ordinary(k,room);
  const a=k.at(x,y);
  switch (kind) {
    case 'class': return lesson(a,key);
    case 'study': return office(a,key);
    case 'wash': return wash(a,room);
    case 'trapdoor': return forbidden(a);
    case 'room': return training(a);
    case 'statue':
      // Stone hood on a stepped plinth. A gap at the back leads down.
      a.box('black',29,55,.16,24,26,.2);
      for (let i=0;i<4;i++) a.box('slate',29,55+i*3,.36,20,2.3,2.5-i*.55);
      a.lathe('stone',29,39,[[14,0],[14,3],[10,5],[7,17],[9,20],[4,22],[0,22]],8);
      a.lathe('marble',29,36,[[5,20],[7,24],[5,27],[0,31]],8);
      a.lathe('slate',29,37,[[9,25],[5,27],[0,34]],8);
      a.box('bronze',29,29.2,23,2,1,1.6);
      break;
    case 'mirror':
      if (key!=='collapsed-hogsmeade-passage') break;
      a.box('black',108,153,.2,32,42,.3);
      for (let i=0;i<4;i++) a.box('slate',108,161+i*3,.5,29,2.5,2.6-i*.66);
      mirror(a.at(109,153,0,154),34);
      for (let i=0;i<13;i++) {
        const u=i*2.4, r=6+i*1.25;
        a.lathe(i%3?'stone':'slate',101+r*Math.cos(u),111+r*Math.sin(u),
          [[8,0],[7,3],[3,6+8*Math.cos(u)**2],[0,6+9*Math.cos(u)**2]],5);
      }
      a.box('walnut',102,111,11,56,6,5,27);
      trunk(a.at(36,51,0,12));
      break;
  }
}
