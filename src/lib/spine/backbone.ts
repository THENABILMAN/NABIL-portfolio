/**
 * The chrome backbone, raymarched in WebGL 2. Each pixel looks straight into the page: the column is a stack of
 * vertebrae with two cables wound through them, lit like the other chrome objects (the studio in
 * src/lib/chrome/shader.ts), and like the night sky under the observatory.
 *
 * The column doesn't change as the page scrolls, so it is drawn once, at full sharpness, into a stack of tiles
 * that are part of the page: plain images, so the browser paints them with the page instead of keeping a
 * canvas layer for each. Scrolling then costs nothing, the column is as sharp moving as at rest, and it can
 * never lag behind the observatory above it or the network below it. Its twist and sway run down its length.
 */

import { roots, type Layout } from "@/lib/spine/layout";

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform float Q,S,X0,X1,Y0,Y1,YS,YE,MIST,Spin,Sway,ROOT;uniform vec2 R,O;uniform vec3 RA[6],RB[6],RC[6];out vec4 o;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
// A tube whose radius runs from ra at a to rb at b.
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float rcyl(vec3 p,float ra,float hh,float rb){vec2 d=vec2(length(p.xz)-ra+rb,abs(p.y)-hh+rb);return min(max(d.x,d.y),0.)+length(max(d,0.))-rb;}
// The column sways from side to side down its length. The sway dies out toward the foot, so the roots leave from the middle.
float sway(float yu){return .2*sin(yu*.75+Sway)*(1.-smoothstep(YE/S-3.,YE/S-.4,yu));}
const float SP=.62,TR=.52,F=1.8;
float vert(vec3 v){
  float b=rcyl(v,.4,.13,.06);
  b=max(b,-rcyl(v-vec3(0,0,.2),.11,.3,.03));
  vec3 a=vec3(abs(v.x),v.y,v.z);
  float w=cap(a,vec3(.3,0,-.02),vec3(.72,.06,-.1),.085);
  w=smin(w,cap(a,vec3(.72,.06,-.1),vec3(1.06,-.03,-.04),.05),.05);
  float s=cap(v,vec3(0,-.02,.34),vec3(0,-.26,.72),.068);
  float r=cap(a,vec3(.16,.02,.28),vec3(.2,.2,.33),.05);
  return smin(smin(smin(b,w,.09),s,.07),r,.05);
}
// The two cables close in on each other at the foot and meet where the roots begin.
vec3 hp(float y,float ph){float w=y*F+ph,r=TR*(1.-smoothstep(YE/S-1.3,YE/S+.25,y));return vec3(r*cos(w)+sway(y),-y,r*sin(w));}
float strand(vec3 q,float ph){
  const float P=6.28318/F;float yq=-q.y;vec3 c=q-vec3(sway(yq),0,0);
  // Outside the cylinder the cables wind round, the cylinder is a close enough answer.
  float far=length(c.xz)-TR-.06;if(far>.15)return far;
  float yc=(atan(c.z,c.x)-ph)/F,y0=yc+P*floor((yq-yc)/P+.5),d=9.;
  float lo=YS/S-.3,hi=YE/S+.25;
  for(int j=-1;j<=1;j++){
    float y=y0+float(j)*P,a=clamp(y-.14,lo,hi),m=clamp(y,lo,hi),b=clamp(y+.14,lo,hi);
    d=min(d,min(cap(q,hp(a,ph),hp(m,ph),.045),cap(q,hp(m,ph),hp(b,ph),.045)));
  }
  return d;
}
vec3 bz(int i,float t){return mix(mix(RA[i],RB[i],t),mix(RB[i],RC[i],t),t);}
float rootsd(vec3 q){
  if(q.y>RA[0].y+1.||length(q.xy-RA[0].xy)>ROOT/S+.4)return 9.;
  float d=9.;
  for(int i=0;i<6;i++){
    // A capsule round the whole root first; only near it are its eight pieces measured.
    float bound=cap(q,RA[i],RC[i],.5);if(bound>.08){d=min(d,bound);continue;}
    for(int j=0;j<8;j++){
      float t0=float(j)/8.,t1=float(j+1)/8.;
      d=min(d,cone(q,bz(i,t0),bz(i,t1),mix(.055,.012,t0),mix(.055,.012,t1)));
    }
  }
  // A tapering tail closes the gap between the last vertebra and the roots, like the end of a real spine.
  return smin(d,cone(q,vec3(0,-YE/S+.05,0),RA[0],.15,.07),.09);
}
float map(vec3 q){
  float yu=-q.y,k=floor(yu/SP+.5),d=9.,ys=YS/S,ye=YE/S;
  for(int i=-1;i<=1;i++){
    float yk=(k+float(i))*SP;if(yk<ys||yk>ye)continue;
    float sc=1.-.45*smoothstep(ye-2.,ye,yk);
    vec3 v=q-vec3(sway(yk),-yk,0);
    // Far from this vertebra, its bounding sphere is close enough, and much cheaper.
    float bound=length(v)-1.12*sc;if(bound>.15){d=min(d,bound);continue;}
    v/=sc;v.yz*=r2(.42);v.xz*=r2(yk*1.15+Spin);
    d=min(d,vert(v)*sc);
  }
  d=smin(d,min(strand(q,Spin),strand(q,Spin+3.14159)),.05);
  return smin(d,rootsd(q),.08);
}
vec3 N(vec3 p){const vec2 k=vec2(1,-1);const float h=.003;
  return normalize(k.xyy*map(p+k.xyy*h)+k.yyx*map(p+k.yyx*h)+k.yxy*map(p+k.yxy*h)+k.xxx*map(p+k.xxx*h));}
float sb(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
vec3 studio(vec3 d){
  float y=d.y,a=atan(d.x,d.z);vec3 c=mix(vec3(.05,.055,.065),vec3(.42,.45,.50),smoothstep(-.35,.9,y));
  c+=vec3(.62,.66,.74)*smoothstep(-.2,.9,d.z)*smoothstep(-.35,.45,y)*(1.-smoothstep(.35,.6,y));
  c=mix(c,vec3(.95,.96,1.),smoothstep(-.05,-.65,y)*.85);
  c+=vec3(2.3)*sb(y,.42,.80,.05)*sb(a,-2.2,.55,.10);
  c+=vec3(1.5,1.6,1.8)*sb(a,1.05,1.5,.05)*sb(y,-.35,.7,.12);
  c+=vec3(3.,.10,.16)*sb(a,-1.75,-1.12,.16)*sb(y,-.55,.36,.15);
  c+=vec3(2.2,.5,.2)*sb(a,2.1,2.75,.2)*sb(y,-.3,.25,.12);
  return c*(1.-.9*sb(y,-.10,.03,.035));
}
// Under the observatory: dark sky, grey ground, red from the dome.
vec3 night(vec3 d){
  float y=d.y;vec3 c=mix(vec3(.015,.02,.035),vec3(.09,.11,.17),smoothstep(-.2,.9,y));
  c+=vec3(.20,.21,.26)*smoothstep(-.05,-.6,y);
  c+=vec3(1.7,.06,.12)*smoothstep(0.,.5,y)*smoothstep(.2,-.6,d.z)*.8;
  c+=vec3(.5,.55,.7)*sb(y,.35,.6,.08)*sb(atan(d.x,d.z),.6,1.3,.15);
  return c;
}
float NIGHT;
vec3 env(vec3 d){return NIGHT>.001?mix(studio(d),night(d),NIGHT):studio(d);}
vec3 shade(vec3 p,vec3 rd){
  vec3 n=N(p),r=reflect(rd,n);
  vec3 c=vec3(env(normalize(r+n*.012)).r,env(r).g,env(normalize(r-n*.016)).b);
  c*=mix(vec3(.90,.91,.93),vec3(1.),pow(1.-max(dot(-rd,n),0.),5.));
  // One step of occlusion darkens the joints where vertebra, cable and wing meet.
  c*=1.-.3*clamp((.1-map(p+n*.1))/.1,0.,1.);
  return clamp(c*(1.+c*.12)/(1.+c*.45),0.,1.);
}
void main(){
  o=vec4(0);
  // Page pixels: the canvas's top left corner is at O.
  vec2 css=O+vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/Q;
  float wy=css.y;
  // The rock in front of the observatory hides the column; it shows from the mist line down, to the ends of the roots.
  if(wy<MIST||wy>YE+.25*S+ROOT)return;
  float cx=mix(X0,X1,smoothstep(Y0,Y1,wy)),x=css.x-cx;
  if(abs(x)>(wy>YE-.4*S?ROOT+12.:1.3*S))return;
  NIGHT=1.-smoothstep(MIST,MIST+260.,wy);
  vec3 ro=vec3(x/S,-wy/S,1.4),rd=vec3(0,0,-1);
  float t=0.,best=9.,bt=0.,px=.8/(S*Q),d;
  for(int i=0;i<72;i++){
    d=map(ro+rd*t);
    if(d<.0008){best=0.;bt=t;break;}
    float c=d/px;if(c<best){best=c;bt=t;}
    t+=d*.9;if(t>2.8)break;
  }
  if(best<1.){
    float a=(1.-best)*smoothstep(MIST,MIST+90.,wy);
    o=vec4(shade(ro+rd*bt,rd)*a,a);
  }
}`;

/** Height of one tile, in page pixels. */
const TILE = 512;

export class Backbone {
  private readonly canvas = document.createElement("canvas");
  private readonly gl: WebGL2RenderingContext;
  private readonly column: WebGLProgram;
  private readonly at = new Map<string, WebGLUniformLocation | null>();
  /** Bumped by each build, so tiles queued by an older one are dropped. */
  private generation = 0;
  private frame = 0;

  constructor() {
    const gl = this.canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.column = this.program(VERTEX, FRAGMENT);
  }

  private program(vs: string, fs: string) {
    const gl = this.gl;
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
    return p;
  }

  private u(name: string) {
    if (!this.at.has(name)) this.at.set(name, this.gl.getUniformLocation(this.column, name));
    return this.at.get(name)!;
  }

  /**
   * Draw the whole column into tiles inside `host`, an element at page y `origin`. Tiles are drawn one per
   * animation frame, the ones nearest the view at `scroll` first, so building never stalls the page.
   */
  build(l: Layout, host: HTMLElement, origin: number, scroll: number) {
    const generation = ++this.generation;
    cancelAnimationFrame(this.frame);
    const q = Math.min(devicePixelRatio || 1, 2);
    const S = l.S;
    const ye = l.foot - 0.25 * S;
    const root = 260 * l.unit;
    const top = Math.floor(l.mist - 8);
    const bottom = Math.ceil(ye + 0.25 * S + root + 8);

    // Where the column's centre is at each height: from under the observatory to the middle of the page.
    const cx = (y: number) => {
      const t = Math.min(1, Math.max(0, (y - l.mist) / (l.pinTop + l.H * 0.3 - l.mist)));
      return l.groundX + (l.W / 2 - l.groundX) * t * t * (3 - 2 * t);
    };
    const tiles: { y0: number; y1: number; left: number; right: number; el: HTMLImageElement }[] = [];
    for (let y0 = top; y0 < bottom; y0 += TILE) {
      const y1 = Math.min(bottom, y0 + TILE);
      const reach = Math.max(1.32 * S, y1 > ye - 0.4 * S ? root + 14 : 0);
      const left = Math.max(0, Math.floor(Math.min(cx(y0), cx(y1)) - reach));
      const right = Math.min(l.W, Math.ceil(Math.max(cx(y0), cx(y1)) + reach));
      const el = (host.children[tiles.length] as HTMLImageElement | undefined) ?? host.appendChild(document.createElement("img"));
      el.alt = "";
      el.decoding = "async";
      tiles.push({ y0, y1, left, right, el });
    }
    while (host.children.length > tiles.length) host.lastChild!.remove();
    for (const t of tiles) {
      t.el.style.cssText = `position:absolute;left:${t.left}px;top:${t.y0 - origin}px;width:${t.right - t.left}px;height:${t.y1 - t.y0}px`;
    }

    const view = scroll + l.H / 2;
    const queue = [...tiles].sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - view) - Math.abs((b.y0 + b.y1) / 2 - view));
    const next = () => {
      if (generation !== this.generation) return;
      const t = queue.shift();
      if (!t) return;
      this.tile(l, t.el, t.left, t.y0, t.right - t.left, t.y1 - t.y0, q, ye, root);
      this.frame = requestAnimationFrame(next);
    };
    next();
  }

  private tile(l: Layout, el: HTMLImageElement, left: number, top: number, width: number, height: number, q: number, ye: number, root: number) {
    const gl = this.gl;
    const w = Math.round(width * q);
    const h = Math.round(height * q);
    this.canvas.width = w;
    this.canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.column);
    const S = l.S;
    const world = (x: number, y: number, z: number) => [(x - l.W / 2) / S, -y / S, z];
    const r = roots(l);
    gl.uniform2f(this.u("R"), w, h);
    gl.uniform2f(this.u("O"), left, top);
    gl.uniform1f(this.u("Q"), q);
    gl.uniform1f(this.u("S"), S);
    gl.uniform1f(this.u("X0"), l.groundX);
    gl.uniform1f(this.u("X1"), l.W / 2);
    gl.uniform1f(this.u("Y0"), l.mist);
    gl.uniform1f(this.u("Y1"), l.pinTop + l.H * 0.3);
    gl.uniform1f(this.u("YS"), l.mist - 120);
    gl.uniform1f(this.u("YE"), ye);
    gl.uniform1f(this.u("MIST"), l.mist);
    gl.uniform1f(this.u("ROOT"), root);
    gl.uniform1f(this.u("Spin"), 0);
    gl.uniform1f(this.u("Sway"), 0);
    gl.uniform3fv(this.u("RA"), r.flatMap((x) => world(x.a[0], x.a[1], 0)));
    gl.uniform3fv(this.u("RB"), r.flatMap((x) => world(x.b[0], x.b[1], x.z)));
    gl.uniform3fv(this.u("RC"), r.flatMap((x) => world(x.c[0], x.c[1], 0)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // toBlob copies the picture now, so the canvas is free for the next tile at once.
    this.canvas.toBlob((blob) => {
      if (!blob) return;
      if (el.src.startsWith("blob:")) URL.revokeObjectURL(el.src);
      el.src = URL.createObjectURL(blob);
    });
  }

  dispose() {
    this.generation++;
    cancelAnimationFrame(this.frame);
    this.gl.deleteProgram(this.column);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
