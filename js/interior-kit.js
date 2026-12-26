// Interior materials have their own numbers, beyond the outdoor palette (0–29).
// Keep a single dictionary for the geometry and the shader.
export const finishes = Object.fromEntries([
  'oak','walnut','pine','ebony', 'brass','bronze','iron','silver',
  'stone','marble','slate','tile','flag','parquet','mosaic',
  'red','blue','green','gold','purple','pink','linen','leather','paper','ink',
  'wax','fire','glow','glass','water','leaf','moss','potion','ruby','sapphire','emerald','black',
  'binding','lawn','window','cut','plaster',
].map((name,i)=>[name,i+30]));

// One texel covers two plan units. Red records contact shade, green the
// falloff of warm lights. Neither needs to be recomputed during an orbit.
export const lightWidth=768, lightHeight=512;
export function lightField() {
  const data=new Uint8Array(lightWidth*lightHeight*2);
  const flames=[];
  function stamp(x,y,halfW,halfD,c,s,reach,power,channel) {
    const extentX=Math.abs(c)*halfW+Math.abs(s)*halfD+reach;
    const extentY=Math.abs(s)*halfW+Math.abs(c)*halfD+reach;
    const x0=Math.max(0,Math.floor((x-extentX)/2)), x1=Math.min(lightWidth,Math.ceil((x+extentX)/2));
    const y0=Math.max(0,Math.floor((y-extentY)/2)), y1=Math.min(lightHeight,Math.ceil((y+extentY)/2));
    for (let v=y0;v<y1;v++) for (let u=x0;u<x1;u++) {
      const dx=2*u+1-x, dy=2*v+1-y;
      const a=Math.max(0,Math.abs(dx*c+dy*s)-halfW), b=Math.max(0,Math.abs(dy*c-dx*s)-halfD);
      const t=1-Math.sqrt(a*a+b*b)/reach;
      if (t<=0) continue;
      const i=2*(v*lightWidth+u)+channel;
      const value=255*power*t*t;
      data[i]=channel ? Math.min(255,data[i]+value) : Math.max(data[i],value);
    }
  }
  return {
    data, flames,
    // The pool on the floor and the halo seen in the air are distinct.
    // A lower gallery contributes only inside its actual opening.
    borrow(lower,[x,y,w,h]) {
      for (let v=Math.ceil(y/2);v<(y+h)/2;v++) {
        const from=2*(v*lightWidth+Math.ceil(x/2)), end=from+2*Math.floor(w/2);
        data.set(lower.data.subarray(from,end),from);
      }
      for (let i=0;i<lower.flames.length;i+=9) {
        const [u,v]=lower.flames.slice(i,i+2);
        if (u>=x && u<x+w && v>=y && v<y+h) flames.push(...lower.flames.slice(i,i+9));
      }
    },
    shadow(x,y,w,d,c,s,h,z) {
      if (z < -.5 || z>13 || h<1 || w+d<2) return;
      stamp(x,y,w*.5,d*.5,c,s,Math.min(11,4+.45*h),Math.min(.95,.35+h*.04)/(1+.095*z),0);
    },
    light(x,y,z,r,strength=1) {
      stamp(x,y,0,0,1,0,r,Math.min(1.4,strength/(1+.24*z/r)),1);
    },
  };
}

// Local coordinates share the paper plan's clockwise turns. The base is the
// upper surface of the finished floor, so every furnishing can start at z=0.
export function interiorKit(mesh,base,field) {
  function finish(m) {
    const id=finishes[m];
    if (id===undefined) throw Error('Unknown interior material '+m);
    return id;
  }
  function local(x0,y0,z0,c,s) {
    const xy=(x,y)=>[x0+c*x-s*y, y0+s*x+c*y];
    const point=([x,y,z])=>[x0+c*x-s*y, y0+s*x+c*y, z0+z];
    const at=(x,y,z=0,turn=0)=>{
      const a=turn*Math.PI/180, u=Math.cos(a), v=Math.sin(a);
      return local(x0+x*c-y*s,y0+x*s+y*c,z0+z,c*u-s*v,s*u+c*v);
    };
    function face(m,points) {
      const world=points.map(point);
      mesh.face(finish(m),world,mesh.lean(world));
    }
    function box(m,x,y,z,w,d,h,turn=0) {
      const id=finish(m);
      const a=turn*Math.PI/180, ca=Math.cos(a), sa=Math.sin(a);
      const u=c*ca-s*sa, v=s*ca+c*sa;
      const [cx,cy]=xy(x,y), high=z0+z+h;
      const dx=u*w/2, dy=v*w/2, ex=-v*d/2, ey=u*d/2;
      const A=[cx-dx-ex,cy-dy-ey,high], B=[cx+dx-ex,cy+dy-ey,high];
      const C=[cx+dx+ex,cy+dy+ey,high], D=[cx-dx+ex,cy-dy+ey,high];
      mesh.face(id,[A,B,C,D],[0,0,1]);
      const down=([px,py])=>[px,py,z0+z];
      const E=down(A), F=down(B), G=down(C), H=down(D);
      mesh.face(id,[E,F,B,A],[v,-u,0]);
      mesh.face(id,[F,G,C,B],[u,v,0]);
      mesh.face(id,[G,H,D,C],[-v,u,0]);
      mesh.face(id,[H,E,A,D],[-u,-v,0]);
      if (z0+z>base+.2) mesh.face(id,[H,G,F,E],[0,0,-1]);
      field.shadow(cx,cy,w,d,u,v,h,z0+z-base);
    }
    function disc(m,x,y,z,r,h,n=12) {
      const [cx,cy]=xy(x,y), id=finish(m);
      const low=z0+z, high=low+h;
      const top=[], bottom=[], normal=[];
      for (let i=0;i<n;i++) {
        const a=2*Math.PI*i/n, u=Math.cos(a), v=Math.sin(a);
        top.push([cx+r*u,cy+r*v,high]);
        bottom.push([cx+r*u,cy+r*v,low]);
        normal.push([u,v,0]);
      }
      mesh.face(id,top,[0,0,1]);
      if (low>base+.2) mesh.face(id,bottom,[0,0,-1]);
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        mesh.face(id,[bottom[i],bottom[j],top[j],top[i]],[normal[i],normal[j],normal[j],normal[i]]);
      }
      field.shadow(cx,cy,1.6*r,1.6*r,1,0,h,low-base);
    }
    function lathe(m,x,y,profile,n=12) {
      const [cx,cy]=xy(x,y);
      mesh.lathe(cx,cy,profile.map(([r,z])=>[r,z0+z]),n,finish(m));
      if (m==='fire' || m==='glow') {
        const radius=Math.max(...profile.map(p=>p[0]));
        const z=(profile[0][1]+profile.at(-1)[1])/2;
        const taper=m==='fire' && radius<1.15;
        const size=Math.min(32,11+radius*4);
        const power=taper ? .85 : m==='fire' ? .46 : .38;
        field.flames.push(cx,cy,z0+z,size,power,0,1,.52,.14);
      }
      const [r,z]=profile[0];
      const rad=r || profile[1][0];
      field.shadow(cx,cy,rad*1.5,rad*1.5,1,0,profile.at(-1)[1]-z,z0+z-base);
    }
    function rod(m,p,q,r,n=6) {
      mesh.tube(point(p),point(q),r,finish(m),n);
    }
    function rug(m,x,y,z,w,d,turn=0) {
      // The coordinates on each corner run across the whole carpet, so
      // the woven border follows even a diagonally placed piece.
      const a=turn*Math.PI/180, dx=Math.cos(a)*w/2,dy=Math.sin(a)*w/2;
      const ex=-Math.sin(a)*d/2,ey=Math.cos(a)*d/2;
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>point([x+dx*i+ex*j,y+dy*i+ey*j,z+.16]));
      mesh.face(finishes.binding+(finish(m)-finishes.red)*.04,corners,[0,0,1],[-1,1,1,-1],[-1,-1,1,1]);
    }
    function candle(x,y,z,h=4) {
      const r=Math.min(1.1,h*.16);
      disc('wax',x,y,z,r,h*.72,6);
      lathe('fire',x,y,[[0,z+h*.71],[r*.98,z+h*.8],[0,z+h]],5);
    }
    const light=(x,y,z,r,strength)=>field.light(...xy(x,y),z+z0-base,r,strength);
    return {at,face,box,disc,lathe,rod,rug,candle,light};
  }
  return local(0,0,base,1,0);
}
