// The extra layers ride in the same WebGL texture array as the castle.
// The *_n layers are tangent-space normals for the matching photographs.
export const terrainSkins = [
  'moor','moor_n','heath','shore_moss','scree','scree_n','outcrop','outcrop_n','track','track_n',
];

// World-locked coordinates keep the soil still when the camera turns. ax
// and ay are the position derivatives taken before the material branches.
export const terrainMaterials = `
vec2 reliefNormal(vec3 sampleValue) {
  // Images are uploaded top row first. OpenGL normal maps point up in V.
  return (sampleValue.xy-.5)*vec2(2.,-2.);
}
void roughen(inout vec3 n, vec2 slope) {
  vec3 d=vec3(slope,0.);
  n=normalize(n+d-n*dot(d,n));
}

// A meadow has variation at three distances. The wider patches survive on
// the whole sheet, the individual blades only resolve at walking distance.
vec3 grassland(vec2 p, float shelter, float weather, inout vec3 n) {
  vec2 drift=p+vec2(53.,-29.)*(noise(p/185.)-.5);
  vec3 moss=skinned(MOOR,drift/490.,ax.xy/490.,ay.xy/490.);
  float clumps=noise(p/45.)-.5;
  float grain=noise(p/14.)-.5;
  float openMoor=smoothstep(.57,1.24,length((p-vec2(586.,1215.))/vec2(1710.,1370.)));
  float golden=smoothstep(.54,.92,weather+.18*clumps+.18*grain+.18*(moss.r-moss.b)+.124*openMoor);
  vec3 turf=laid(GRASS,119.)*vec3(.79,.95,.95);
  turf=mix(turf,laid(LAWN,68.)*vec3(.73,.83,.79),.27*smoothstep(.42,.73,noise(p/164.+27.)));
  vec3 dry=laid(HEATH,148.)*vec3(.98,.91,.7);
  vec3 g=mix(turf,dry,golden*(.42+.31*openMoor));
  // Windswept ochre turf and violet heath gather in broken, narrow drifts.
  float heather=smoothstep(.81,.97,noise(drift*vec2(.009,.024)+43.)+.35*clumps+.32*grain);
  g=mix(g,vec3(.48,.28,.425)*(.47+.99*dry.g),heather*.78*golden*openMoor);
  vec3 patches=laid(SHORE_MOSS,328.);
  float turfMoss=smoothstep(.13,.42,patches.g+.08*clumps);
  g*=clamp(.58+.78*moss.g+.19*turfMoss+.25*clumps+.13*grain,.62,1.23);
  g=mix(g,patches*vec3(1.08,1.46,1.22),openMoor*.27);
  if (shelter>.005) {
    float leaves=smoothstep(.09,.92,shelter+.42*clumps+.2*grain);
    vec3 litter=laid(LITTER,184.)*vec3(.77,.83,.66);
    g=mix(g,mix(litter,laid(SHORE_MOSS,139.)*vec3(.86,1.13,.83),smoothstep(.33,.68,weather+clumps*.36)),leaves*.91);
  }
  vec2 bump=reliefNormal(skinned(MOOR_N,drift/490.,ax.xy/490.,ay.xy/490.));
  roughen(n,bump*.61);
  return g;
}

// Blend three projections of the same fractured stratum, including its
// normal, in world space. A vertical face never stretches a top-down photo.
vec3 bedrock(inout vec3 n) {
  vec3 w=n*n; w*=w; w/=w.x+w.y+w.z;
  float height=at.z-WATERLINE;
  float seam=at.z+.105*at.x-.061*at.y;
  vec3 p=vec3(at.xy,seam+11.*noise(at.xy/106.))/vec3(295.,295.,176.);
  vec3 dx=ax/vec3(295.,295.,176.), dy=ay/vec3(295.,295.,176.);
  vec3 stone=vec3(0.), d=vec3(0.);
  if (w.x>.002) {
    stone+=skinned(OUTCROP,p.yz,dx.yz,dy.yz)*w.x;
    d.yz+=reliefNormal(skinned(OUTCROP_N,p.yz,dx.yz,dy.yz))*w.x;
  }
  if (w.y>.002) {
    stone+=skinned(OUTCROP,p.xz,dx.xz,dy.xz)*w.y;
    d.xz+=reliefNormal(skinned(OUTCROP_N,p.xz,dx.xz,dy.xz))*w.y;
  }
  if (w.z>.002) {
    stone+=skinned(OUTCROP,p.xy,dx.xy,dy.xy)*w.z;
    d.xy+=reliefNormal(skinned(OUTCROP_N,p.xy,dx.xy,dy.xy))*w.z;
  }
  n=normalize(n+1.33*(d-n*dot(n,d)));
  // Slate ledges, iron-stained seams and pale lichen break up the faces.
  float bedding=noise(vec2((at.x+.57*at.y)/175.,seam/20.));
  float tone=dot(stone,vec3(.45,.45,.1));
  vec3 slate=mix(vec3(.65,.73,.82),vec3(1.11,1.1,1.06),bedding)*tone*1.21;
  vec3 lichen=wrapped(ROCK,134.,n);
  vec3 c=mix(slate,lichen,smoothstep(.23,.81,cloud(at/84.))*.53);
  c*=mix(.54,1.07,smoothstep(1.,34.,height+9.*bedding));
  float moss=smoothstep(.54,.81,cloud(at/39.)+.12*n.z)*smoothstep(21.,66.,height)*(1.-smoothstep(247.,435.,height));
  return mix(c,vec3(.27,.35,.15)*(.49+1.55*lichen.g),.72*moss);
}

vec3 looseStone(inout vec3 n) {
  vec3 stones=laid(SCREE,98.)*vec3(.98,1.,1.06);
  roughen(n,reliefNormal(laid(SCREE_N,98.))*.77);
  return stones;
}

vec3 terrain(inout vec3 n,inout float occlusion,inout float gloss) {
  float h=at.z-WATERLINE, grade=1.-n.z;
  vec2 p=at.xy;
  float patchwork=.64*noise(p/356.)+.36*noise(p/115.+11.);
  float weather=patchwork+.11*n.y+.07*n.x;
  float grit=noise(p/31.)-.5;
  float edge=grade+.21*(patchwork-.5)+.09*grit;
  float upland=smoothstep(355.,570.,h+148.*(weather-.5)+66.*grit);
  float rock=max(smoothstep(.17,.49,edge),upland);
  float rubble=smoothstep(.096,.27,edge+.09*grit);
  vec3 g=vec3(0.);
  if (rock<.999) {
    vec3 fieldNormal=n;
    g=grassland(p,stuff.y,weather,fieldNormal);
    if (rubble>.012) {
      vec3 gravelNormal=n;
      vec3 gravel=looseStone(gravelNormal);
      float loose=rubble*(.51+.46*patchwork);
      g=mix(g,gravel,loose);
      fieldNormal=normalize(mix(fieldNormal,gravelNormal,loose));
    }
    if (h<37.) {
      float shore=1.-smoothstep(2.,30.,h+8.*grit);
      g=mix(g,laid(SHORE_MOSS,152.)*vec3(1.08,1.21,1.09),.91*shore);
      gloss=.16*shore;
    }
    n=normalize(mix(fieldNormal,n,rock));
  }
  if (rock>.002) {
    vec3 stoneNormal=n;
    vec3 stone=bedrock(stoneNormal);
    // Remnants of snow only in sheltered high hollows, not a white cap
    // on every ridge. The bare cliffs carry through the snow line.
    float snow=smoothstep(534.,714.,h+140.*grit+119.*(patchwork-.5))*smoothstep(.51,.88,n.z);
    g=mix(g,mix(stone,vec3(.87,.89,.86),snow*.88),rock);
    n=normalize(mix(n,stoneNormal,rock));
  }
  occlusion*=1.-.39*stuff.z;
  return g*(1.-.13*stuff.z);
}

// Open water is bluer in the deep channel and reflects the pale sky along
// long, sheltered banks. Small ripples drop out as a pixel grows wider.
vec3 water(inout vec3 n,inout float gloss) {
  float depth=1.-abs(stuff.z);
  vec2 p=at.xy;
  float width=max(length(ax.xy),length(ay.xy));
  vec2 swell=vec2(noise(p/125.),noise(p/96.+31.));
  vec2 wave=(p+27.*swell)*vec2(.069,.17);
  vec2 ripple=vec2(noise(wave)-noise(wave+.37),noise(wave+23.)-noise(wave+23.39));
  float glint=noise(p*vec2(.13,.59)+swell*6.);
  float calm=1.-smoothstep(.65,4.,width);
  n=normalize(vec3(ripple*(.17+.35*calm)+.08*(swell-.5),1.));
  float reflection=pow(1.-max(dot(n,eye),0.),2.);
  float currents=noise(p/415.+swell*.25);
  vec3 lake=mix(vec3(.045,.158,.205),vec3(.135,.343,.345),.19+.75*currents);
  lake=mix(lake,vec3(.22,.445,.42),.78*(1.-smoothstep(.03,.92,depth)));
  lake=mix(lake,vec3(.68,.756,.77),.087+.56*reflection+.09*swell.x);
  lake+=vec3(.19,.21,.21)*smoothstep(.75,.955,glint)*calm;
  vec3 shallows=laid(PEBBLE,65.)*vec3(.5,.67,.61);
  float line=depth+.14*(swell.x-.5)+.07*(glint-.5);
  gloss=.49;
  return mix(shallows,lake,smoothstep(-.05,.54,line))+.1*(1.-smoothstep(0.,.085,abs(line-.18)));
}

// Beds have worn, irregular furrows. Fade the ridges before a row becomes
// narrower than two pixels, so the rows do not shimmer when zooming out.
vec3 cultivated(vec2 p, float row, float pixel, bool planted, inout vec3 n) {
  float period=planted?14.:10.;
  float visible=1.-smoothstep(.2,.55,pixel/period);
  float phase=(row+2.5*noise(p/18.))*6.2831853/period;
  float ridge=cos(phase)*visible;
  roughen(n,vec2(.454,.891)*sin(phase)*visible*.34);
  vec3 soil=laid(SOIL,91.)*vec3(1.39,1.3,1.17)*(.94+.22*noise(p/68.)+.09*ridge);
  if (!planted) return soil;
  float leaves=smoothstep(.16,.84,.51+.35*ridge+.4*(noise(p/9.)-.5));
  return mix(soil,laid(GRASS,63.)*vec3(.94,.99,.75),leaves);
}

vec3 roadbed(inout vec3 n, float pixel) {
  vec2 p=at.xy;
  float across=abs(stuff.z), dirt=noise(p/37.);
  if (stuff.y>2.5) return laid(PEBBLE,60.)*vec3(.7,.66,.62);
  if (stuff.y>1.5) {
    vec3 cobbles=laid(COBBLE,44.)*vec3(1.02,.99,.95);
    return cobbles*(.85+.22*dirt-.13*smoothstep(.66,1.,across));
  }
  vec3 track=laid(TRACK,111.)*vec3(1.13,1.04,.93);
  roughen(n,.85*reliefNormal(laid(TRACK_N,111.)));
  if (stuff.y<.5) {
    float margin=smoothstep(.33,.99,across+.55*(noise(p/11.)-.5));
    return mix(track*.79,laid(GRASS,119.)*vec3(.77,.94,.83),margin);
  }
  if (stuff.y>1.15) {
    // Footpaths wear away in the middle, leaving soil along the edges.
    vec3 soil=laid(SOIL,84.)*vec3(1.3,1.25,1.09);
    return mix(track*1.09,soil,.69*smoothstep(.38,.96,across+.41*(dirt-.5)));
  }
  float rut=1.-smoothstep(.05,.18+min(pixel,.16),abs(across-.54+.08*(dirt-.5)));
  rut*=1.-smoothstep(.2,.7,pixel);
  vec3 gravel=laid(GRAVEL,67.)*vec3(1.05,1.,.92);
  return mix(track,gravel,.39+.29*dirt)*(.92+.19*dirt-.24*rut-.14*across*across);
}
`;
