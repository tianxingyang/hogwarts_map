import { towerSites } from './castle-plan.js';

// The unfolded towers have different radii and doors. In each room the
// secondary stair and its parapet occupy a circle of radius 43 at (32,42).
// A bay faces into the room, with its back against the round wall.
const bay = (k, bearing, radius) => k.at(0,0,0,bearing).at(0,-radius);

function globe(k, material, x, y, z, r, sides = 8) {
  k.lathe(material,x,y,[[0,z-r],[.8*r,z-.62*r],[r,z],[.8*r,z+.62*r],[0,z+r]],sides);
}

// Eight-point wind rose. Each ray has two contrasting halves, and four
// shorter rays make the direction of the cardinals clear at a distance.
function windRose(k, r, z, bright, dark) {
  for (let i=0; i<8; i++) {
    const ray = k.at(0,0,z,i*45);
    const tip = [0,-r*(i%2 ? .67 : 1),0], centre = [0,0,0];
    ray.face(bright,[centre,tip,[r*.105,-r*.27,0]]);
    ray.face(dark,[centre,tip,[-r*.105,-r*.27,0]]);
  }
}

function lamp(k, z) {
  k.disc('bronze',0,0,0,4,1.4,8);
  k.disc('brass',0,0,1.4,.85,z-1.4,6);
  k.lathe('glow',0,0,[[0,z-1.3],[4.9,z+1],[2.5,z+6],[0,z+6.3]],8);
  k.lathe('red',0,0,[[5.6,z+.5],[5.6,z+1.8],[2.9,z+6.3],[0,z+6.6]],10);
  k.disc('brass',0,0,z+.1,5.8,.7,10);
  k.light(0,0,z,36,.83);
}

function chair(k, cloth) {
  k.box('walnut',0,0,0,15,13,4);
  k.box(cloth,0,0,4,15.4,14,3);
  k.box('walnut',0,-6,5,16,3,12);
  k.box(cloth,0,-4.1,7,13,2.6,9);
  for (const x of [-7,7]) {
    k.box('oak',x,1,4,2.4,13,5);
    k.box('brass',x,1,9,2.5,13.5,.7);
  }
}

function shelf(k, width, rows) {
  const n = Math.floor(width/3), d = (width-4)/n;
  const colours = ['blue','leather','red','paper','green','bronze','ebony'];
  k.box('walnut',0,-2.3,0,width,2,7*rows+1);
  for (const x of [1-width/2,width/2-1]) k.box('oak',x,0,0,2,8,7*rows+1);
  for (let j=0; j<rows; j++) {
    k.box('oak',0,0,j*7,width,8,1);
    for (let i=0; i<n; i++) {
      const h = 4.2+((i*3+j*5)%7)*.26;
      k.box(colours[(i*5+j*3)%7],d*(i-(n-1)/2),1,1+j*7,d-.18,4.6,h);
    }
  }
  k.box('walnut',0,0,rows*7,width+1,9,1.6);
  k.box('brass',0,4.6,rows*7+.6,width+1,.6,.55);
}

// Leave the canopy open in section. The four curtains gather at a gold
// cord, so the pillow and folded counterpane are visible from above.
function fourPoster(k, parcel) {
  k.box('walnut',0,0,3,22,42,2.4);
  k.box('oak',0,-20,4,22,2,11);
  k.box('linen',0,0,5.4,20,39,3);
  k.box('linen',0,-14,8.4,16,7,2.2);
  k.box('red',0,5,8.4,20.4,27,1.6);
  k.box('gold',0,14,10,20.4,1.8,.3);
  k.box('linen',0,-7.8,10,20.4,3,.7);
  for (const sign of [-1,1]) {
    k.box('oak',0,sign*20,24,23,2,1.6);
    k.box('red',0,sign*20,20.5,21,1.6,3.5);
    k.box('brass',0,sign*20,20,21,1.7,.6);
    k.box('oak',sign*10.8,0,24,1.8,40,1.6);
    // Gathered valance between the posts, with a narrow woven hem.
    const scallop = (y,h) => [sign*(h===0 ? 10.8 : 12),y,24+h*(.8+3.5*Math.sin(Math.abs(y)*Math.PI/18))];
    for (let y=-18; y<18; y+=6) {
      const hem = scallop(y,-1), next = scallop(y+6,-1);
      k.face('red',[scallop(y,0),scallop(y+6,0),next,hem]);
      k.face('gold',[hem,next,[next[0],next[1],next[2]-.65],[hem[0],hem[1],hem[2]-.65]]);
    }
    for (const end of [-1,1]) {
      const x = sign*10.8, y = end*20;
      k.box('walnut',x,y,0,1.9,1.9,26.3);
      k.disc('brass',x,y,26.3,1.45,1.8,6);
      const edge = [x,y,24], fold = [x+sign*1.6,y-end*2,13];
      k.face('red',[edge,[x,y-end*13,24],fold]);
      k.face('red',[fold,[x,y-end*6,2],[x,y,2]]);
      k.face('red',[edge,fold,[x,y,2]]);
      k.box('brass',fold[0],fold[1],12,2,3,1.1);
    }
  }
  k.box('leather',0,27,0,18,9,7);
  k.box('walnut',0,27,5,18.3,9.3,.8);
  for (const x of [-6,6]) k.box('brass',x,27,.5,1.5,9.6,6.9);
  k.box('brass',0,31.8,3.2,3,.7,2.7);
  if (parcel) {
    k.box('paper',-2,27,7,6,6,4);
    k.box('green',-2,27,7.1,1,6.3,4.3);
    k.box('green',-2,27,7.1,6.3,1,4.5);
  }
}

function dormitory(k) {
  // Five beds, spaced far enough apart for the trunks at their narrow end.
  [217,257,297,337,377].forEach((a,i) => fourPoster(bay(k,a,62),i===2));
  k.rug('red',-8,-10,.18,28,28,13);
  for (const a of [86,237,317]) lamp(bay(k,a,73),14);
}

function commonRoom(k) {
  for (const a of [266,295,325,36,65]) shelf(bay(k,a,85),35,3);
  // The stars on the blue carpet echo the ceiling removed by the cut.
  const rug = k.at(-20,-23);
  rug.disc('bronze',0,0,.12,36,.32,32);
  rug.disc('blue',0,0,.44,34.5,.24,32);
  windRose(rug,23,.85,'gold','brass');
  for (let i=0; i<16; i++) windRose(bay(rug,i*22.5,29),i%2 ? 2.6 : 4,.85,'linen','gold');
  for (const a of [55,196,278]) chair(bay(rug,a,41),'blue');
  const desk = k.at(-28,-3);
  desk.lathe('oak',0,0,[[6,.7],[2,3],[2,8],[12,9],[12,10.5],[0,10.5]]);
  desk.box('leather',0,0,10.5,14,9,.7,11);
  for (const i of [-1,1]) desk.at(0,0,0,11).box('paper',3.3*i,0,11.2,6.3,8.4,.5);
  desk.candle(0,-8,10.5,5);
  desk.light(0,-8,15,26,.62);
  // A jewelled diadem displayed on a fluted marble stand in the alcove.
  const plinth = bay(k,0,79);
  plinth.lathe('marble',0,0,[[13,0],[13,2],[9,3],[7,16],[11,17],[11,19],[0,19]],8);
  plinth.disc('blue',0,0,19,9,.75);
  plinth.lathe('silver',0,0,[[7,19.75],[7.6,22.5],[6.4,22.5],[6,19.75]]);
  for (let i=0; i<8; i++) {
    const tooth = bay(plinth,45*i,7);
    tooth.face('silver',[[-2.5,0,22.5],[0,0,i===4 ? 29 : 26],[2.5,0,22.5]]);
  }
  globe(plinth,'sapphire',0,7.7,23.5,2);
  for (const a of [-14,14]) {
    const banner = bay(k,a,83);
    banner.disc('bronze',0,0,0,1,32,6);
    banner.rod('brass',[-8,0,32],[8,0,32],1);
    for (const side of [-6,6]) {
      banner.face('blue',[[0,4,6],[side,1,13],[side,1,32],[0,4,32]]);
      banner.face('brass',[[0,4.3,16],[side*.65,2.35,24],[0,4.3,29]]);
    }
  }
  for (const a of [308,80]) lamp(bay(k,a,65),16);
}

// Refractor on a three-legged wooden stand. Telescoping brass tubes,
// objective, eyepiece and finder are mounted along the same inclined axis.
function telescope(k, scale) {
  const p = (x,y,z) => [x*scale,y*scale,z*scale];
  const barrel = (from,to,r,m,offset=0) => {
    const at = d => p(offset,-d,21+.36*d);
    k.rod(m,at(from),at(to),r*scale,10);
  };
  for (let i=0; i<3; i++) {
    const leg = k.at(0,0,0,i*120);
    leg.disc('bronze',0,-16*scale,0,2.3*scale,1.7*scale,6);
    leg.rod('walnut',p(0,-16,1.3),p(0,-2.5,17),1.6*scale,5);
    leg.rod('bronze',p(0,-16,1.3),p(0,-14,3.7),1.9*scale,5);
    leg.rod('brass',p(0,-11,6.5),p(0,0,7),.64*scale,5);
  }
  k.disc('bronze',0,0,15*scale,5*scale,3*scale,10);
  k.rod('brass',p(-7,0,21),p(7,0,21),2.1*scale,8);
  barrel(-23,-13,2,'ebony');
  barrel(-15,4,3.8,'bronze');
  barrel(4,28,5.2,'brass');
  barrel(27,32,6.4,'bronze');
  barrel(32,32.5,5.3,'glass');
  barrel(-3,19,1.55,'brass',5.8);
  for (const d of [-14,1,19]) barrel(d,d+1.5,d<4 ? 4.5 : 5.6,'ebony');
}

function astronomy(k) {
  // An inset compass and the principal telescope. Two smaller instruments
  // point out over different parts of the parapet.
  const platform = k.at(-14,-23);
  platform.disc('bronze',0,0,.15,32,.62,24);
  platform.disc('slate',0,0,.77,30,.45,24);
  windRose(platform,28,1.4,'brass','linen');
  for (let i=0; i<36; i++) {
    if (i%9) bay(platform,10*i,29).face('brass',[[-.85,0,1.4],[.85,0,1.4],[0,i%3?2:4,1.4]]);
  }
  telescope(platform.at(0,0,1.22,-58),1);
  for (const angle of [5,87]) telescope(bay(k,angle,76),.74);
  // Chart with a rolled edge and a pair of paperweights.
  const table = bay(k,48,74);
  for (const x of [-16,16]) table.box('walnut',x,0,0,3,19,10);
  table.box('oak',0,0,10,43,22,2);
  table.box('paper',-2,0,12,31,17,.35);
  windRose(table.at(-2,0),7,12.55,'ink','bronze');
  table.rod('linen',[-16,-9,13.1],[-16,9,13.1],1.4);
  for (const y of [-6,6]) table.disc('brass',12,y,12.35,1.5,1,6);
  // Orrery with concentric tracks and two crossing brass arms.
  const model = k.at(-63,17);
  model.lathe('walnut',0,0,[[10,0],[11,2],[5,4],[4,9],[20,11],[20,13],[0,13]],16);
  model.disc('blue',0,0,13,19,.4,20);
  for (const r of [10,17]) model.lathe('brass',0,0,[[r-1,13.6],[r,13.6]],24);
  model.disc('brass',0,0,13.4,2.2,9,8);
  globe(model,'glow',0,0,25,6,10);
  for (const [a,r,h,m] of [[15,10,19,'ruby'],[129,17,17,'glass'],[262,17,21,'sapphire']]) {
    const arm = model.at(0,0,0,a);
    arm.rod('brass',[0,0,h],[0,-r,h],.65);
    globe(arm,m,0,-r,h,3);
  }
  model.light(0,0,25,35,.7);
}

// A barn owl on a rail. The face is inclined upwards so it is readable
// even with the view close to vertical.
function owl(k, coat) {
  k.lathe(coat,0,0,[[1,0],[4,3],[4.4,8],[3,11],[0,12]],7);
  globe(k,coat,0,0,11.4,4.6,7);
  k.face('linen',[[-3.9,2.8,13.5],[3.9,2.8,13.5],[0,5.5,8.5]]);
  for (const s of [-1,1]) {
    k.face('walnut',[[s*3.2,2,9],[s*5,.4,7],[s*3,-3,0]]);
    k.rod('ebony',[s*1.7,3.5,12],[s*1.7,4.7,12.5],1.1,5);
  }
  k.face('gold',[[-.9,4.6,11.7],[.9,4.6,11.7],[0,6.2,9.8]]);
}

function owlery(k) {
  // Stagger the back rail above the front one so both rows can be seen.
  for (const [i,a] of [220,257,294,331,8,45,82].entries()) {
    const rack = bay(k,a,67);
    for (const x of [-14.5,14.5]) {
      rack.box('oak',x,-6,0,3,3,21);
      rack.box('oak',x,7,0,3,3,8);
      rack.rod('walnut',[x,7,7],[x,-6,17],1.2,5);
    }
    for (const [y,z] of [[-6,20],[7,8]]) {
      rack.rod('pine',[-16.5,y,z],[16.5,y,z],1.6,7);
      if (i%3===1 && y>0) continue;
      owl(rack.at((i%2 ? 1 : -1)*(y>0 ? 6 : -7),y,z+1.2,i*13%47-23),['oak','leather','walnut'][i%3]);
    }
  }
  // Straw is scattered in small drifts rather than a repeating grid.
  for (const a of [228,251,278,313,359,38,61]) {
    const patch = bay(k,a,57);
    for (let i=0; i<19; i++) {
      const blade = patch.at(18*Math.sin(i*7+a),16*Math.cos(i*11+a),.18+(i%4)*.14,i*133);
      blade.face(i%3 ? 'gold' : 'pine',[[-5,0,0],[4,-.6,0],[6,.7,0],[-1,1,0]]);
    }
  }
  for (const a of [244,349,69]) {
    const nest = bay(k,a,48);
    nest.lathe('pine',0,0,[[6,0],[10,4],[10,6],[8,6],[6,2],[0,2]],10);
    nest.lathe('leather',0,0,[[9,2.5],[10.3,4.3]],10);
    for (const x of [-3,3]) nest.lathe('linen',x,0,[[0,2],[2.6,3.5],[2.2,6],[0,7.5]],6);
  }
  const post = k.at(-19,-10,0,-20);
  for (const x of [-16,16]) post.box('walnut',x,0,0,3,20,11);
  post.box('oak',0,0,11,42,23,2);
  for (const [x,y,a] of [[-8,-4,-7],[6,3,12],[-9,5,-12]]) {
    const mail = post.at(x,y,13,a);
    mail.box('paper',0,0,0,11,6.5,.35);
    mail.face('linen',[[-5.5,-3,.52],[5.5,-3,.52],[0,1.6,.52]]);
    mail.disc('ruby',0,1,.53,1.15,.4,7);
  }
  post.disc('ink',12,-6,13,2,3,6);
  post.face('linen',[[12,-6,16],[15,-7,23],[20,-7,26],[16,-6,19]]);
}

function teaTable(k, i) {
  const cloth = ['red','purple','pink','green','gold'][i%5];
  k.lathe('walnut',0,0,[[4,0],[1.8,2],[1.8,7],[8,8]],7);
  k.disc(cloth,0,0,7.8,8.6,1.55,10);
  k.disc('brass',0,0,8.35,8.85,.55,10);
  for (let j=0; j<10; j++)
    bay(k,j*36,7.6).face('gold',[[-1.25,0,9.55],[1.25,0,9.55],[0,1.4,9.55]]);
  for (const sign of [-1,1]) {
    k.disc(sign>0 ? 'red' : 'purple',0,sign*12,0,4.4,4,8);
    if ((i+sign)%3) k.box('leather',0,sign*16,2,8,1.5,6);
  }
  if (i%4===0) {
    k.disc('bronze',0,0,9.35,4,1.8,8);
    globe(k,'glass',0,0,14.5,4.7);
  } else {
    for (const d of [-4,4]) {
      k.lathe('linen',0,d,[[1.2,9.35],[2.1,11.9],[1.6,11.9],[1.45,11.4]],7);
      k.disc('oak',0,d,11.1,1.6,.35,7);
    }
    k.box('paper',-4,0,9.35,3,4,.3,i*21);
  }
}

function divination(k) {
  // Twenty round tables, including the large scrying table. Leave a way
  // in from the silver ladder between the rings and the spiral stair.
  for (let i=0; i<12; i++) teaTable(bay(k,i===0 ? 219 : 214+21*i,76),i);
  for (let i=0; i<7; i++) teaTable(bay(k,227+32*i,42),12+i);
  const centre = k.at(-7,-7);
  centre.rug('purple',0,0,.16,28,26,11);
  centre.lathe('oak',0,0,[[7,0],[3,3],[3,8],[12,9],[12,11],[0,11]],12);
  centre.disc('red',0,0,11,13,1,16);
  centre.lathe('brass',0,0,[[7,12],[4,14],[6,16]],10);
  globe(centre,'glass',0,0,21,7.3,12);
  globe(centre,'glow',-3,2,26.4,1.35,6);
  for (const a of [247,309,13,75]) lamp(bay(k,a,59),17);
  const hatch = k.at(-23.6,51,0,9);
  hatch.box('walnut',0,0,.15,18,22,1.4);
  hatch.box('black',0,0,1.55,15,19,.3);
  hatch.box('oak',0,-10,1.55,18,1.7,19);
  for (const x of [-5,5]) hatch.rod('silver',[x,-7,1.9],[x,7,11],.88);
  for (let i=0; i<5; i++) hatch.rod('silver',[-5,i*3-6,2.55+1.95*i],[5,i*3-6,2.55+1.95*i],.66);
}

const chambers = {
  'gryffindor-tower': dormitory, 'ravenclaw-tower': commonRoom,
  tower: astronomy, owlery, 'north-tower-divination': divination,
};

export function furnishTowers(k) {
  for (const [key,x,y] of towerSites) chambers[key](k.at(x,y));
}

export function headmaster(k) {
  const study = k.at(1000,352);
  study.rug('red',0,1,.14,49,45);
  for (const angle of [131,180,229]) shelf(bay(study,angle,36),22,3);
  // Soft brim and the bent tip of a leather hat high on the rear shelf.
  const hat = study.at(0,36,22.6);
  hat.lathe('leather',0,0,[[0,0],[7.7,.55],[8,1.3],[5,1.4],[4.2,5],[3,7.5]],9);
  hat.lathe('walnut',0,0,[[5,1.6],[4.9,3]],9);
  for (let j=0;j<9;j++) {
    const rim = i => [3*Math.cos(2*Math.PI*i/9),3*Math.sin(2*Math.PI*i/9),7.5];
    hat.face('leather',[rim(j),rim(j+1),[-4,-2,14]]);
  }
  chair(study.at(0,20,0,180),'green');
  const desk = study.at(0,3);
  for (const x of [-14,14]) {
    desk.box('walnut',x,0,0,8,13,11);
    for (const y of [-5,5]) desk.disc('brass',x,y,.5,4.6,1.8,6);
  }
  desk.box('oak',0,0,11,42,18,2);
  const bow = x => -12+x*x/147;
  desk.face('oak',Array.from({length:7},(_,i)=>[i*7-21,bow(i*7-21),13]));
  for (let x=-21; x<21; x+=7) {
    const edge = h => [[x,bow(x),h],[x+7,bow(x+7),h]];
    desk.face('brass',[...edge(11),...edge(12).reverse()]);
    desk.face('walnut',[...edge(12),...edge(13).reverse()]);
  }
  desk.box('green',0,0,13,24,14,.35);
  desk.box('paper',-2,0,13.35,11,12,.31,9);
  for (let i=0; i<4; i++) desk.at(-2,0,0,9).box('leather',0,i*2-3,13.66,8-i%3,.46,.18);
  desk.disc('ink',9,-4,13.35,1.85,3,6);
  desk.face('linen',[[9,-4,16],[10,-4,22],[16,-5,28],[14,-5,21]]);
  desk.candle(-16,0,13,7);
  desk.light(-16,0,20,35,.9);
  // A bowl of silver light above a double-door cabinet.
  const cabinet = bay(study,90,33);
  cabinet.box('ebony',0,0,0,20,13,10);
  cabinet.box('ebony',0,-6,10,20,1.5,11);
  for (const s of [-1,1]) {
    cabinet.box('walnut',s*9,0,10,1.6,13,11);
    cabinet.box('walnut',s*4.7,6.5,1,8.8,.8,8);
    cabinet.box('brass',s*2,7,4,.8,1,3);
  }
  cabinet.lathe('marble',0,0,[[4,10],[7.5,14],[7.5,15],[6.7,15],[6.2,14]],12);
  cabinet.disc('silver',0,0,13.6,6.5,.6,12);
  cabinet.disc('glass',0,0,14.2,5,.3,12);
  // A gilt perch at the door and silver instruments on a thin-legged stand.
  const perch = bay(study,320,33);
  perch.disc('brass',0,0,0,6,1.5);
  perch.disc('brass',0,0,1.5,1,20,8);
  perch.rod('brass',[-8,0,21],[8,0,21],1.4,8);
  const stand = bay(study,270,33);
  for (const x of [-6,6]) for (const y of [-4,4]) stand.disc('silver',x,y,0,.7,10,6);
  stand.box('walnut',0,0,10,17,13,1.5);
  for (const [x,h] of [[-4,7],[3,12]]) {
    stand.lathe('silver',x,0,[[3,11.5],[1,14],[1,11+h],[3,12+h]],8);
    globe(stand,'glass',x,0,13+h,2.8);
  }
}
