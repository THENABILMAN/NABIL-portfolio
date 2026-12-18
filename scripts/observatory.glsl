#version 300 es
precision highp float;
uniform vec2 R,J,C,Star;uniform float U;uniform int Mode;out vec4 o;
// Offline only: scripts/render-observatory.mjs draws the hero's layers with this.
// Mode 0 is the sky, 1 the mountain and observatory without the telescope's tube, 2 the star,
// 3 the tube alone (with whatever stands in front of it cut out), so the page can tilt it.
// C: screen px of the base centre (y down), U: px per unit, Star: px of the star
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float rdg(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*(1.-abs(2.*ns(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+7.7;a*=.47;}return s;}
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float cyl(vec3 p,float r,float h){vec2 w=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(w.x,w.y),0.)+length(max(w,0.));}
bool Bulb=true,Tube=true;const float PI=3.14159265;
vec3 Dir;mat3 TF;vec2 az;const vec3 PIV=vec3(0,.98,0);const float WH=.56;
float ground(vec2 p){
  float r=length(p*vec2(.85,1.)),k=smoothstep(1.55,2.6,r);
  return -max(r-1.65,0.)*.5+k*(rdg(p*.62+4.)-.62)*1.15+(.02+.12*k)*(rdg(p*2.7)-.5)+.012*fbm(p*22.);
}
vec2 U2(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 scaffold(vec3 p){
  vec3 q=p-vec3(-1.38,0,-.1);float d=9.;
  if(box(q-vec3(0,.75,0),vec3(.28,.85,.8))>.25)return vec2(box(q-vec3(0,.75,0),vec3(.28,.85,.8)),1.);
  vec3 c=q;c.z-=clamp(floor(c.z/.36+.5),-2.,2.)*.36;c.x=abs(c.x)-.15;
  float top=q.z>.2?1.12:1.5;
  d=cap(c,vec3(0,-.1,0),vec3(0,top,0),.011);
  vec3 e=q;e.y-=clamp(floor(e.y/.36+.5),1.,q.z>.2?3.:4.)*.36;e.x=abs(e.x)-.15;
  d=min(d,cap(e,vec3(0,0,-.78),vec3(0,0,.78),.009));
  vec3 g=c;g.y=e.y;d=min(d,cap(vec3(q.x,g.y,c.z),vec3(-.2,0,0),vec3(.2,0,0),.009));
  float zc=q.z-clamp(floor(q.z/.72+.5),-1.,1.)*.72;
  d=min(d,cap(vec3(q.x-.15,q.y,zc),vec3(0,.0,-.36),vec3(0,.72,.36),.008));
  vec3 k=q;k.y-=clamp(floor(k.y/.36+.5),2.,q.z>.2?2.:4.)*.36+.018;
  float pl=max(box(k,vec3(.14,.008,.74)),-(abs(fract(q.x/.07)-.5)*.07-.002));
  return U2(vec2(d,1.),vec2(pl*.8,4.));
}
vec2 stuff(vec3 p){
  vec2 m=vec2(9.,0);vec3 q;
  // steel beams
  q=p-vec3(1.62,.0,.72);q.xz*=r2(.35);
  if(box(q-vec3(0,.1,0),vec3(.6,.15,.25))<.3){
    for(int j=0;j<3;j++){vec3 b=q-vec3(.04*float(j),.045+.083*float(j),0);float n=2.-float(j);b.z-=clamp(floor(b.z/.1+.5+.5*mod(n,2.))-.5*mod(n,2.),-n*.5,n*.5)*.1;
      float I=min(box(vec3(b.x,abs(b.y)-.034,b.z),vec3(.52,.005,.036)),box(b,vec3(.52,.034,.006)));m=U2(m,vec2(I,1.));}
  }
  // pipes
  q=p-vec3(.62,.03,1.45);q.xz*=r2(-.22);
  for(int i=0;i<5;i++){vec3 b=q-vec3(i<3?0.:.03,i<3?0.:.055,(i<3?float(i):float(i)-2.5)*.066);b=b.yxz;
    m=U2(m,vec2(max(cyl(b,.032,.42),.024-length(b.xz)),1.));}
  // timber
  q=p-vec3(-.72,.0,1.42);q.xz*=r2(.28);
  for(int i=0;i<4;i++){vec3 b=q-vec3(0,.022+.034*float(i),0);b.xz*=r2(.09*sin(float(i)*2.3));m=U2(m,vec2(box(b,vec3(.36,.014,.085)),4.));}
  // crates
  q=p-vec3(1.2,.12,1.12);q.xz*=r2(.5);float cr=box(q,vec3(.115));cr=max(cr,-box(vec3(q.x,q.y,abs(q.z)-.12),vec3(.085,.085,.012)));m=U2(m,vec2(cr,4.));
  // barrels
  q=p-vec3(1.42,.1,.12);m=U2(m,vec2(cyl(q,.07,.11)-.004,3.));q=p-vec3(1.6,.1,.02);m=U2(m,vec2(cyl(q,.07,.11)-.004,3.));
  q=p-vec3(2.15,.12,.35);q.xz*=r2(-.5);q.xy*=r2(-.5);m=U2(m,vec2(box(q,vec3(.012,.2,.26)),5.));
  return m;
}
vec2 dome(vec3 p){
  vec3 q=p-vec3(0,WH,0);float R0=length(q);
  if(R0>1.35||q.y<-.1)return vec2(max(R0-1.2,-q.y-.02)+.02,1.);
  vec3 s=vec3(dot(q.xz,az),q.y,dot(q.xz,vec2(-az.y,az.x)));
  float a=atan(q.z,q.x),n=20.,id=floor(a/(2.*PI)*n+.5),aa=id*2.*PI/n;
  float el=atan(q.y,length(q.xz));
  // unfinished towards the front right
  float done=dot(normalize(vec2(cos(aa),sin(aa))),normalize(vec2(-.85,-.35)));
  float lim=done>-.15?1.46:(.42+1.05*h1(vec2(id,3.7)));
  vec3 f=q;f.xz=vec2(cos(aa)*q.x+sin(aa)*q.z,-sin(aa)*q.x+cos(aa)*q.z);
  float rib=length(vec2((length(f.xy)-1.)*.75,f.z))-.0135;
  rib=max(rib,(el-lim)*R0);
  float slit=max(abs(s.z)-.29,-s.x-.15);rib=max(rib,-slit);
  float d=rib;
  for(int i=0;i<4;i++){float e=.03+float(i)*.36;float ring=length(vec2(length(q.xz)-cos(e),q.y-sin(e)))-(i==0?.026:.010);
    float an=dot(normalize(q.xz),normalize(vec2(-.85,-.35)));
    if(i>0){ring=max(ring,-slit);ring=max(ring,(float(i)*.27-.95-an)*.6);}d=min(d,ring);}
  // slit rails
  float rail=max(length(vec2((length(s.xy)-1.01)*.7,abs(s.z)-.3))-.022,-s.x-.16);d=min(d,rail);
  d=min(d,cap(vec3(s.x,s.y,abs(s.z)),vec3(-.15,.985,0),vec3(-.15,.985,.3),.018));
  vec2 m=vec2(max(d,-q.y-.03),1.);
  // plates
  float pid=floor(a/(2.*PI)*n),pa=(pid+.5)*2.*PI/n,le=floor(el/.36);
  float pd=dot(vec2(cos(pa),sin(pa)),normalize(vec2(-.85,-.35)));
  float on=pd-(.12+.22*le+.35*(h1(vec2(pid,le))-.5));
  float sh=abs(R0-1.006)-.007;
  float seam=min(abs(fract(a/(2.*PI)*n)-.5)<.5?min(fract(a/(2.*PI)*n),1.-fract(a/(2.*PI)*n))*2.*PI/n*cos(el):1.,min(fract(el/.36),1.-fract(el/.36))*.36);
  sh=max(sh,.004-seam);sh=max(sh,-slit);
  if(on<0.)sh=max(abs(sh),.02);
  return U2(m,vec2(sh,5.));
}
vec2 wall(vec3 p){
  float r=length(p.xz),a=atan(p.z,p.x),d;
  // stepped, partly poured wall: the cell and its neighbours, so every step has a true side face
  float k0=floor(a/(2.*PI)*20.);d=9.;
  for(int i=-1;i<2;i++){
    float k=mod(k0+float(i)+10.,20.)-10.,ac=(k0+float(i)+.5)*PI/10.,un=dot(vec2(cos(ac),sin(ac)),normalize(vec2(.75,.66)));
    float top=un>.45?.14+.12*floor(h1(vec2(k,9.))*3.):WH-.03;
    vec3 w=vec3(abs(r-.97)-.045,abs(p.y-top*.5+.1)-top*.5-.1,(abs(a-ac)-PI/20.)*max(r,.3)-.0005);
    d=min(d,max(w.x,max(w.y,w.z)));
  }
  d=max(d,-box(p-vec3(-.42,.16,.88),vec3(.11,.2,.2)));
  vec2 m=vec2(d*.8,2.);
  // columns carrying the ring beam
  float id=floor(a/(2.*PI)*10.+.5)*PI/5.;vec3 f=p;f.xz=vec2(cos(id)*p.x+sin(id)*p.z,-sin(id)*p.x+cos(id)*p.z);
  m=U2(m,vec2(box(f-vec3(.97,WH*.5,0),vec3(.02,WH*.5,.02)),1.));
  // cross bracing
  m=U2(m,vec2(cyl(p-vec3(0,-.02,0),1.12,.05),2.));
  return m;
}
vec2 scope(vec3 p){
  vec3 q=(p-PIV)*TF; // y along the tube
  vec2 m=vec2(9.,0);
  float d=cyl(q-vec3(0,.2,0),.205,.72)-.008;
  for(int i=0;i<4;i++)d=min(d,cyl(q-vec3(0,-.42+float(i)*.42,0),.228,.022)-.005);
  float hood=max(cyl(q-vec3(0,1.1,0),.25,.2)-.006,-cyl(q-vec3(0,1.25,0),.222,.3));
  d=min(d,hood);
  d=min(d,cyl(q-vec3(0,-.58,0),.15,.07)-.015);d=min(d,cyl(q-vec3(0,-.72,0),.06,.1)-.006);
  d=min(d,cyl(q-vec3(-.275,.25,0),.04,.36)-.004);d=min(d,cyl(q-vec3(-.275,.62,0),.055,.05)-.004);
  d=min(d,cap(q,vec3(-.2,.05,0),vec3(-.275,.05,0),.014));d=min(d,cap(q,vec3(-.2,.45,0),vec3(-.275,.45,0),.014));
  if(Tube){m=vec2(d,6.);if(length(q.xz)<.222)m=U2(m,vec2(abs(q.y-.95)-.004,7.));}
  // fork and pier
  vec3 s=vec3(dot(p.xz,az),p.y,dot(p.xz,vec2(-az.y,az.x)));
  float f=box(vec3(s.x,s.y-.72,abs(s.z)-.275),vec3(.085,.3,.028))-.01;
  f=min(f,box(s-vec3(0,.42,0),vec3(.12,.045,.3))-.01);
  f=min(f,length(vec2(length(s.xy-vec2(0,PIV.y)),max(abs(s.z)-.32,0.)))-.065);
  f=min(f,cyl(p-vec3(0,.2,0),.17,.2));
  return U2(m,vec2(f,3.));
}
vec2 map(vec3 p){
  vec2 m=vec2((p.y-ground(p.xz))*.55,0.);
  float bb=length(p-vec3(0,.9,0))-2.5;if(bb>.4)return U2(m,vec2(bb,1.));
  m=U2(m,dome(p));m=U2(m,wall(p));m=U2(m,scope(p));m=U2(m,scaffold(p));m=U2(m,stuff(p));
  if(Bulb)m=U2(m,vec2(length(p-vec3(-1.18,1.0,.74))-.026,8.));
  return m;
}
vec3 N(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
float sha(vec3 p,vec3 l,float mx,float k){Bulb=false;float t=.015,s=1.;for(int i=0;i<170;i++){if(t>mx)break;float d=map(p+l*t).x;s=min(s,k*d/t);if(s<.005)break;t+=clamp(d*.55,.006,.1);}Bulb=true;s=clamp(s,0.,1.);return s*s*(3.-2.*s);}
vec3 env(vec3 d){
  float y=d.y,a=atan(d.x,d.z);
  vec3 c=mix(vec3(.01,.014,.03),vec3(.07,.10,.19),smoothstep(-.2,.8,y));
  c+=vec3(1.2,1.4,1.8)*smoothstep(.22,.34,y)*(1.-smoothstep(.62,.74,y))*smoothstep(-2.3,-2.1,a)*(1.-smoothstep(.2,.5,a));
  c+=vec3(1.1,1.25,1.5)*smoothstep(.9,1.,a)*(1.-smoothstep(1.35,1.45,a))*smoothstep(-.3,-.1,y);
  c+=vec3(1.25,.03,.065)*smoothstep(-.75,-.5,y)*(1.-smoothstep(-.12,.02,y));
  return c;
}
const vec3 LP=vec3(.25,.42,.35),WP=vec3(-1.18,1.0,.74);
vec3 shade(vec3 p,vec3 rd,float id,float t){
  vec3 n=N(p,.0012+.0004*t);
  vec3 al=vec3(.10,.11,.13);float gl=.15,met=0.;
  if(id<.5){float f=fbm(p.xz*5.+p.y*3.);al=mix(vec3(.055,.06,.075),vec3(.17,.18,.21),f*smoothstep(.3,.9,n.y));al+=.16*smoothstep(.82,.95,n.y)*smoothstep(.5,.62,fbm(p.xz*1.7+9.))*smoothstep(1.9,3.,length(p.xz));}
  else if(id<1.5){al=vec3(.42,.45,.5);met=.5;gl=.6;}
  else if(id<2.5){al=vec3(.34,.35,.38)*(.7+.5*fbm(p.xy*9.+p.z*9.));}
  else if(id<3.5){al=vec3(.12,.13,.16);met=.35;gl=.6;}
  else if(id<4.5){al=vec3(.30,.21,.14)*(.7+.5*fbm(vec2(p.x*3.+p.z*3.,p.y*30.)));}
  else if(id<5.5){al=vec3(.5,.53,.58);met=.35;gl=.5;}
  else if(id<6.5){al=vec3(.2);met=1.;}
  else if(id<7.5)return vec3(.02,.05,.12)+.5*env(reflect(rd,n));
  else return vec3(3.2,1.9,.8);
  vec3 L=normalize(vec3(-.62,.62,.55)),S2=normalize(vec3(Dir.xy,-.55));
  float ao=0.;for(int i=1;i<6;i++){float h=.05*float(i);ao+=(h-map(p+n*h).x)/h*.2;}ao=clamp(1.-ao*.9,0.,1.);
  vec3 c=al*vec3(.04,.058,.11)*(.5+.5*n.y+.15)*ao*1.6;
  vec3 q=p+n*.01;
  c+=al*vec3(.62,.80,1.2)*.62*max(dot(n,L),0.)*sha(q,L,5.,14.);
  float rim=max(dot(n,S2),0.);if(rim>0.)c+=al*vec3(1.1,1.2,1.4)*.8*rim*sha(q,S2,4.,20.);
  // red working light inside: observatories use red to protect night vision
  for(int i=0;i<2;i++){vec3 lp=i==0?LP:vec3(-.35,.40,-.2);vec3 l=lp-p;float D=length(l);l/=D;float w=max(dot(n,l),0.);
   if(w>0.&&D<5.)c+=al*vec3(1.9,.035,.10)*(i==0?1.15:.9)*w/(.10+D*D)*sha(q,l,D-.16,10.);}
  {vec3 l=WP-p;float D=length(l);l/=D;float w=max(dot(n,l),0.);if(w>0.&&D<3.)c+=al*vec3(1.9,.95,.36)*.42*w/(.07+D*D)*sha(q,l,D-.16,10.);}
  vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(-rd,n),0.),5.);
  if(met>.9){float t2=.03,hit=0.;vec3 rc=env(r);for(int i=0;i<50;i++){float e=map(q+r*t2).x;if(e<.002){hit=1.;break;}t2+=e;if(t2>2.5)break;}
    if(hit>.5)rc=mix(rc*.12,vec3(.25,.02,.04),smoothstep(.4,-.4,r.y)*.6);c=rc*mix(.82,1.,fr)*(.35+.65*ao)+c*.25;}
  else c+=env(r)*met*(.16+.6*fr)*ao;
  return c;
}
vec3 tone(vec3 c){c=c*(1.+c*.08)/(1.+c*.55);return pow(clamp(c,0.,1.),vec3(1./1.75));}
vec3 sky(vec2 px){
  vec2 u=(px-vec2(R.x*.5,0.))/R.y;float y=px.y/R.y;
  vec3 c=mix(vec3(.006,.010,.03),vec3(.05,.085,.2),smoothstep(.1,1.,y)*smoothstep(.1,1.,y));
  // milky way, rising from the lower left to the star
  vec2 b=(px-Star)/R.y;vec2 dr=normalize(vec2(-.9,.62));float al=dot(b,dr),ac=dot(b,vec2(-dr.y,dr.x));
  float w=fbm(u*2.3+1.7),f=fbm(u*5.+w*1.6);ac+=(w-.5)*.22;
  float band=exp(-ac*ac*16.),dust=smoothstep(.42,.72,fbm(u*4.1+vec2(7.,w*2.)))*exp(-ac*ac*70.);
  c+=band*(vec3(.17,.20,.34)*f*1.7+vec3(.22,.09,.16)*f*f)*(1.-.75*dust);
  for(int l=0;l<4;l++){float s=l==0?5.:l==1?8.:l==2?15.:30.;vec2 g=(px)/s*(1440./max(R.x,900.)),i=floor(g);float h=h1(i+float(l)*17.3);
    float th=(l==3?.972:l==2?.982:l==1?.955:.90)-band*(l<2?.10:.01);
    if(h>th){vec2 o2=vec2(h1(i+3.1),h1(i+8.7))*.6+.2;float d=length(g-i-o2)*s;float m=(h-th)/(1.-th);
      float rr=l==0?.55:l==1?.7:l==2?.85:1.05;c+=mix(vec3(.75,.85,1.2),vec3(1.2,1.,.8),h1(i+1.9))*(.22+3.2*m*m*m)*exp(-d*d/(rr*rr))*(l==0?.55:1.);}}
  return c;
}
// Distant ranges, measured from the base of the building. Alpha is 0 above the skyline.
vec4 ranges(vec2 px){
  vec2 u=(px-C)/U;vec4 c=vec4(0);
  for(int l=0;l<3;l++){float fl=float(l),hh=-.28+.17*fl-(rdg(vec2(u.x*(.42+fl*.2)+fl*5.3+2.,fl*3.))-.55)*(.8-.12*fl),k=smoothstep(0.,1.5/U,u.y-hh);
    vec3 m=mix(vec3(.013,.021,.048),vec3(.005,.0075,.017),fl/2.)+vec3(.01,.015,.028)*smoothstep(0.,.6,u.y-hh);
    c=mix(c,vec4(m,1),k);}
  return c;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x+J.x,R.y-gl_FragCoord.y+J.y);
  if(Mode==0){o=vec4(tone(sky(px)*.42*vec3(.95,.98,1.1)),1);return;}
  if(Mode==2){vec2 d=(px-Star)/U;float r=length(d);
    float g=.0045/(r*r+.0012)+.05*exp(-r*5.);
    float sp=exp(-abs(d.y)*260./(1.+3.*abs(d.x)))*exp(-abs(d.x)*3.2)+exp(-abs(d.x)*260./(1.+3.*abs(d.y)))*exp(-abs(d.y)*3.2);
    vec2 e=r2(.7854)*d;sp+=.35*(exp(-abs(e.y)*300.)*exp(-abs(e.x)*9.)+exp(-abs(e.x)*300.)*exp(-abs(e.y)*9.));
    vec3 c=vec3(.75,.87,1.15)*g+vec3(.85,.93,1.1)*sp*1.6;c=1.-exp(-c*1.2);float a=max(c.r,max(c.g,c.b));o=vec4(c/max(a,1e-4),a);return;}
  Tube=Mode!=1;
  vec2 pv=C+vec2(0,-PIV.y*U),sd=normalize(vec2(Star.x-pv.x,pv.y-Star.y));
  Dir=normalize(vec3(sd,.30));az=normalize(Dir.xz);
  vec3 X=normalize(cross(Dir,vec3(-az.y,0,az.x)));TF=mat3(X,Dir,cross(X,Dir));
  // shifted lens: level camera, base centre at C
  const float D=8.5,H=1.45;vec2 s=vec2(px.x-C.x,C.y-px.y)/U;
  vec3 ro=vec3(0,H,D),rd=normalize(vec3(s.x,s.y-H,-D));
  float t=3.,hit=0.;vec2 m;
  for(int i=0;i<300;i++){m=map(ro+rd*t);if(m.x<.0006*t*.35){hit=1.;break;}t+=m.x*.8;if(t>16.)break;}
  if(Mode==3&&(hit<.5||m.y<5.5)){o=vec4(0);return;}
  // light haze from the red lamps and the bulb
  vec3 hz=vec3(0);{vec3 l=WP-ro;float q=dot(l,rd);float d=length(l-rd*q);if(q<t+.1)hz+=vec3(1.,.5,.18)*.0035/(d*d+.004);}
  if(hit<.5){vec4 f=ranges(px);float a=clamp(max(hz.r,hz.g),0.,1.);
    if(f.a>0.)o=vec4(tone(f.rgb+hz),f.a);else o=a<.004?vec4(0):vec4(tone(hz/a),a);
    o.rgb=mix(o.rgb,vec3(.016,.02,.04),smoothstep(.5,2.2,(px.y-C.y)/U));return;}
  vec3 p=ro+rd*t;vec3 c=shade(p,rd,m.y,t)*1.5+hz;
  c=mix(c,vec3(.02,.032,.075),smoothstep(9.5,15.,t)*.8);
  c*=mix(1.,.22,smoothstep(.12,.75,(px.y-C.y)/U));
  o=vec4(mix(tone(c),vec3(.016,.02,.04),smoothstep(.9,4.2,(px.y-C.y)/U)),1);
}
