// Furnishings for the named rooms that need their own layout. The local
// origin is the top left of each room in the castle plan, before wall insets.
export function specialRoom(k, room) {
  const place = k.at(room.x,room.y);
  switch (room.key) {
    case 'library-stacks': library(place,false); libraryWell(k,room); break;
    case 'library': library(place,true); break;
    case 'prefects-bathroom': bath(place); break;
    case 'hospital-wing': ward(place); break;
    case 'gryffindor-common-room': commonRoom(place); break;
    case 'trophy-room': trophies(place); break;
    case 'mirror-of-erised-room': mirror(place); break;
    case 'staffroom': staffroom(place); break;
    default: return false;
  }
  return true;
}

const sides = [-1,1];

// Open at the spine. The pages tilt in opposite directions and the
// gilt bookmark lies between them.
function book(k) {
  k.box('leather',0,0,0,14,10,.65);
  for (const s of sides) {
    k.box('paper',s*3.4,0,.65,6.2,9,.55);
    const page=(x,y,dz=0)=>[s*x,y,1.32+.11*(x-.3)+dz];
    k.face('paper',[page(.3,-4.5),page(6.5,-4.5),page(6.5,4.5),page(.3,4.5)]);
    k.face('paper',[page(6.5,-4.5),page(6.5,4.5),[s*6.5,4.5,1.2],[s*6.5,-4.5,1.2]]);
    for (const y of [-3,-1,1]) k.face('ink',[page(1.2,y,.15),page(5.4,y,.15),
      page(5.4,y+.45,.15),page(1.2,y+.45,.15)]);
  }
  k.box('gold',0,1.2,1.23,.7,10,.25);
}

function table(k,w,d) {
  for (const s of sides) {
    k.box('walnut',s*(w/2-6),0,0,5,d-1,1.5);
    k.box('oak',s*(w/2-6),0,1.5,3,d-7,7.5);
  }
  k.box('walnut',0,0,3,w-10,3,2.2);
  k.box('walnut',0,0,9,w,d,2);
  k.box('oak',0,0,11,w-2,d-2,.65);
}

function chair(k) {
  for (const s of sides) {
    k.box('ebony',s*5,-4,0,1.8,1.8,6);
    k.box('ebony',s*5,4,0,1.8,1.8,15);
  }
  k.box('ebony',0,0,5,12,11,1.6);
  k.box('leather',0,-1,6.6,10,8,1.2);
  k.box('ebony',0,4,9,9,1.7,5);
  k.box('brass',0,4,14,11,2,.8);
}

function lamp(k) {
  k.lathe('brass',0,0,[[3,0],[3,1],[1.1,2],[.9,8],[3,9]],8);
  k.lathe('glow',0,0,[[2.8,9],[3.2,12],[2,14]],8);
  k.lathe('bronze',0,0,[[3.7,14],[1,16],[0,17.5]],8);
  k.light(0,0,11,36,.68);
}

const bindings = ['leather','red','green','ink','bronze','blue','walnut','red','oak','green','leather','purple','ebony'];

// On the enclosed tiers only the spines can be seen, one run on each
// side. Build the top shelf in the round for the view down from above.
function shelves(k,length,section=0) {
  k.box('ebony',0,0,0,15,length,1.8);
  k.box('ebony',0,0,1.8,10.5,length-4,15);
  for (const s of sides) {
    const y = s*(length/2-1);
    k.box('oak',0,y,1.8,14,2,23);
    k.box('walnut',0,y,24.8,15,3,1.4);
    k.box('brass',0,y+s*1.2,14,8,.5,3);
  }
  for (let j=0;j<3;j++) {
    const z = 1.8+j*7.5;
    const count = Math.round((length-4)/4.6)+(section+j)%4-2, gap = (length-4)/count;
    k.box('walnut',0,0,z,13.5,length-4,1);
    let front=2-length/2;
    for (let i=0;i<count;i++) {
      const seed=i*7+j*13+Math.floor(i/3)+section*3;
      const back=2-length/2+(i+1)*gap+(i===count-1 ? 0 : (seed%5-2)*.39);
      const half=5.5+(seed%4)*.17, h=5.05+(seed%6)*.26;
      const cloth=bindings[seed%bindings.length];
      const top=z+1+h;
      if (j===2) {
        k.box(cloth,0,(front+back)/2,z+1,2*half,back-front-.3,h);
        // Exposed leaves sit between the boards. Vary the amount of
        // gilding and leave a few books with a closed dust jacket.
        if (seed%5) {
          const edge=half-.87, a=front+.66, b=back-.96;
          k.face(seed%3 ? 'pine' : 'paper',[[-edge,a,top+.14],[edge,a,top+.14],
            [edge,b,top+.14],[-edge,b,top+.14]]);
        }
      }
      for (const side of sides) {
        const x=half*side;
        if (j!==2) k.face(cloth,[[x,front,z+1],[x,back-.3,z+1],[x,back-.3,top],[x,front,top]]);
        if (seed%3) {
          const u=x+side*.13;
          const h=top-(seed%2 ? 1.6 : 3.8);
          k.face('brass',[[u,front+.4,h],[u,back-.7,h],[u,back-.7,h+.48],[u,front+.4,h+.48]]);
        }
      }
      front=back;
    }
  }
}

// Reuse the two central stacks one storey below the fifth-floor gallery.
export function libraryWell(k,room={x:570,y:298}) {
  const lower=k.at(room.x,room.y);
  for (const x of [120,156]) shelves(lower.at(x,86),92,x/4);
  lower.rug('blue',138,85,.2,17,98);
}

function gallery(k) {
  for (const s of sides) for (const vertical of [true,false]) {
    const half=vertical ? 39 : 54, count=vertical ? 6 : 8;
    const rail=vertical ? k.at(132+s*54,90,0,90) : k.at(132,90+s*39);
    rail.box('walnut',0,0,0,2*half,4.8,2.6);
    rail.box('oak',0,0,12.2,2*half,3.4,1.8);
    for (let i=1;i<count;i++) rail.box('bronze',half*(2*i/count-1),0,2.6,2,2,9.6);
    if (vertical) for (const x of [-half,half]) {
      rail.box('walnut',x,0,0,5.5,5.5,14.8);
      rail.lathe('brass',x,0,[[3.5,14.8],[2.5,16],[0,18]],6);
    }
  }
}

function library(k,upper) {
  // The return on the right stops short of the stair at (246,14).
  for (const x of upper ? [24,52,208] : [24,52,80,194,222]) shelves(k.at(x,86),92,Math.floor(x/4));
  shelves(k.at(248,115),35,9);
  k.rug(upper?'red':'blue',138,148,.2,105,22);
  // A rolling ladder leans against the spines.
  for (const y of [90,101]) k.rod('oak',[71,y,.55],[58.3,y,24],1.1);
  for (let i=1;i<=5;i++) {
    const x=71-2.1*i;
    k.rod('brass',[x,90,i*4],[x,101,i*4],.85);
  }
  if (!upper) {
    for (const x of [80,194]) lamp(k.at(x,22));
    return;
  }
  gallery(k);
  for (const x of [113,168]) {
    table(k.at(x,22),43,17);
    chair(k.at(x,39));
    book(k.at(x,22,11.65,x===113 ? -9 : 7));
    lamp(k.at(x+15,21,11.65));
    for (let i=0;i<3;i++) k.box(bindings[2*i],x-14,22,11.65+i*1.5,8,11,1.5,i*6-5);
  }
  // Velvet ropes close the Restricted Section between brass posts.
  for (const x of [196,226,256]) {
    k.lathe('brass',x,143,[[3.1,0],[3.1,1.5],[1,2.6],[1,11],[2.5,12],[0,14]],8);
    if (x===256) continue;
    for (const end of [x,x+30]) k.rod('red',[end,143,10],[x+15,143,6],1.1);
  }
}

function fireplace(k) {
  // Front is positive y. A deep black firebox keeps the tongues of flame
  // legible against pale floors, surrounded by two stepped stone jambs.
  k.box('slate',0,5,0,44,21,1.5);
  k.box('ebony',0,-2,1.5,38,3,17);
  k.box('black',0,7,1.5,32,14,1);
  for (const s of sides) {
    k.box('stone',s*18,2,1.5,6,12,17);
    for (const z of [1.5,15.5]) k.box('marble',s*18,2,z,8,14,2.5);
    k.rod('walnut',[-10,s*1.5+9,3.7],[10,-s*1.5+9,3.7],1.4);
  }
  k.box('stone',0,2,18.5,42,12,3.5);
  k.box('oak',0,2,22,46,14,2);
  for (let i=0;i<5;i++) {
    k.lathe(i%2?'glow':'fire',i*4.6-9.2,9+(i%2)*2,[[2,4],[3.1,7],[0,12+(i*3)%5]],6);
  }
  for (const x of [-17,17]) k.candle(x,2,24,5);
  k.light(0,10,10,62,1.45);
}

function staffroom(k) {
  k.box('walnut',138,7,0,262,3,15);
  for (let x=14;x<270;x+=16) k.box('oak',x,8,1,2,4,14);
  k.box('oak',138,7.8,15,263,4,1.6);
  fireplace(k.at(14,43,0,-90));
  k.rug('green',144,41,.2,149,60);
  table(k.at(144,41),140,25);
  k.box('green',144,41,11.65,130,8,.3);
  for (let i=0;i<6;i++) {
    const x = 89+i*22;
    chair(k.at(x,62));
    chair(k.at(x,20,0,180));
    k.box('paper',x,i%2?48:34,11.96,10,7,.3,7-i*3);
    k.disc('linen',x,i%2?34:48,11.65,2.2,2.5,8);
    k.disc('ebony',x,i%2?34:48,14.15,1.6,.25,8);
  }
  for (const x of [111,177]) lamp(k.at(x,41,11.96));
  book(k.at(144,41,11.98,-9));
  // A teacher's robe peeps through the open door of the wardrobe.
  const c=k.at(253,43,0,90);
  c.box('walnut',0,0,0,49,18,3);
  c.box('ebony',0,0,3,46,15,24);
  for (const s of sides) c.box('oak',23*s,0,3,2,17,24);
  c.box('walnut',0,0,27,50,19,2);
  for (let i=0;i<4;i++) c.box(['green','ink','red','purple'][i],-19+i*4.5,7.9,6,3.6,2,18);
  for (const door of [c.at(11,8.5),c.at(-14,14.6,0,35)]) {
    door.box('oak',0,0,3,22,2,24);
    door.box('walnut',0,1.2,6,17,.7,17);
    door.box('brass',-7,1.8,13,1.5,1.2,3);
  }
}

function bed(k) {
  // Cast iron head and foot rails, brass knobs and a folded blue coverlet.
  k.box('iron',0,0,5,24,46,2);
  k.box('linen',0,0,7,23,45,3);
  k.box('paper',0,-15,10,18,9,2.5);
  k.box('linen',0,5,10,24,28,1);
  k.box('blue',0,13,11,25,10,.8);
  for (const s of sides) {
    const h = s<0 ? 16 : 12;
    for (const x of [-11.5,11.5]) {
      k.box('iron',x,s*23,0,1.6,1.6,h);
      k.disc('brass',x,s*23,h,1.3,1.6,6);
    }
    for (const x of [-6,0,6]) k.box('iron',x,s*23,6,1,1,h-6);
    k.rod('iron',[-11.5,s*23,h],[11.5,s*23,h],.9);
    k.box('linen',0,13+s*3,11.8,25,.75,.25);
    k.box('blue',s*12.5,13,6,1,10,5.4);
  }
}

function ward(k) {
  // Stagger the two rows to clear the NE stair tower and SW doorway.
  for (const [x,y,turn] of [[26,39,0],[26,108,180],[79,81,0],[79,142,180]]) {
    bed(k.at(x,y,0,turn));
  }
  // Two concertina screens with linen stretched across metal uprights.
  for (const [x,y] of [[44,109],[60,78]]) {
    for (let i=0;i<4;i++) {
      const p=x+i%2*3, q=y+i*10-15;
      k.box('silver',p,q,0,1.5,1.5,20);
      if (i===3) continue;
      const other = p+(i%2?-3:3);
      k.face('linen',[[p,q,4],[other,q+10,4],[other,q+10,19],[p,q,19]]);
      k.rod('silver',[p,q,19],[other,q+10,19],.9);
      k.rod('blue',[p,q,7],[other,q+10,7],.8);
    }
  }
  // Two bedside chests and a taller medicine cabinet.
  for (const [x,y,h] of [[26,73,9],[79,111,9],[49,34,15]]) {
    k.box('oak',x,y,0,15,10,h);
    k.box('marble',x,y,h,17,11,1.3);
    for (const dx of [-4,4]) k.box('brass',x+dx,y+5,h-4,3,1.4,1.3);
    for (const s of sides) {
      const z=h+1.3;
      k.lathe(s<0?'emerald':'sapphire',x+s*3,y,[[2,z],[2,z+3],[1,z+4],[1,z+5]],7);
      k.disc('pine',x+s*3,y,z+5,1.3,1,7);
      k.disc('paper',x+s*3,y,z+1,2.12,1.5,7);
    }
  }
  lamp(k.at(49,48));
  lamp(k.at(91,111));
}

function bath(k) {
  // The edge of the pool follows the marble rectangle on the plan.
  k.box('water',100,101,0,150,112,1.25);
  for (const s of sides) {
    k.box('marble',100,101+s*59,0,164,8,4);
    k.box('marble',100+s*78,101,0,8,110,4);
    k.box('brass',100,101+s*55.5,4,150,.9,.3);
    k.box('brass',100+s*74.5,101,4,.9,110,.3);
  }
  // Thirty taps on each long edge and twenty on each short one.
  // The jets curve into clusters of coloured bubbles.
  const jewels = ['ruby','sapphire','emerald','glass','purple'];
  for (const s of sides) for (const long of [true,false]) {
    const row = long ? k.at(100,101-s*59,4,s===1?0:180) : k.at(100+s*78,101,4,s*90);
    const n = long?30:20;
    for (let i=0;i<n;i++) {
      const tap=row.at((i-(n-1)/2)*(long?4.87:5.1),0);
      tap.box('brass',0,0,0,2,2,4);
      tap.box('brass',0,2.6,4,1.5,7,1.4);
      tap.lathe(jewels[i%5],0,0,[[1.9,5.4],[0,7.6]],4);
      if (i!==4 && i!==n-6) continue;
      const stream=[[0,5.5,4.6],[0,10,6],[0,14,5.1],[0,18,2],[0,21,-2.8]];
      for (let j=1;j<stream.length;j++) tap.rod('glass',stream[j-1],stream[j],.7,5);
      for (let j=0;j<5+i%3;j++) {
        const r=1.25+(j*7%5)*.53, yaw=j*2.4+i;
        tap.lathe(j===3?'pink':j%2?'linen':'glass',Math.cos(yaw)*j*1.5,21+Math.sin(yaw)*j*1.5,
          [[r,-2.8],[r*.8,-2.8+.65*r],[0,-2.8+r*1.12]],6);
      }
    }
  }
  // Brass ladder and a diving board projecting over the eastern taps.
  for (const y of [95,107]) k.box('brass',188,y,0,2.5,2.5,16);
  for (const z of [4,8,12]) k.rod('brass',[188,95,z],[188,107,z],1);
  k.box('bronze',188,101,16,6,16,2);
  k.box('pine',167,101,18,48,12,1.8);
  for (const x of [146,151]) k.box('mosaic',x,101,19.8,2,12,.25);

  // Leave the double doorway clear between the washstands.
  for (const x of [27,53,147,173]) {
    k.lathe('marble',x,16,[[7,0],[4,3],[4,7],[9,9],[9,11],[7,11],[6,9.5],[0,9.5]],10);
    k.disc('water',x,16,9.6,6,1,10);
    k.box('brass',x,8,11,2,2,4);
    k.box('brass',x,10,15,2,6,1.5);
  }
  for (const x of [20,180]) {
    k.lathe('marble',x,159,[[5.5,4],[3,7],[3,13],[6,15],[6,17],[0,17]],10);
    if (x===20) {
      k.lathe('brass',x,159,[[1,17],[3.2,18],[4.5,21],[4.1,24],[2,28],[0,29]],12);
      k.disc('bronze',x,159,21.5,4.65,1,12);
    } else {
      for (let j=0;j<3;j++) k.box('linen',x,159,17+2*j,11,8,2,j*4-5);
    }
    k.light(x,159,18,39,.75);
  }
}

function armchair(k,colour) {
  for (const s of sides) {
    for (const y of [-6,6]) k.box('walnut',s*8,y,0,3,3,4);
    k.box(colour,s*9,0,4,4,19,7);
    k.rod(colour,[s*9,-9.5,11],[s*9,8,11],2.5,8);
    k.box('brass',s*9,-9.7,9.9,2,1,2);
  }
  k.box('walnut',0,0,3,18,18,2.5);
  k.box(colour,0,-2,5.5,14,15,3);
  k.box(colour,0,8,5.5,17,5.5,12);
  k.rod(colour,[-8,8,17.5],[8,8,17.5],2.75,8);
  for (const x of [-4,0,4]) k.box('gold',x,5,14,1.25,.8,1.25);
}

function commonRoom(k) {
  fireplace(k.at(15,57,0,-90));
  k.lathe('oak',44,57,[[9,0],[4,2],[3,7],[10,8],[10,10],[0,10]],12);
  book(k.at(44,57,10,19));
  for (const s of sides) armchair(k.at(70,57+s*23,0,-90+s*24),'red');

  // Arrange the chairs around a sunburst in the centre of the carpet.
  const centre=k.at(132,57);
  centre.disc('red',0,0,0,46,.4,32);
  centre.disc('gold',0,0,.4,41,.21,32);
  centre.disc('red',0,0,.61,39,.21,32);
  for (let i=0;i<12;i++) {
    const petal=centre.at(0,0,1,i*30);
    petal.face('gold',[[0,10,0],[-4,19,0],[0,i%2?25:30,0],[4,19,0]]);
  }
  centre.lathe('oak',0,0,[[7,1],[4,3],[4,8],[13,9],[13,11],[0,11]],16);
  lamp(centre.at(0,0,11));
  for (const s of sides) for (const t of sides) {
    armchair(centre.at(s*18,t*28,.82,t>0 ? -s*18 : 180+s*18),s===t?'red':'leather');
  }

  // A game paused beside the noticeboard and shelves.
  table(k.at(213,58),30,27);
  for (const s of sides) armchair(k.at(213+s*27,58,0,-s*90),'red');
  k.box('marble',213,58,11.65,23,23,.7);
  for (let i=0;i<8;i++) for (let j=i%2;j<8;j+=2) {
    const x=213+(i-3.5)*2.8, y=58+(j-3.5)*2.8;
    k.box('ebony',x,y,12.35,2.8,2.8,.24);
    if (i===0 || i===7 || i===2 && j===4 || i===4 && j===2)
      k.lathe(i<4?'brass':'silver',x,y,[[1,12.59],[.6,14],[1.1,15],[0,16.2]],6);
  }
  shelves(k.at(260,58),66);
  k.box('walnut',216,9,0,52,4,20);
  k.box('leather',216,11,3,47,1,14);
  for (let i=0;i<5;i++) k.box('paper',198+i*9,11.8,6+i%3*2,7,.5,7);
  for (const x of [215,238]) k.candle(x,9,20,6);
  k.light(220,15,22,45,.6);
}

function cup(k,metal) {
  k.lathe(metal,0,0,[[5,0],[5,1.2],[2,2.5],[1.5,6],[5.6,8],[7.2,15],
    [8,16],[7,16.5],[6.2,15.5],[5,10],[0,8]],12);
  for (const s of sides) {
    const curve=[[6*s,0,14.5],[10*s,0,15.5],[11*s,0,12],[9*s,0,9],[5*s,0,8]];
    for (let i=1;i<curve.length;i++) k.rod(metal,curve[i-1],curve[i],.9);
  }
}

function trophies(k) {
  k.rug('red',52,103,.2,24,156);
  for (let i=0;i<4;i++) {
    const base=k.at(26,26+i*43);
    base.box('slate',0,0,0,26,26,2);
    base.box('walnut',0,0,2,21,21,9);
    base.box('brass',10.8,0,4,1.1,12,5);
    base.box('marble',0,0,11,25,25,1.5);
    cup(base.at(0,0,12.5,-45),['brass','silver','bronze','brass'][i]);
  }
  // The shields lean against the stands, a pair of crossed swords behind each.
  for (let i=0;i<3;i++) {
    const stand=k.at(80,87+i*39,0,28);
    const lean=(x,h,y=0)=>[x,y+(15-h)*.55,h];
    stand.disc('slate',0,0,0,13,3);
    stand.disc('bronze',0,0,3,9,1.5);
    stand.box('walnut',0,-5,4.5,4,4,18);
    for (const s of sides) {
      stand.rod('silver',lean(-s*10,5),lean(s*10,27),1.3,4);
      stand.rod('brass',lean(-s*7,13),lean(-s*2,9),1);
    }
    for (const [size,y,m] of [[1,2.1,'brass'],[.84,2.5,['red','blue','green'][i]]]) {
      stand.face(m,[[-10,10],[10,10],[8,-2],[0,-9],[-8,-2]].map(([x,h])=>lean(x*size,15+h*size,y)));
    }
    stand.face('brass',[lean(0,10,2.9),lean(-4,17,2.9),lean(0,22,2.9),lean(4,17,2.9)]);
  }
  for (const y of [19,174]) lamp(k.at(57,y));
}

function mirror(k) {
  // The NW tower occupies the left side of the classroom. Tip the gilded
  // frame back a little so its glass and arch show even from overhead.
  const frame=k.at(95,25);
  const glass=(x,z,offset=0)=>[x,-.31*(z-4)+offset,z];
  const arch=[[-13,4],[13,4],[13,24],[10,29],[5,33],[0,36],[-5,33],[-10,29],[-13,24]];
  frame.face('glass',arch.map(([x,z])=>glass(x,z)));
  frame.face('silver',[glass(-11,10,.32),glass(-11,15,.32),glass(3,31,.32),glass(6,30,.32)]);
  for (let i=0;i<arch.length;i++) {
    frame.rod('brass',glass(...arch[i]),glass(...arch[(i+1)%arch.length]),1.8,8);
  }
  for (const s of sides) {
    frame.rod('bronze',glass(s*15,3),glass(s*15,29),1.5);
    frame.disc('brass',s*13,0,0,3.4,3,8);
    for (let j=-1;j<=1;j++) frame.rod('brass',[s*13,0,3],[s*13+j*2,5,.9],1);
    frame.lathe('brass',s*15,-7.75,[[2.4,29],[2.4,30],[0,35]],6);
  }
  frame.lathe('ruby',0,-9.92,[[0,34],[2.8,36],[0,39]],6);
  for (const x of [78,111]) k.candle(x,32,0,7);
  k.light(95,34,11,34,.55);
  table(k.at(130,23,0,6),23,16);
  chair(k.at(130,23,11.65,-11));
  k.lathe('bronze',137,42,[[5.5,0],[4,9],[0,9]],9);
  k.box('paper',112,45,.18,8,6,.2,-17);
  k.box('paper',117,46,.4,8,6,.2,15);
}
