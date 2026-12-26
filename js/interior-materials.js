import { finishes, lightHeight, lightWidth } from './interior-kit.js';

// sRGB under neutral light. Reuse the castle's timber, masonry, plaster and
// grass photographs at furniture scale. Woven borders and inlaid tiles have
// their own repeating patterns, softened at a distance.
const swatches = {
  oak:'a26438', walnut:'57301f', pine:'d3a16b', ebony:'302022',
  brass:'e2ad50', bronze:'a56232', iron:'454955', silver:'c5d0d7',
  stone:'9a9282', marble:'e7dfc7', slate:'3c4952', tile:'c9ad83', flag:'ae9b83', parquet:'9e6c49', mosaic:'387f82',
  red:'952036', blue:'294675', green:'1c5647', gold:'d29a31', purple:'663662', pink:'de759c',
  linen:'f1e8d9', leather:'a4552b', paper:'ffe7b6', ink:'282232', wax:'fff0c5', fire:'fff2ae', glow:'ffda7e',
  glass:'95d3da', water:'31999c', leaf:'619141', moss:'435e34', potion:'6be84e', ruby:'d51b38',
  sapphire:'2065be', emerald:'0b9675', black:'1c191c', binding:'b48232',
  lawn:'728943', window:'79a5bb', cut:'69503e', plaster:'d2bfa0',
};
const names=Object.keys(finishes);
const rgb=name=>'vec3('+swatches[name].match(/../g).map(hex=>(parseInt(hex,16)/255).toFixed(4)).join(',')+')';
const keys=names.map(name=>'const int I_'+name.toUpperCase()+' = '+finishes[name]+';').join('\n');

export const interiorMaterials = `
uniform highp sampler2D illumination;
${keys}
const vec3 paints[${names.length}]=vec3[](${names.map(rgb).join(',')});
vec3 stain(int material) {return paints[material-I_OAK];}

// Distance to a grout line on square tiles laid corner to corner.
vec3 paving(vec3 stone, int m, float size, float soft) {
  vec2 p=m==I_FLAG ? at.xy*vec2(.68,1.18) : mat2(.707,.707,.707,-.707)*at.xy;
  if (m==I_FLAG) p.x+=mod(floor(p.y/size),2.)*size*.5;
  vec2 cell=floor(p/size), d=abs(fract(p/size)-.5)*size;
  vec2 corner=size*.5-d;
  float r=hash(cell+33.);
  vec3 ground=stone*(.89+.2*r);
  if (m!=I_FLAG) {
    float check=mod(cell.x+cell.y,2.);
    ground=mix(ground,ground*(m==I_TILE?vec3(.71,.71,.73):vec3(.69,1.,1.08)),check);
    float inlay=1.-smoothstep(.14*size-soft,.16*size+soft,corner.x+corner.y);
    ground=mix(ground,m==I_TILE?vec3(.33,.235,.176):vec3(.93,.86,.62),inlay);
  }
  float line=1.-smoothstep(.12-soft,.43+soft,min(corner.x,corner.y));
  return ground*(1.-.37*line*clamp(.8/max(.3,soft),.16,1.));
}
vec3 woven(vec3 c, vec2 coords, float pixel) {
  vec2 uv=abs(coords);
  float r=max(uv.x,uv.y);
  float diamond=uv.x+uv.y;
  float ring=abs(diamond-.36);
  float z=uv.x>uv.y ? uv.y : uv.x;
  float motif=abs(fract(z*9.)-.5)+5.6*abs(r-.826);
  float edge=max(max(.012-abs(r-.93),.015-abs(r-.726)),.021-ring);
  edge=max(edge,.012-abs(diamond-.19));
  float detail=max(smoothstep(-pixel,pixel,edge),1.-smoothstep(.26-pixel,.31+pixel,motif));
  c*=1.-.43*step(.73,r)*step(r,.93);
  c=mix(c,stain(I_BRASS),detail*clamp(1.-pixel*5.,0.,1.));
  return c*(.9+.1*step(.1,diamond));
}

vec3 roomSurface(int m, int index, vec3 n, float grain, float footprint) {
  bool dungeon=base<0.;
  float h=at.z-base-1.8, feather=grain*.38+.01;
  vec3 c=stain(m);
  float gloss=.035, emit=0.;
  bool deep=base < -60.;
  if (m<=I_EBONY || m==I_PARQUET) {
    vec2 size=m==I_PARQUET ? vec2(68.,66.) : vec2(28.,37.);
    vec3 timber=faced(PLANKS,size);
    c*=clamp(.5+timber*vec3(1.03,1.25,1.5),.65,1.34);
    float curl=noise(q*vec2(.09,.47));
    c*=1.+.067*cos(q.y*4.8+7.*curl)*clamp(1.-grain*1.6,0.,1.);
    gloss=.12;
  } else if (m<=I_SILVER) {
    c*=.9+.16*noise(q*.61);
    gloss=m==I_IRON?.29:.7;
  } else if (m==I_STONE || m==I_PLASTER || m==I_CUT) {
    c*=.52+.76*faced(ASHLAR,vec2(50.,42.));
    if (m==I_PLASTER) {
      float line=abs(h-5.);
      c=mix(c,stain(I_WALNUT),.78*(1.-smoothstep(4.6,5.25,h)));
      c=mix(c,stain(I_BRONZE),1.-smoothstep(.23,.6+feather,line));
    } else if (m==I_CUT) c*=.93+.11*noise(at.xy*.45);
  } else if (m==I_FLAG || m==I_TILE || m==I_MOSAIC) {
    c*=.62+.64*laid(PLASTER,76.);
    c=paving(c,m,m==I_FLAG ? 18. : m==I_MOSAIC ? 7. : 17.,feather);
    if(m!=I_FLAG) gloss=.24;
  } else if (m==I_MARBLE || m==I_SLATE) {
    float vein=abs(sin(dot(q,vec2(.21,.12))+5.*noise(q*.13)));
    c*=(.88+.21*noise(q*.33))*(1.-.13*(1.-smoothstep(.0,.13,vein)));
    gloss=.32;
  } else if (m==I_BINDING || (m>=I_RED && m<=I_LINEN)) {
    if(m==I_BINDING) c=woven(stain(I_RED+index),stuff.yz,footprint);
    float fibre=.5+.5*sin(3.5*q.x)*sin(4.1*q.y);
    c*=.86+.21*noise(q*.53)+.083*fibre*clamp(1.-grain,0.,1.);
    gloss=.03;
  } else if (m==I_FIRE || m==I_GLOW || m==I_WAX) {
    emit=m==I_FIRE ? 1.65 : m==I_GLOW ? 1.08 : .09;
    if (m==I_FIRE) c=vec3(1.,.47,.065);
    if (m==I_GLOW) c=vec3(1.,.69,.27);
  } else if (m==I_WATER) {
    vec2 p=at.xy;
    float undulation=noise(p*vec2(.085,.39));
    if(deep) c=vec3(.048,.255,.226);
    c=mix(c*.73,c*1.12,undulation);
    float curl=sin(p.y*1.4+3.*undulation+.28*p.x);
    c+=vec3(.16,.22,.18)*smoothstep(.79,1.,curl)*smoothstep(.37,.83,undulation)*(deep?.38:1.);
    n=normalize(n+vec3(.08*curl,.17*undulation,0.));
    gloss=deep?.21:.42;
  } else if (m==I_GLASS || (m>=I_POTION && m<=I_EMERALD)) {
    float edge=1.-max(dot(eye,n),0.);
    c=mix(c,vec3(.9,.98,.96),.65*edge*edge);
    gloss=.9;
    emit=m==I_POTION ? .43 : m==I_GLASS ? .08 : .15;
  } else if (m==I_LAWN) {
    c=laid(LAWN,55.)*vec3(.98,1.14,.93);
  } else if (m==I_WINDOW) {
    vec2 p=q*vec2(.25,.15);
    float lead=max(abs(fract(p.x+p.y)-.5),abs(fract(p.x-p.y)-.5));
    c=mix(vec3(.29,.51,.65),vec3(.93,.68,.32),step(.58,hash(floor(vec2(p.x+p.y,p.x-p.y)))));
    c*=1.-.62*smoothstep(.4,.49,lead)*clamp(1.-grain*.6,0.,1.);
    emit=.39;
    gloss=.46;
  } else c*=.93+.12*noise(q*.5);

  // Broad cool skylight, warm sunlight, contact at the feet of furniture
  // and a pool of candlelight. Deep rooms stay cooler and less sunlit.
  vec2 local=textureLod(illumination,at.xy/vec2(${lightWidth*2}.,${lightHeight*2}.),0.).rg;
  float occlusion=1.-.71*local.r*(1.-smoothstep(.2,13.,h));
  float sunlit=sunlight(at,n);
  float diffuse=max(0.,dot(n,SUN))*sunlit;
  vec3 ambient=mix(vec3(.20,.173,.135),vec3(.46,.51,.61),.5+.5*n.z);
  if (dungeon) ambient*=vec3(.56,.72,.86);
  float lamp=local.g*(1.-.37*smoothstep(15.,39.,h));
  vec3 warmth=vec3(1.66,.98,.39)*lamp;
  vec3 lit=ambient+diffuse*(dungeon?vec3(.5,.51,.57):vec3(1.14,.948,.746))+warmth;
  vec3 col=pow(c,vec3(2.2))*(lit*occlusion+emit);
  vec3 H=normalize(SUN+eye);
  float shine=.76*pow(max(0.,dot(n,H)),36.)+.17*pow(1.-clamp(dot(eye,n),0.,1.),3.);
  col+=gloss*(.29+.71*sunlit)*shine*vec3(1.,.89,.73);
  col+=vec3(.081,.033,.008)*lamp*occlusion+emit*vec3(.25,.056,.007);
  // Roll bright metals and ivory off towards white without clipping their colour.
  vec3 result=pow(max(col,vec3(0.)),vec3(.45455));
  return min(result,.72)+.28*(1.-exp(-max(result-.72,0.)/.28));
}`;
