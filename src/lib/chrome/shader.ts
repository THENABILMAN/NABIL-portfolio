/**
 * The liquid-chrome look: each object is a signed distance field, raymarched and lit by a
 * procedural photo studio (dark room, white softboxes, one red and one orange gel).
 * scripts/render-chrome.mjs renders the still posters from this same source, so a live
 * object at rest matches its poster exactly.
 */

export type ChromeObject = "orbit" | "helix" | "usb" | "voice";

/** Pixel size of the poster, and the framing: centre x, centre y, zoom (in units of the height). */
export const SCENES: Record<ChromeObject, { width: number; height: number; view: [number, number, number] }> = {
  usb: { width: 1000, height: 1000, view: [0, 0.07, 1.06] },
  orbit: { width: 1000, height: 1000, view: [0, 0.07, 1.02] },
  helix: { width: 1000, height: 1000, view: [0, 0.07, 1.0] },
  voice: { width: 1600, height: 720, view: [0, 0.1, 0.88] },
};

export const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;

/** Only the requested object is compiled in, which keeps compile times short on Windows. */
const FIELD: Record<ChromeObject, string> = {
  usb: `
float body(vec3 p){
  vec3 q=turn(p,.55,0.);q.xy*=r2(.62);
  float a=box(q-vec3(0,-.35,0),vec3(.56,.92,.22),.2),b=box(q-vec3(0,.86,0),vec3(.36,.36,.13),.03);
  b=max(b,-box(vec3(abs(q.x)-.15,q.y-.95,abs(q.z)-.15),vec3(.08,.09,.1),.01));
  return smin(a,b,.06);
}`,
  orbit: `
float body(vec3 p){
  vec3 q=turn(p,.4,-.4);
  float core=length(q)-.42*(1.+.08*Amp*sin(T*5.));
  float a=atan(q.y,q.x),e=.5+.5*cos(a-1.2);
  float rr=1.02+.17*e*sin(a*9.+T*3.*Amp);
  float ring=(length(vec2(length(q.xy)-rr,q.z))-.075)*.55;
  vec3 s=q;s.yz*=r2(1.25);s.xy*=r2(.35);
  float ring2=length(vec2(length(s.xy)-1.38,s.z))-.05;
  return min(smin(core,ring,.04),ring2);
}`,
  helix: `
// Point on a strand at height y. Two strands, half a turn apart, 2.6 radians per unit of height.
vec3 hp(float y,float ph){float w=y*2.6+ph;return vec3(.6*cos(w),y,.6*sin(w));}
// Distance to one strand: find the turns of the strand at this point's angle, and measure a short
// piece of tube around each, instead of the whole strand.
float strand(vec3 q,float ph){
  const float P=6.28318/2.6;float yc=(atan(q.z,q.x)-ph)/2.6,y0=yc+P*floor((q.y-yc)/P+.5),d=9.;
  for(int j=-1;j<=1;j++){
    float y=y0+float(j)*P,a=clamp(y-.16,-1.25,1.25),m=clamp(y,-1.25,1.25),b=clamp(y+.16,-1.25,1.25);
    d=min(d,min(cap(q,hp(a,ph),hp(m,ph),.08),cap(q,hp(m,ph),hp(b,ph),.08)));
  }
  return d;
}
float body(vec3 p){
  vec3 q=turn(p,.3,-.18);
  float d=min(strand(q,0.),strand(q,3.14159));
  // Only the three nearest rungs can be closest.
  float c=clamp(floor((q.y+1.05)/.42+.5),0.,5.);
  for(int i=-1;i<=1;i++){
    float k=c+float(i);if(k<0.||k>5.)continue;
    float y=-1.05+.42*k,w=y*2.6;
    vec3 a=hp(y,0.);
    float r=cap(q,a,vec3(-a.x,y,-a.z),.055);
    vec3 m=q-vec3(0,y,0);m.xz*=r2(w);
    d=smin(d,smin(r,box(m,vec3(.08,.16,.16),.07),.05),.05);
  }
  return d;
}`,
  voice: `
float body(vec3 p){
  vec3 q=turn(p,-.35,0.);float d=9.,m=clamp(floor(q.x/.36+.5),-8.,8.);
  for(int i=-2;i<3;i++){
    float f=m+float(i);if(abs(f)>8.)continue;
    float h=.22+1.15*exp(-f*f*.045)*abs(sin(f*1.25+.9));
    h=mix(h,.2+1.2*exp(-f*f*.03)*(.5+.5*sin(T*7.+f*1.9)*sin(T*4.3-f*.8)),Amp);
    d=min(d,cap(q,vec3(f*.36,-h,0),vec3(f*.36,h,0),.135));
  }
  return smin(d,cap(q,vec3(-2.9,0,0),vec3(2.9,0,0),.035),.2);
}`,
};

const FLOOR: Record<ChromeObject, number> = { orbit: -1.6, helix: -1.7, usb: -1.5, voice: -1.75 };

/** How deep the hover ripple cuts. Thin tubes get a shallow one, or it eats through them. */
const RIPPLE: Record<ChromeObject, number> = { orbit: 0.012, helix: 0.01, usb: 0.035, voice: 0.035 };

export function fragment(object: ChromeObject): string {
  return `#version 300 es
precision highp float;
uniform vec2 R,J,Rot;uniform vec3 V;uniform float T,Amp,Rip;out vec4 o;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 turn(vec3 p,float y,float x){p.xz*=r2(y+Rot.x);p.yz*=r2(x+Rot.y);return p;}
float ext(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
${FIELD[object]}
float map(vec3 p){
  float d=body(p);
  if(Rip>.002&&d<.3)d+=Rip*${RIPPLE[object].toFixed(3)}*sin(p.x*5.+T*5.)*sin(p.y*4.3-T*4.1+p.z*3.);
  return d;
}
vec3 N(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float sb(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
vec3 env(vec3 d){
  float y=d.y,a=atan(d.x,d.z);vec3 c=mix(vec3(.05,.055,.065),vec3(.42,.45,.50),smoothstep(-.35,.9,y));
  c+=vec3(.62,.66,.74)*smoothstep(-.2,.9,d.z)*smoothstep(-.35,.45,y)*(1.-smoothstep(.35,.6,y));
  c=mix(c,vec3(.95,.96,1.),smoothstep(-.05,-.65,y)*.85);
  c+=vec3(2.3)*sb(y,.42,.80,.05)*sb(a,-2.2,.55,.10);
  c+=vec3(1.5,1.6,1.8)*sb(a,1.05,1.5,.05)*sb(y,-.35,.7,.12);
  c+=vec3(3.,.10,.16)*sb(a,-1.75,-1.12,.16)*sb(y,-.55,.36,.15);
  c+=vec3(2.2,.5,.2)*sb(a,2.1,2.75,.2)*sb(y,-.3,.25,.12);
  return c*(1.-.9*sb(y,-.10,.03,.035));
}
vec3 shade(vec3 p,vec3 rd){
  vec3 n=N(p),r=reflect(rd,n),near=p;float t=.05,best=9.;
  // A reflected neighbour gets a soft edge, like the silhouette, so it does not crawl without anti-aliasing.
  for(int i=0;i<40;i++){
    vec3 q=p+n*.01+r*t;float e=map(q);
    if(e<.002){best=0.;near=q;break;}
    float k=e/(t*.012);if(k<best){best=k;near=q;}
    t+=e;if(t>3.)break;
  }
  float hit=1.-smoothstep(0.,1.,best);
  vec3 r2=hit>0.?reflect(r,N(near)):r;
  vec3 c=vec3(env(normalize(r+n*.012)).r,env(r).g,env(normalize(r-n*.016)).b);
  if(hit>0.)c=mix(c,.86*vec3(env(normalize(r2+n*.012)).r,env(r2).g,env(normalize(r2-n*.016)).b),hit);
  c*=mix(vec3(.90,.91,.93),vec3(1.),pow(1.-max(dot(-rd,n),0.),5.));
  float ao=0.;for(int i=1;i<5;i++){float h=.09*float(i);ao+=(h-map(p+n*h))/h;}
  c*=1.-.14*clamp(ao,0.,2.);
  return clamp(c*(1.+c*.12)/(1.+c*.45),0.,1.);
}
void main(){
  vec2 uv=(gl_FragCoord.xy+J-.5*R)/R.y;
  vec3 ro=vec3(0,0,8),rd=normalize(vec3((uv-V.xy)/V.z,-2.));
  o=vec4(0);
  const float fy=${FLOOR[object].toFixed(2)};
  if(fy<0.&&rd.y<-.001){
    vec3 f=ro+rd*((fy-ro.y)/rd.y);float s=0.;
    for(int i=1;i<14;i++){float h=float(i)*.2;s+=max(0.,h*.9-body(f+vec3(-h*.18,h,0)))/(h*1.2)*exp(-h*.8);}
    vec2 e=abs(uv)*2.;e.x*=R.y/R.x;
    o.a=.34*clamp(s*.5,0.,1.)*smoothstep(1.,.72,e.x)*smoothstep(1.,.86,e.y);
  }
  // px is one pixel's width at distance 1, used to soften the silhouette.
  float t=(8.-2.)/-rd.z,px=.5/(R.y*V.z),best=9.,bt=t,d;
  for(int i=0;i<110;i++){
    d=map(ro+rd*t);
    if(d<.0008){best=0.;bt=t;break;}
    float c=d/(t*px);if(c<best){best=c;bt=t;}
    t+=d*.75;if(t>10.5)break;
  }
  if(best<1.){float a=1.-best;o=vec4(shade(ro+rd*bt,rd)*a,a+o.a*(1.-a));}
}`;
}
