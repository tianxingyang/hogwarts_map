import { tableRows } from './castle-plan.js';

// Looking from the double doors towards the dais, left to right.
const houses = [['green','silver'], ['blue','bronze'], ['gold','ebony'], ['red','brass']];
const sides = [-1,1];

function pier(k) {
  k.box('slate',0,0,0,9.6,9.6,2);
  k.lathe('marble',0,0,[[4.7,2],[3.8,4],[3.4,17],[5.7,20],[0,20]],8);
  k.box('stone',0,0,20,11,11,2);
  k.disc('brass',0,0,16,4,.9,8);
}

// A cut through the side arcades leaves the springers and the pointed
// arches. Each banner hangs forward a little, with a fold down its spine.
function bay(k, field, trim) {
  const rib = [[-29,22],[-25,26],[-16,30],[0,33],[16,30],[25,26],[29,22]];
  for (let i=1; i<rib.length; i++) {
    const [x,z]=rib[i-1], [u,v]=rib[i];
    for (const y of [-2,2])
      k.face('marble',[[x,y,z],[u,y,v],[u,y,v+2],[x,y,z+2]]);
    for (const h of [0,2])
      k.face('stone',[[x,-2,z+h],[u,-2,v+h],[u,2,v+h],[x,2,z+h]]);
  }
  k.rod('brass',[-20,0,29.5],[20,0,29.5],.85);
  for (const s of sides) {
    const p = (x,z,offset=0) => [s*x,1.3-x*.1+(29-z)*.09+offset,z];
    k.face(field,[p(0,6),p(13,12),p(13,29),p(0,29)]);
    for (const t of [-.2,.2]) {
      k.face(trim,[p(0,6,t),p(13,12,t),p(13,14,t),p(0,8,t)]);
      k.face(trim,[p(0,13,t),p(5,20,t),p(0,26,t)]);
    }
  }
}

function arcades(k) {
  for (const y of [630,826]) {
    for (let i=0; i<5; i++) pier(k.at(905+58*i,y));
    houses.forEach((colours,i) => bay(k.at(934+58*i,y,0,y===630?0:180),...colours));
  }
}

function trestle(k, length, depth, top, wood) {
  const span = length-22, n = Math.ceil(span/72);
  k.box('walnut',0,0,3,span,2,2);
  for (let i=0; i<=n; i++) {
    const x = -span/2+i*span/n;
    k.box('walnut',x,0,0,4,depth-4,1.5);
    k.box('oak',x,0,1.5,3,depth-10,top-3.5);
  }
  k.box('walnut',0,0,top-2,length-1,depth-1,1);
  k.box(wood,0,0,top-1,length,depth,1);
}

function bench(k, length, cloth) {
  for (const x of [11-length/2,0,length/2-11]) k.box('walnut',x,0,0,3,5,4.5);
  k.box('oak',0,0,4.5,length,6,1.6);
  if (cloth) k.box(cloth,0,0,6.1,16,6,1);
}

// Shallow gilt chargers. Leave the centre of the boards clear for serving.
function setting(k,x,y,side) {
  k.lathe('brass',x,y,[[2.55,0],[3.7,.8]],8);
  k.lathe('linen',x,y,[[0,.25],[2.97,.25]],8);
  k.lathe('brass',x+5*side,y-1.6*side,[[1,0],[.36,1.3],[1.38,2.2],[1.5,3.4],[0,3]],5);
}

function fruitBowl(k) {
  k.lathe('silver',0,0,[[1,0],[1,.6],[3.2,2],[0,1.6]],7);
  for (const s of sides) k.lathe(s<0?'ruby':'leaf',s*1.3,0,[[.8,1.8],[1.4,2.8],[0,4.25]],6);
}

function jug(k) {
  k.lathe('bronze',0,0,[[1.5,0],[2.7,1.4],[2.4,3.1],[1.1,4.2],[1.2,5.8],[2.2,6.5],[0,6.2]],7);
  k.rod('brass',[1,0,5],[3.8,0,4.5],.46,5);
  k.rod('brass',[3.8,0,4.5],[2,0,1.8],.46,5);
}

function supper(k,i) {
  const [field,trim] = houses[i];
  for (const sign of sides) {
    bench(k.at(0,sign*17.3),202);
    for (let j=0; j<12; j++) setting(k.at(0,0,11),-99+j*18,sign*7,sign);
  }
  k.box(field,0,0,11,212,6,.34);
  for (const s of sides) {
    k.box(trim,0,s*3,11,212,.65,.5);
    fruitBowl(k.at(s*36,0,11.34));
    jug(k.at(s*76,0,11.34,s*90+90));
    const end = k.at(s*106,0,0,s*90);
    end.box(field,0,-.25,4,6.6,.5,7.35);
    end.box(trim,0,-.55,4.7,6.6,.3,1);
  }
  // Tapers hang at different heights, so their flames separate when the
  // camera comes down to the level of the banners.
  for (let j=0; j<10; j++) {
    const n = j*13+i*7;
    k.candle(-94+j*21+4*Math.cos(n),Math.sin(n*1.6)*10,17+n%10,7+n%5);
  }
}

function chair(k, colour, high=false) {
  const frame = high ? 'brass' : 'walnut', h=high ? 22 : 15;
  for (const s of sides) {
    k.box(frame,s*5,-5,0,1.7,1.7,h+1);
    k.box('walnut',s*5,4,0,1.7,1.7,5);
    k.box(frame,s*5,-.6,8,1.7,9,1.2);
    k.box(frame,s*5,3,6,1.6,1.6,2);
  }
  k.box('oak',0,0,5,12,11,1.4);
  k.box(colour,0,0,6.4,10,9,1.6);
  k.box(colour,0,-5,6,9,1.5,h-6);
  k.box(frame,0,-5,h-1,11,2,1.4);
  k.face(frame,[[-5,-5,h],[5,-5,h],[0,-5,h+(high?6:3)]]);
}

function dais(k) {
  // Leave a passage behind the chairs for the door to the rear chamber.
  // Stop before the round staircase at the far corner of the hall.
  for (let i=0; i<3; i++) k.box(i===2?'parquet':'marble',0,-2-i,1.4*i,138-3*i,44-2*i,1.4);
  const deck=k.at(0,0,4.2);
  trestle(deck,128,17,10,'walnut');
  deck.box('red',0,0,10,128,17,.45);
  deck.box('brass',0,8,10.45,128,.7,.25);
  for (let i=0; i<8; i++) {
    const x = i*16-56;
    chair(deck.at(x,-16),i===4?'red':'leather',i===4);
    setting(deck.at(0,0,10.45),x,0,1);
  }
  for (const x of [-48,0,48]) {
    deck.lathe('brass',x,4,[[2.4,10.45],[1,11.5],[.9,15],[2,16],[0,16]],7);
    deck.candle(x,4,16,6);
  }
  deck.light(0,2,23,54);
}

function hearth(k, wide) {
  const w=wide ? 58 : 34, stone=wide ? 'stone' : 'marble';
  k.box('slate',0,2,0,w+4,23,2);
  k.box('ebony',0,-6,2,w,5,20);
  for (const s of sides) {
    k.box(stone,s*(w/2-3),0,2,6,14,17);
    k.box('bronze',s*(w/2-3),0,15,7,15,1);
  }
  k.box(stone,0,0,19,w,15,4);
  k.box('walnut',0,0,23,w+3,17,2);
  k.box('iron',0,10,4,w-10,1,1);
  for (let x=9-w/2; x<w/2-6; x+=5) {
    k.box('walnut',x,5,2,3.6,12,3,18);
    k.lathe('fire',x,6,[[2,4],[3,7],[0,x%2?14:11]],5);
    k.rod('iron',[x,10,2],[x,10,6],.52,4);
  }
  k.light(0,10,10,wide ? 64 : 42,1.4);
}

function copperPot(k, x, y) {
  k.lathe('bronze',x,y,[[5,0],[6.5,3],[6,9],[7,10],[5.6,10]],10);
  k.disc('walnut',x,y,8,5.9,.45,10);
  for (const s of sides) k.box('brass',x+7*s,y,7,4,2,1.6);
}

function pantry(k) {
  // This side room has a spiral staircase cutting into its lower corner.
  for (const x of [1240,1266,1292]) {
    k.lathe('oak',x,645,[[9,0],[11,11],[9,22],[0,22]],10);
    for (const h of [3,17]) k.disc('iron',x,645,h,10.6,2,10);
    k.disc('pine',x,645,22,7,.5,10);
  }
  trestle(k.at(1248,724),39,20,11,'oak');
  copperPot(k.at(1248,724,11),0,0);
}

// A silver fruit bowl and the green pear face out into the passage.
function kitchenEntrance(k) {
  const frame = k.at(876,720,0,90);
  frame.box('brass',0,0,3,18,2,18);
  frame.box('walnut',0,1,4,16,1,16);
  frame.face('silver',[[-7,2,11],[7,2,11],[3,2,6],[-3,2,6]]);
  frame.rod('ruby',[-4,2,12],[-4,3,12],2.4,7);
  frame.lathe('leaf',1.5,3,[[2,10],[3.2,12.5],[1.5,15],[1,17],[0,17]],8);
  frame.rod('bronze',[1.5,3,17],[2.5,3,18],.5,4);
  const board=k.at(850,784,0,90);
  trestle(board,66,19,10,'pine');
  copperPot(board.at(-21,0,10),0,0);
  // A rolling pin and a half-shaped loaf in the recess by the door.
  board.rod('walnut',[0,-8,12],[0,8,12],1);
  board.rod('oak',[0,-5,12],[0,5,12],2);
  board.lathe('linen',18,0,[[6,10],[6,11],[3,12],[0,12]],9);
}

function kitchenFixtures(k) {
  hearth(k.at(1197,744,0,90),true);
  kitchenEntrance(k);
  pantry(k);
  for (const y of [636,822]) {
    const shelf=k.at(1030,y,0,y===636?0:180);
    trestle(shelf,205,15,10,'oak');
    for (const x of [-86,-56,56,86]) copperPot(shelf.at(0,0,10),x,0);
    for (const x of [-36,36]) shelf.box('iron',x,-5,10,1.8,2,17);
    shelf.box('iron',0,-5,26,75,2,1.6);
    for (const x of [-24,0,24]) {
      shelf.box('bronze',x,-3,18,2,1.4,9);
      shelf.rod('bronze',[x,-4,17],[x,-1,17],5.8,10);
      shelf.rod('brass',[x,-1,17],[x,0,17],4.5,10);
    }
  }
  for (const x of [980,1080]) for (const y of [682,776]) k.light(x,y,26,65,.85);
}

function banquet(k,i) {
  // A folded cloth by the end of the preparation table.
  const towel=k.at(-102,0,0,i%2?180:0);
  towel.box('linen',0,7,11,7,9,.35);
  towel.box('linen',0,11.25,4,7,.5,7.35);
  towel.box('red',0,11.55,5,7,.25,.8);
  for (let j=0; j<8; j++) {
    const dish=k.at(-90+j*26,0,11,(j%3-1)*12);
    dish.lathe('silver',0,0,[[0,.3],[6,.3],[8,1.6]],10);
    const kind = (i+(i%2 ? 7-j : j)+(j>3?1:0))%4;
    if (kind===0) {
      // Iced cakes with a band of filling and a cherry on top.
      dish.disc('leather',0,0,.3,5.3,4,10);
      dish.disc('ruby',0,0,2,5.5,.8,10);
      dish.disc('linen',0,0,4.3,5.5,1,10);
      dish.disc('ruby',0,0,5.3,1.2,1,6);
    } else if (kind===1) {
      for (const x of [-3.3,0,3.3]) dish.rod('pine',[x,-4,2],[x,4,2],1.6,6);
    } else if (kind===2) {
      for (const x of sides) for (const y of sides)
        dish.lathe(x===y?'ruby':'leaf',x*2.6,y*2.6,[[2,.3],[2.6,2.4],[1,5],[0,4.8]],6);
    } else {
      dish.lathe('bronze',0,0,[[6,.3],[6.4,1.5],[5,4.5],[3,5.5],[0,5.5]],10);
      dish.disc('brass',0,0,5.5,1.4,1.5,8);
    }
  }
}

export function greatHall(k, kitchen=false) {
  tableRows.forEach((y,i)=>{
    const table = k.at(1031,y);
    trestle(table,212,22,11,kitchen?'pine':'oak');
    if (kitchen) banquet(table,i);
    else supper(table,i);
  });
  if (kitchen) return kitchenFixtures(k);
  arcades(k);
  dais(k.at(1165,716,0,90));
  hearth(k.at(860,751),false);
  for (const s of sides) chair(k.at(868+18*s,792,0,180-s*30),'leather');
  for (const x of [977,1084]) for (const y of [686,777]) k.light(x,y,24,65,.95);
}

// Paired glass bulbs with the tint of the gems showing through the waist.
function hourglasses(k) {
  k.box('slate',0,0,0,98,21,2.5);
  k.box('marble',0,0,2.5,99,22,1.5);
  ['ruby','gold','sapphire','emerald'].forEach((gem,i)=>{
    const h=k.at(i*24-36,0,4);
    h.lathe(gem,0,0,[[5,2],[6.9,5],[6,7],[1,12],[1,13],[6,18],[6.9,21],[5,23]],9);
    for (const z of [0,23]) {
      h.disc('brass',0,0,z,10,2,10);
      h.disc('bronze',0,0,z+.5,10.4,1,10);
    }
    for (const x of sides) for (const y of sides)
      h.box('brass',x*6.6,y*6.6,2,1.25,1.25,21,45);
    h.lathe(gem,0,0,[[5,25],[3.7,27],[0,28]],8);
    h.disc('brass',0,0,12,2,1,7);
    for (const s of sides) for (const z of [6.5,18.5])
      h.rod('glass',[-.6,1.1*s,12.5],[-3.3,s*6,z],.5,4);
  });
}

function torch(k) {
  k.lathe('iron',0,0,[[4,0],[3,3],[1.8,4],[1.8,12],[5,16],[0,16]],7);
  k.disc('brass',0,0,15,5.4,1.6,8);
  k.lathe('fire',0,0,[[3,16],[3.8,19],[0,27]],6);
  k.light(0,0,20,42,1.1);
}

function shield(k,field) {
  for (const s of sides) {
    k.rod('iron',[-6*s,0,2],[6*s,0,23],.75,5);
    k.face('silver',[[4*s,0,22],[8*s,0,20],[9*s,0,28]]);
  }
  k.face('brass',[[-7,1,19],[7,1,19],[6,1,12],[0,1,6],[-6,1,12]]);
  k.face(field,[[-6,1.3,18],[6,1.3,18],[5,1.3,12],[0,1.3,7.5],[-5,1.3,12]]);
  k.rod('brass',[0,1.3,14],[0,2.5,14],1.9,7);
}

function broomCupboard(k) {
  for (const x of [857,865,873]) {
    k.rod('oak',[x,561,6],[x+2,548,25],.85);
    k.lathe('leather',x,561,[[4,0],[3.3,4],[1,8]],6);
    k.disc('brass',x,561,5,3,1.4,6);
  }
  k.lathe('oak',866,583,[[5,0],[6,8],[5,8]],8);
  k.disc('water',866,583,6,5.3,1,8);
  k.disc('iron',866,583,2,5.6,1,8);
}

function rearChamber(k) {
  hearth(k.at(1260,635),false);
  k.rug('purple',1260,678,.2,66,46);
  for (const s of sides) chair(k.at(1260+s*22,688,.36,180-s*35),'purple');
  // A gilded frame with the empty violet chair from the room illustration.
  const frame=k.at(1295,629.5);
  frame.box('brass',0,0,3,30,3,23);
  frame.box('ink',0,2,5,26,1.2,19);
  frame.box('purple',0,3,10,14,1,11);
  frame.box('pink',0,3.4,10,17,1,2);
  for (const s of sides) frame.box('brass',s*6,3,7,1,1,16);
}

export function entranceHall(k) {
  k.rug('red',708,666,.2,50,109);
  for (const y of [640,676,712]) pier(k.at(600,y));
  shield(k.at(600,645),'red');
  shield(k.at(600,717),'blue');
  for (const x of [666,750]) torch(k.at(x,716));
  hourglasses(k.at(800,658));
  broomCupboard(k);
  // Leave the middle clear for the first years' path from the oak doors.
  bench(k.at(511,669),70,'red');
  bench(k.at(511,717),70);
  torch(k.at(474,693));
  rearChamber(k);
}
