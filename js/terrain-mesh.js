// A road, cultivated bed or verge is only a fraction above the soil.
// Split its footprint on the very same diagonals as the ground so a ridge
// cannot poke through it. The third coordinate carries distance across
// the road, including across vertices added here.
import { campus } from './survey.js';
import { columns, rows, interval, reliefGrid } from './relief.js';

const xs=columns.map(x=>(x-campus.x)/campus.scale);
const ys=rows.map(y=>(y-campus.y)/campus.scale);

function bisect(loop,dx,dy,k) {
  const lo=[],hi=[];
  let a=loop.at(-1), u=dx*a[0]+dy*a[1]-k;
  for (const b of loop) {
    const v=dx*b[0]+dy*b[1]-k;
    if (u*v<0) {
      const t=u/(u-v);
      const cut=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
      lo.push(cut); hi.push(cut);
    }
    if (v<=0) lo.push(b);
    if (v>=0) hi.push(b);
    a=b; u=v;
  }
  return [lo,hi];
}

export function drape(loop,draw) {
  const grid=reliefGrid();
  const xx=loop.map(v=>v[0]), yy=loop.map(v=>v[1]);
  const left=interval(xs,Math.min(...xx)),right=interval(xs,Math.max(...xx));
  const top=interval(ys,Math.min(...yy)),bottom=interval(ys,Math.max(...yy));
  const z=grid[top][left];
  let flat=true;
  for (let j=top;j<=bottom+1&&flat;j++) for (let i=left;i<=right+1;i++) {
    if (grid[j][i]!==z) { flat=false; break; }
  }
  if (flat) return draw(loop,[0,0,1]);
  for (let j=top;j<=bottom && loop.length>=3;j++) {
    let strip;
    [strip,loop]=j===bottom?[loop,[]]:bisect(loop,0,1,ys[j+1]);
    for (let i=left;i<=right && strip.length>=3;i++) {
      let tile;
      [tile,strip]=i===right?[strip,[]]:bisect(strip,1,0,xs[i+1]);
      if (tile.length<3) continue;
      const w=xs[i+1]-xs[i],h=ys[j+1]-ys[j];
      const [upper,lower]=bisect(tile,-h,w,w*ys[j]-h*xs[i]);
      const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i+1],d=grid[j+1][i];
      if (upper.length>=3) draw(upper,[(a-b)/w,(b-c)/h,campus.scale]);
      if (lower.length>=3) draw(lower,[(d-c)/w,(a-d)/h,campus.scale]);
    }
  }
}

// A small occupancy raster keeps loose stones and low vegetation off paths,
// buildings and working plots. It is discarded once the scene is built.
export function plantingMask(survey,lines) {
  const step=5,width=Math.ceil(3200/step),height=Math.ceil(2000/step);
  const taken=new Uint8Array(width*height);
  function exclude(x,y,w,h) {
    const x0=Math.max(0,Math.floor((x-w)/step)),x1=Math.min(width,Math.ceil((x+w)/step));
    if (x1<=x0) return;
    const y0=Math.max(0,Math.floor((y-h)/step)),y1=Math.min(height,Math.ceil((y+h)/step));
    for (let i=y0;i<y1;i++) taken.fill(1,i*width+x0,i*width+x1);
  }
  exclude(1545,730,370,220);
  exclude(640,1560,58,58);
  for (const key of ['house','glass','paddock','patch','bridge','platform']) {
    for (const [x,y,turn,w,h] of survey[key]) {
      const c=Math.abs(Math.cos(turn*Math.PI/180)),s=Math.abs(Math.sin(turn*Math.PI/180));
      exclude(x,y,(w*c+h*s)/2+5,(h*c+w*s)/2+5);
    }
  }
  for (const [line,margin] of lines) {
    for (let i=1;i<line.length;i++) {
      const [x,y]=line[i-1],[u,v]=line[i], steps=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/6));
      for (let j=0;j<=steps;j++) exclude(x+(u-x)*j/steps,y+(v-y)*j/steps,margin,margin);
    }
  }
  return (x,y)=>{
    if (x<0 || x>=3200 || y<0 || y>=2000 || taken[Math.floor(y/step)*width+Math.floor(x/step)]) return false;
    const dx=x-1760,dy=y-1340;
    return ((dx*.966-dy*.259)/272)**2+((dx*.259+dy*.966)/164)**2>1;
  };
}
