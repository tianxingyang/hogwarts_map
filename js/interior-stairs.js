// A narrow contrasting nosing keeps the individual steps legible even
// when viewed directly from above, where all risers disappear.
function step(k,material,trim,a,b,c,d) {
  const lip = (p,q) => p.map((v,i) => v+.13*(q[i]-v));
  const left = lip(a,d), right = lip(b,c);
  k.face(trim,[a,b,right,left]);
  k.face(material,[left,right,c,d]);
}

// A flight runs from the landing at y=0 to the first step at y=h. Only the
// exposed part of the ascent is visible above this floor's cut.
export function stair(k, { x, y, w, h, angle=0, kind, mark }) {
  const s = k.at(x,y,0,angle);
  const grand = kind==='grand', staff = kind==='staff';
  const count = staff ? 5 : Math.ceil(h/7);
  const rise = (grand ? 18.9 : staff ? 12 : 15.6)/count;
  const edge = i => staff ? h*[0,.16,.32,.68,.84,1][i] : i*(grand ? h-.2 : h)/count;
  // The broad flight beneath the lake narrows through the stone portal.
  const throat = !grand && w>90 ? 20 : 0;
  const width = y => throat ? 25+(w/2-25)*Math.max(0,(y-throat)/(h-throat)) : w/2;
  const tread = staff ? 'oak' : grand ? 'marble' : 'flag';
  const siding = staff ? 'walnut' : grand ? 'stone' : 'slate';
  const rails = [[],[]];
  for (let i=0; i<count; i++) {
    const a = edge(i), b = edge(i+1), z = rise*(count-i), u = width(a), v = width(b);
    step(s,tread,siding,[v,b,z],[-v,b,z],[-u,a,z],[u,a,z]);
    s.face(siding,[[-v,b,z],[v,b,z],[v,b,z-rise],[-v,b,z-rise]]);
    if (!i) s.face(siding,[[-u,a,0],[u,a,0],[u,a,z],[-u,a,z]]);
    if (grand) runner(s,w*.22,a+.2,b+.2,z+.2,rise);
    if (staff && i===2 && mark) monogram(s,(a+b)/2,z,mark);
    const end = i===0 || i===count-1;
    for (const side of [-1,1]) {
      s.face(siding,[[side*u,a,0],[side*v,b,0],[side*v,b,z],[side*u,a,z]]);
      const y = (a+b)/2, x = side*(width(y)-(grand ? 5 : 2.1));
      const rail = rails[side===1 ? 1 : 0];
      if (grand) {
        if (end) newel(s,x,y,z,i!==0);
        else s.lathe('marble',x,y,[[1.9,z],[1,z+2],[1,z+4],[1.8,z+6.6]],6);
        if (end) rail.push([x,y,z+6.6]);
      } else if (end || i%2===0) {
        s.disc(end ? 'bronze' : 'iron',x,y,z,end ? 1.55 : .78,5,6);
        // Except at the portal, all the posts share a straight handrail.
        if (end) rail.push([x,y,z+5]);
        if (!i && throat) rail.push([x,throat,z+5-rise*(throat-y)/(b-a)]);
      }
    }
  }
  for (const rail of rails) {
    if (grand) {
      const [a,b] = rail;
      s.rod('walnut',a,b,1.75,8);
      s.rod('brass',[a[0],a[1],a[2]+1.5],[b[0],b[1],b[2]+1.5],.7);
    } else {
      for (let i=1; i<rail.length; i++) s.rod(staff ? 'brass' : 'bronze',rail[i-1],rail[i],1);
    }
  }
}

// The bound edges follow both the tread and the vertical face of each riser.
function runner(k, r, a, b, z, rise) {
  const strip = (m,l,r) => {
    k.face(m,[[l,a,z],[r,a,z],[r,b,z],[l,b,z]]);
    k.face(m,[[l,b,z],[r,b,z],[r,b,z-rise],[l,b,z-rise]]);
  };
  strip('red',-r,-r+2);
  strip('gold',-r+2,-r+4);
  strip('red',-r+4,r-4);
  strip('gold',r-4,r-2);
  strip('red',r-2,r);
  k.face('brass',[[-r-1,a,z+.18],[r+1,a,z+.18],[r+1,a+.65,z+.18],[-r-1,a+.65,z+.18]]);
}

function newel(k,x,y,z,lit) {
  const p = k.at(x,y,z);
  p.box('bronze',0,0,0,8.4,6,.85);
  p.box('marble',0,0,.85,6.6,5,4.9);
  p.box('brass',0,0,5.75,8,6,1.25);
  if (lit) {
    p.lathe('bronze',0,0,[[3,7],[2,8],[3.1,9]],6);
    p.lathe('glow',0,0,[[3.1,9],[2.5,13]],6);
    p.lathe('brass',0,0,[[2.5,13],[3,13.5],[0,16.4]],6);
    p.light(0,0,11,25,.85);
  } else p.lathe('brass',0,0,[[2,7],[2.65,8.2],[0,10]],6);
}

// The two staff flights keep their plan letters on a wide middle tread.
function monogram(k,y,z,mark) {
  k.box('ebony',0,y,z,11,10,.3);
  const stroke = (a,b,c,d) => {
    const r = .76/Math.hypot(c-a,d-b), dx = r*(b-d), dy = r*(c-a);
    k.face('brass',[[a+dx,y+b+dy,z+.5],[c+dx,y+d+dy,z+.5],
      [c-dx,y+d-dy,z+.5],[a-dx,y+b-dy,z+.5]]);
  };
  if (mark==='A') {
    stroke(-3.2,3.8,0,-3.8);
    stroke(3.2,3.8,0,-3.8);
    stroke(-2,1,2,1);
  } else {
    stroke(-2.6,-4,-2.6,4);
    for (const v of [-3.3,0,3.3]) stroke(-2.6,v,2.3,v);
    stroke(2,-3.2,2,0);
    stroke(2.6,0,2.6,3.2);
  }
}

export function spiral(k, { x, y, r, angle=0 }) {
  const s = k.at(x,y,0,angle);
  const count = r<44 ? 15 : 19, rise = 19/count;
  const outer = r-10, inner = r*.11;
  // Leave a clear landing in front of the door even in the smallest drums.
  const gap = Math.max(Math.PI/3,2*Math.asin(16/(outer-2)));
  const point = (i,d,z) => {
    const a = gap/2+(2*Math.PI-gap)*i/count;
    return [-d*Math.sin(a),d*Math.cos(a),z];
  };
  for (let i=0; i<count; i++) {
    const j = i+1, z = j*rise;
    const a = point(i,inner,z), b = point(i,outer,z);
    const c = point(j,outer,z), d = point(j,inner,z);
    step(s,'marble','slate',a,b,c,d);
    s.face('slate',[a,b,point(i,outer,z-rise),point(i,inner,z-rise)]);
    s.face('stone',[b,c,point(j,outer,0),point(i,outer,0)]);
    if (j===count) s.face('stone',[c,d,point(j,inner,0),point(j,outer,0)]);
    s.rod('bronze',point(i,outer-2,z+5-rise/2),point(j,outer-2,z+5+rise/2),.95,5);
    if (i%2===0) {
      const [u,v] = point(i+.5,outer-2,z);
      s.disc('iron',u,v,z,.86,5,5);
    }
  }
  const post = inner+.6;
  s.lathe('stone',0,0,[[post+1,0],[post,3],[post,20],[post+1,21]],8);
  s.lathe('brass',0,0,[[post+1,21],[post+1,22],[post*.6,23],[0,26]],8);
}
