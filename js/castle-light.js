// Static amber light falling on the stone around a lantern or a window.
// Bake the falloff once in plan coordinates, instead of looping through
// the lanterns for every pixel on every pan. One byte per sample.
export const fieldSize=[148,120,84];
const origin=[-392,-392,-322], spacing=14;
export function lightField(sources) {
  const [w,h,d]=fieldSize, grid=new Uint8Array(w*h*d);
  for (const [x,y,z,r,power] of sources) {
    const [u,v,t]=[x,y,z].map((a,i)=>(a-origin[i])/spacing-.5);
    const reach=r/spacing;
    for (let k=Math.max(0,Math.ceil(t-reach));k<=Math.min(t+reach,d-1);k++)
      for (let j=Math.max(0,Math.ceil(v-reach));j<=Math.min(v+reach,h-1);j++)
        for (let i=Math.max(0,Math.ceil(u-reach));i<=Math.min(u+reach,w-1);i++) {
          const distance=((u-i)**2+(v-j)**2+(t-k)**2)/(reach*reach);
          if (distance>=1) continue;
          const a=(k*h+j)*w+i;
          grid[a]=Math.min(255,grid[a]+255*power*(1-distance)**3);
        }
  }
  return grid;
}

// Materials in the castle and its film counterpart use the same sun,
// storey height, stone and slate. Window coordinates are in the surface,
// so changing the light never changes the openings or the picking mask.
export const stonework=`
  if (m < 1.5 || m > 5.5) {
    float style=floor(fract(stuff.x)*25.+.5);
    vec3 ashlar=faced(ASHLAR,vec2(91,82));
    float age=fbm(q/128.);
    float vein=noise(vec2(u/6.,v/170.));
    c=ashlar*vec3(.98,.949,.895)*mix(.75,1.14,age)*(.91+.13*vein);
    if (!level) {
      // Rain streaks, cool damp stone near the ground and warm dressings.
      float damp=(1.-smoothstep(0.,134.,height))*smoothstep(.24,.75,fbm(q/53.+9.))*(1.-indoors);
      c=mix(c,c*vec3(.48,.61,.52),damp*.77);
      c=mix(c,vec3(.9,.86,.76),.55*indoors);
      occlusion=mix(.43,1.,smoothstep(0.,mix(87.,30.,indoors),height));
    }
    if (m < .5) {
      float course=floor(at.z/STOREY);
      float y=mod(at.z,STOREY)-.5*STOREY;
      // Rare horizontal ledges on the wings. On the drums the bands and
      // projecting corbels are geometry, leaving unbroken vertical runs.
      float line=abs(mod(at.z+STOREY*1.5,3.*STOREY)-1.5*STOREY);
      if (style!=1. && style!=2.) {
        c*=.76+.24*smoothstep(1.,7.,line);
        c=mix(c,vec3(.69,.64,.55),.72*(1.-smoothstep(.7,2.+grain,line)));
      }
      c*=.77+.23*smoothstep(7.,16.,height);
      if (stuff.z>0.) {
        float x=(fract(stuff.y)-.5)*stuff.z;
        // Stair slits, twin lights, tall clerestories and mullioned
        // classroom casements. The two halves share a lintel and a sill.
        bool pair=style==4. || (style==1. && mod(course,4.)==3.);
        float halfWidth=style==2.?3.55:style==3.?8.:style==1.?5.35:6.8;
        float foot=style==2.?-7.:style==3.?-16.:-11.;
        float shoulder=style==3.?7.:style==2.?5.:3.;
        float rise=style==2.?3.:style==3.?10.:8.;
        float dx=pair ? abs(x)-7.5 : x;
        float a=clamp((y-shoulder)/rise,0.,1.);
        float arch=halfWidth*(1.-a*a);
        float dist=max(max(abs(dx)-arch,y-shoulder-rise),foot-y);
        float pane=1.-smoothstep(-soft,soft,dist);
        float jamb=1.-smoothstep(1.85-soft,1.85+soft,dist);
        float sillX=abs(x)-halfWidth-(pair?10.:3.);
        float sill=1.-smoothstep(-soft,soft,max(sillX,abs(y-foot+1.7)-1.3));
        vec3 lime=vec3(.74,.69,.59)*(.88+.18*noise(q*.44));
        c*=1.-.31*(1.-smoothstep(2.,7.,dist));
        c*=1.-.33*(1.-smoothstep(-soft,soft,sillX))*(1.-smoothstep(2.,6.,foot-y))*step(y,foot);
        c=mix(c,lime,max(jamb,sill));
        float lip=arch-sign(dot(SUN.xy,along.xy))*dx;
        float recess=smoothstep(.1,3.1,lip)*smoothstep(0.,2.4,shoulder+rise-y);
        float lead=step(.38,max(abs(fract((dx+y)/4.1)-.5),abs(fract((dx-y)/4.1)-.5)));
        lead*=1.-smoothstep(.41,1.4,grain);
        float bar=(1.-smoothstep(.4,.9+soft,abs(dx)))*(1.-smoothstep(1.,2.,grain))*step(5.,halfWidth);
        float seed=hash(floor(vec2(stuff.y,course)));
        float lamp=step(.95-.4*night-.21*snow,seed);
        vec3 glass=mix(vec3(.065,.086,.102),vec3(.4,.523,.6),.1+.46*pow(1.-max(dot(face,eye),0.),2.));
        glass*=.37+.63*recess;
        c=mix(c,mix(glass*(1.-.45*lead),lime*.72,bar),pane);
        vec3 candle=mix(vec3(1.,.39,.085),vec3(1.,.78,.39),fract(seed*21.8));
        float shine=lamp*(.63+.43*recess)*(.94-.5*lead-.41*bar)*(.48+.55*fract(seed*11.));
        glow=candle*shine*(pane*(.61+.79*night)+night*.103*exp(-.16*max(0.,dist)));
        gloss=pane*.35;
        occlusion=mix(occlusion,1.,pane);
      }
    }
    if (m>5.5 && m<6.5) {
      float x=stuff.y*stuff.z, y=at.z;
      float arch=28.*(1.-pow(clamp((y-46.)/34.,0.,1.),2.)), jamb=33.*(1.-pow(clamp((y-46.)/39.,0.,1.),2.));
      float leaf=1.-smoothstep(-soft,soft,abs(x)-arch), frame=1.-smoothstep(-soft,soft,abs(x)-jamb);
      vec3 oak=skinned(PLANKS,vec2(x/26.,y/60.),vec2(sx.x*stuff.z/26.,ax.z/60.),vec2(sy.x*stuff.z/26.,ay.z/60.))*vec3(1.21,.87,.62);
      oak=mix(oak,vec3(.07,.07,.08),step(abs(fract(y/26.-.2)-.5),.045));
      oak*=(1.-.7*step(abs(x),.5))*(.45+.55*smoothstep(0.,6.,arch-abs(x)+max(0.,46.-y)*9.));
      c=mix(c,vec3(.86,.81,.7)*(.94+.12*noise(q)),frame);
      c=mix(c,oak,leaf);
      glow=vec3(1.,.47,.13)*night*leaf*(.012+.54*exp(-.21*y)+.06*exp(-abs(x)));
    }
  } else {
    // Blue slate, copper on the lanterns, faded green on the older roofs.
    float kind=floor(fract(stuff.x)*25.+.5);
    vec3 tint=kind==1. ? vec3(.56,.96,.97) : kind==2. ? vec3(.67,.86,.8) : vec3(.77,.88,.97);
    c=(stuff.z>.5 ? skinned(SLATE,stuff.yz/vec2(70,73),sx/vec2(70,73),sy/vec2(70,73))
      : faced(SLATE,vec2(70,73)))*tint;
    c*=mix(.61,1.05,fbm(at.xy/91.+v*.008));
    c=mix(c,vec3(.44,.47,.36),.17*smoothstep(.53,.76,fbm(q/46.)));
    gloss=.13;
  }`;

// A rose with two rings of stained glass, a tracery window or a clock.
// d is in [-1,1] for the roundels, y in [0,1] for the long windows.
export const glazing=`
    vec2 d=stuff.yz;
    float r=length(d), angle=atan(d.y,d.x);
    if (r>1.) discard;
    if (index<.5) {
      float tick=abs(fract(angle*1.90986+.5)-.5);
      float minute=abs(fract(angle*9.5493+.5)-.5);
      float hands=min(length(d-vec2(.56,.4)*clamp(dot(d,vec2(.56,.4))/.4736,0.,1.)),
                      length(d-vec2(-.31,.32)*clamp(dot(d,vec2(-.31,.32))/.1985,0.,1.)));
      float brass=max(step(.92,r),max(step(hands,.033),step(.62,r)*step(tick,.055)));
      brass=max(brass,max(step(.785,r)*step(minute,.065),step(abs(r-.57),.016)));
      brass=max(brass,max(step(r,.102),step(abs(r-.874),.018)));
      c=mix(vec3(.107,.135,.132)*(.62+.4*noise(q/16.)),vec3(.91,.68,.27),brass);
      glow=vec3(.68,.37,.09)*(brass+.014*night);
    } else {
      vec2 petal=vec2(r-.436,sin(angle*5.)*r*.34);
      float inner=1.-smoothstep(.105,.123,length(petal*vec2(.49,1.)));
      float outer=step(.33,abs(sin(10.*angle)))*step(.71,r)*step(r,.86);
      float pane=max(max(inner,outer),step(r,.155));
      vec3 ruby=vec3(.84,.136,.076), gold=vec3(.95,.558,.124), blue=vec3(.076,.271,.422);
      vec3 glass=mix(blue,mix(ruby,gold,step(.0,cos(5.*angle))),inner);
      glass=mix(glass,gold,step(r,.16)+.37*outer*step(.04,cos(angle*10.)));
      c=mix(vec3(.37,.32,.271)+.21*step(.88,r),glass*.53,pane);
      glow=glass*pane*(.53+night*.76)*(.65+.35*noise(q*1.6));
    }
  } else if (m>26.5) {
    float x=stuff.y, y=stuff.z;
    float w=1.-pow(max(0.,(y-.7)/.3),1.75);
    if (abs(x)>w) discard;
    float inner=w-.12-abs(x);
    float vertical=abs(fract((x+.84)/.56)-.5)*.56;
    float tip=.718+.071*(1.-pow(clamp(vertical/.28,0.,1.),2.));
    float pane=step(.031,y)*step(y,tip)*step(vertical,.233)*step(.011,abs(y-.42));
    vec2 rose=vec2(x,(y-.853)*4.8);
    float rosette=length(rose);
    pane=max(pane,step(rosette,.246)*step(.16,abs(sin(atan(rose.x,rose.y)*3.))));
    pane*=smoothstep(0.,.035,inner);
    float lead=max(step(.436,abs(fract((x+y*3.)*4.)-.5)),step(.436,abs(fract((x-y*3.)*4.)-.5)));
    lead*=1.-smoothstep(.35,1.89,grain);
    float fleck=hash(floor(vec2(5.*x,17.*y)));
    vec3 amber=mix(vec3(1.,.298,.045),vec3(1.,.714,.287),.54*fleck+.39*y);
    vec3 blue=mix(vec3(.087,.23,.29),vec3(.32,.66,.85),.69*y+.31*fleck);
    float warm=index==1. ? 1. : index==2. ? .14 : .55;
    if (y>.79 || (abs(x)<.23 && y<.72)) warm=index==2. ? .91 : .18;
    vec3 glass=mix(blue,amber,warm)*(.92-.49*lead);
    c=mix(vec3(.63,.58,.48)*(.77+.28*noise(q))*(.66+.34*smoothstep(-.04,.083,inner)),glass*.46,pane);
    glow=glass*pane*(mix(.135,.39,warm)+night*.72)*(.56+.44*fleck);
    gloss=pane*.24;`;

// Directional light and skylight are evaluated in linear space. Fog is
// mixed afterwards so distant windows fade along with the walls.
export const exposure=`
  float sunny=max(dot(n,SUN),0.)*sunlight(at,face);
  float distanceW=1.+(1./gl_FragCoord.w-1.)*airScale;
  if (snow>.5 && (m<5.5 || m==8. || m==14. || m==16. || m==17. || m==19. || (m>=20. && m<=23.) || m==26.)) {
    // Snow catches on horizontal dressings, slates and boughs. Bare
    // strips survive on steep faces, paths and active water.
    float flakes=cloud(at/18.)-.5;
    float drift=cloud(at/97.+.38*flakes)-.5;
    float upward=abs(face.z);
    float crust=smoothstep(.43,.82,upward+.45*drift+.26*flakes);
    if (m==2. || m==14. || m==19.) {
      float lee=dot(face.xy,vec2(.068,.052));
      float settled=upward+.12*flakes+.15*drift+lee;
      crust=.08+.86*smoothstep(.27,.55,settled);
      crust*=.73+.27*smoothstep(.09,.39,c.g);
    } else if (m==20. || m==23. && stuff.y>6.5) {
      crust=.2+.57*smoothstep(.18,.84,abs(stuff.z)+drift+flakes*.69);
    } else if (m==22.) {
      crust=.31*smoothstep(.46,1.,abs(stuff.z)+drift*.47);
      c*=vec3(.61,.78,.91);
    } else if (m==16.) {
      crust=smoothstep(.35,.88,c.g*1.21+.46*upward+.41*flakes)*.88;
    }
    vec3 frost=vec3(.802,.859,.91)*(.98+.08*flakes+.12*drift);
    if (m==21.) crust*=.91+.08*drift;
    c=mix(c,frost,crust);
  }
  vec3 sky=mix(vec3(.23,.192,.16),vec3(.56,.71,.84),n.z*.5+.5)*occlusion;
  vec3 direct=mix(vec3(1.88,1.44,1.01),vec3(.079,.162,.31),night);
  vec3 ambient=mix(vec3(.73,.81,.87),vec3(.045,.098,.18),night);
  direct=mix(direct,vec3(.976,.886,.875),snow);
  ambient=mix(ambient,vec3(.642,.79,.94),snow);
  if (night+snow>0.) {
    vec3 uvw=(at-vec3(${origin}))/vec3(${fieldSize.map(n=>n*spacing)});
    if (within(uvw)) {
      float pool=textureLod(hearths,uvw,0.).r;
      ambient+=vec3(4.1,1.89,.553)*pool*(night+.29*snow);
      glow+=vec3(.092,.033,.006)*pool*night;
    }
  }
  vec3 lit=pow(max(c,vec3(0)),vec3(2.2))*(direct*sunny+sky*ambient);
  float specular=pow(max(dot(n,normalize(SUN+eye)),0.),42.);
  lit+=gloss*sunny*specular*mix(vec3(1.,.86,.7),vec3(.28,.51,.81),night);
  vec3 ink=pow(max(lit+glow,vec3(0)),vec3(.4545));
  // Cast the far hills into cool air. At grazing angles sightlines run
  // through a longer column of valley mist than on a plan view.
  float low=1.-smoothstep(.28,.82,eye.z);
  float air=smoothstep(.93,1.7,distanceW);
  float veil=air*(.39+.43*low);
  if (m>=15.5 && m<26.5) {
    float hills=smoothstep(90.,430.,at.z);
    veil+=low*(.12+.36*hills)*smoothstep(.87,1.42,distanceW);
  }
  vec3 mist=mix(vec3(.761,.794,.801),vec3(.212,.346,.455),night);
  mist=mix(mist,vec3(.792,.841,.891),snow);
  ink=mix(ink,mist,clamp(veil+snow*smoothstep(.81,1.6,distanceW)*.29,0.,.81));
  // Wisps beside the water, densest just above the surface.
  if (at.z<WATERLINE+117. && low>.03) {
    float fog=fbm(at.xy*vec2(.003,.009)+at.z*vec2(.003,.023));
    fog=smoothstep(.28,.84,fog)*(1.-smoothstep(10.,117.,abs(at.z-WATERLINE-23.)));
    ink=mix(ink,mix(vec3(.79,.86,.87),vec3(.39,.6,.696),night),fog*low*(.13+.24*night));
  }
  // The alpha byte doubles as the picking mask. Terrain must never
  // become a solid roof, including beside a halo or on a faded edge.
  float solid=((m>19.5 && m<23.5) || m>28.5 ? .98 : m>8.5 && m<26.5 || m==4. ? .992 : 1.)*edge;
  colour=vec4(ink*solid,solid);`;

// The sky and clouds are functions of the view ray. A turn moves the
// cloud bank and moon past the towers. Zooming in never enlarges stars.
export const skyLight=`
uniform float night, snow;
uniform vec3 eye;
uniform vec2 field;
vec3 skyAt(vec2 p) {
  vec3 right=normalize(vec3(eye.y,-eye.x+.000001,0.));
  vec3 up=cross(right,eye);
  vec2 slope=(p-.5)*field;
  vec3 ray=normalize(-eye+slope.x*right+slope.y*up);
  float az=atan(ray.y,ray.x);
  float h=clamp((ray.z+.29)*3.15,0.,1.);
  vec2 wind=ray.xy*4.8/max(.24,ray.z+.59);
  float banks=fbm(wind+2.7*fbm(wind*.76));
  float detail=fbm(4.1*wind+4.);
  float cloudCover=smoothstep(.29,.81,banks*.79+detail*.39);
  vec3 clear=mix(vec3(1.,.858,.657),vec3(.363,.574,.736),h);
  vec3 overcast=mix(vec3(.84,.87,.85),vec3(.61,.678,.721),h)+(.37-detail)*.26;
  vec3 day=mix(clear,overcast,cloudCover);
  day+=vec3(.98,.75,.49)*.29*smoothstep(.12,.66,banks)*(1.-smoothstep(.41,.85,banks));
  day=mix(day,vec3(.791,.843,.881)+(.58-detail)*.16-.09*h,snow);
  vec3 dusk=mix(vec3(.354,.513,.612),vec3(.018,.046,.111),h);
  dusk=mix(dusk,vec3(.113,.193,.299)+(.45-detail)*.23,cloudCover*.83);
  vec3 moon=normalize(vec3(-.588,.846,-.082));
  float d=length(ray-moon);
  float halo=exp(-d*14.)*.33+exp(-d*45.)*.35;
  float disc=1.-smoothstep(.012,.01265,d);
  float mares=fbm(ray.xy*260.+ray.z*115.);
  dusk+=vec3(.877,.908,1.)*(halo+disc*(.5+.49*mares))*(1.-cloudCover*.54);
  vec2 star=vec2(az,ray.z)*135.;
  float pin=hash(floor(star));
  dusk+=smoothstep(.978,1.,pin)*(1.-smoothstep(.01,.091,length(fract(star)-.5)))*(.84-.76*cloudCover)*h;
  // The finite terrain also fades at the near edge of the survey. Below
  // the horizon let it recede into a shaded hillside instead of cloud.
  vec3 ground=mix(vec3(.316,.391,.316),vec3(.77,.819,.873),snow);
  ground=mix(ground,vec3(.049,.091,.119),night);
  return mix(ground,mix(day,dusk,night),smoothstep(-.39,-.225,ray.z));
}`;

// Contact shade in the recesses of buttresses, arches and dormers. Pairs
// of opposite depth samples cancel on a flat sloping surface. Ignore large
// jumps in depth to keep an outline from darkening the hills behind it.
export const contactShade=`
uniform highp sampler2D depths;
uniform float focal, scale;
float horizon(vec2 where,float z,float pixels) {
  float neighbour=textureLod(depths,where,0.).r;
  float slope=(z-neighbour)*focal/(max(.0001,1.-neighbour)*pixels);
  return slope*inversesqrt(slope*slope+1.)*(1.-smoothstep(3.,8.,abs(slope)));
}
float contact(vec2 p,vec2 texel) {
  float z=textureLod(depths,p,0.).r;
  float radius=clamp(scale*14.*(1.-z)/.16,2.,19.);
  float shadow=0.;
  vec2 axis=vec2(1.,0.);
  for (int i=0;i<6;i++) {
    vec2 pixels=round(axis*(i<3 ? radius : max(1.,radius*.32)));
    vec2 offset=pixels*texel;
    float distance=length(pixels);
    shadow+=max(0.,horizon(p+offset,z,distance)+horizon(p-offset,z,distance)-.08);
    axis=mat2(.6428,.766,-.766,.6428)*axis;
  }
  return 1.-min(.39,shadow*.082);
}`;
