/** A cloud of points held to a sculpted form, stirred by the cursor through a small fluid simulation. */
export const FORMS = ["all", "voice", "health", "data", "nabil"] as const;
export type Form = (typeof FORMS)[number];
export interface AxonApi {
  form: (form: Form) => void;
  dispose: () => void;
}

const FOV = 30, STEP = 1 / 60;
const SIM = 256, DYE = 512, REST = 260;
/** How each form is turned to the camera, in degrees. The ring lies back, the others face forward. */
const TURN = [[-28.4, 30, 4.92], [-4, 24, 0], [-6, 26, 0], [24, 16, 0], [-6, 24, 0]];

const QUAD = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; out vec4 o;`;

const CURL = `${HEAD} uniform sampler2D A; const float e=1./256.;
void main(){ o=vec4(.5*(texture(A,v+vec2(e,0)).y-texture(A,v-vec2(e,0)).y-texture(A,v+vec2(0,e)).x+texture(A,v-vec2(0,e)).x),0.,0.,1.); }`;
const VORTEX = `${HEAD} uniform sampler2D A,B; const float e=1./256.;
void main(){ float L=texture(B,v-vec2(e,0)).x,R=texture(B,v+vec2(e,0)).x,T=texture(B,v+vec2(0,e)).x,D=texture(B,v-vec2(0,e)).x;
  vec2 f=.5*vec2(abs(T)-abs(D),abs(R)-abs(L)); f/=length(f)+1e-4; f*=30.*texture(B,v).x; f.y=-f.y;
  o=vec4(clamp(texture(A,v).xy+f/60.,-2e3,2e3),0.,1.); }`;
const DIVERGE = `${HEAD} uniform sampler2D A; const float e=1./256.;
void main(){ vec2 C=texture(A,v).xy; float L=texture(A,v-vec2(e,0)).x,R=texture(A,v+vec2(e,0)).x,T=texture(A,v+vec2(0,e)).y,D=texture(A,v-vec2(0,e)).y;
  if(v.x<e)L=-C.x; if(v.x>1.-e)R=-C.x; if(v.y>1.-e)T=-C.y; if(v.y<e)D=-C.y; o=vec4(.5*(R-L+T-D),0.,0.,1.); }`;
const FADE = `${HEAD} uniform sampler2D A; uniform float k; void main(){ o=k*texture(A,v); }`;
const PRESSURE = `${HEAD} uniform sampler2D A,B; const float e=1./256.;
void main(){ o=vec4((texture(A,v-vec2(e,0)).x+texture(A,v+vec2(e,0)).x+texture(A,v-vec2(0,e)).x+texture(A,v+vec2(0,e)).x-texture(B,v).x)*.25,0.,0.,1.); }`;
const GRADIENT = `${HEAD} uniform sampler2D A,B; const float e=1./256.;
void main(){ o=vec4(texture(A,v).xy-vec2(texture(B,v+vec2(e,0)).x-texture(B,v-vec2(e,0)).x,texture(B,v+vec2(0,e)).x-texture(B,v-vec2(0,e)).x),0.,1.); }`;
const ADVECT = `${HEAD} uniform sampler2D A,B; uniform float k,texel;
void main(){ o=vec4(k*texture(B,v-texture(A,v).xy*texel/60.).xyz,1.); }`;
const SPLAT = `${HEAD} uniform sampler2D A; uniform vec4 seg; uniform vec3 ink; uniform float radius,aspect;
void main(){ vec2 a=v-seg.xy,b=seg.zw-seg.xy; a.x*=aspect; b.x*=aspect; float d=length(a-b*clamp(dot(a,b)/max(dot(b,b),1e-9),0.,1.));
  float f=1.-clamp(d/radius,0.,1.); o=vec4(texture(A,v).xyz+f*f*f*ink,1.); }`;

/** The forms are my own: a twisted loop, a voice, a pulse, a stack of tables, and an N. */
const SHAPES = `
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float seg(vec3 p,vec3 a,vec3 b){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float loop(vec3 p){ float a=atan(p.y,p.x); vec2 q=vec2(length(p.xy)-.44-.045*sin(a*3.+.6),p.z+.08*sin(a*2.));
  q=rot(a*1.5+.4)*q; vec2 e=vec2(.205+.045*sin(a*2.+1.),.07); float n=length(q/e); return .8*n*(n-1.)/max(length(q/(e*e)),1e-3); }
float loud(float f){ return t==0.?1.:.2+.8*abs(sin(t*1.7+f*1.15)); }
float voice(vec3 p){ float d=9.; for(int i=0;i<5;i++){ float f=float(i)-2.; float h=(.42-.08*abs(f))*loud(f);
  d=min(d,seg(p,vec3(f*.215,-h,0.),vec3(f*.215,h,0.))-.074); } return d; }
float pulse(vec3 p){ float b=fract(t*.9); p/=1.+.07*exp(-b*7.)+.04*exp(-abs(b-.28)*16.);
  float a=box(p,vec3(.52,.175,.15),.05),c=box(p,vec3(.175,.52,.15),.05),h=max(.08-abs(a-c),0.); return min(a,c)-h*h/.32; }
float tables(vec3 p){ float d=9.; for(int i=0;i<3;i++){ vec2 q=vec2(length(p.xz)-.41,abs(p.y-float(i-1)*.31)-.1)+.035; d=min(d,length(max(q,0.))+min(max(q.x,q.y),0.)-.035); } return d; }
float letter(vec3 p){ p.xz=rot(p.y*.7)*p.xz; float d=min(seg(p,vec3(-.31,-.42,0.),vec3(-.31,.42,0.)),seg(p,vec3(.31,-.42,0.),vec3(.31,.42,0.)));
  return min(d,seg(p,vec3(-.31,.42,0.),vec3(.31,-.42,0.)))-.095; }
float sdf(vec3 p){ if(length(p)>.85)return length(p)-.7; return form==0?loop(p):form==1?voice(p):form==2?pulse(p):form==3?tables(p):letter(p); }
vec3 slope(vec3 p,float d){ const vec2 e=vec2(.002,0.); return normalize(vec3(sdf(p+e.xyy),sdf(p+e.yxy),sdf(p+e.yyx))-d+1e-7); }`;

/** Where each point belongs: the closest of a few random tries, laid onto the form. This spreads them evenly. */
const SEED = `${HEAD} uniform sampler2D O; uniform float t; uniform int form;
${SHAPES}
vec3 hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
void main(){ vec3 h=texture(O,v).xyz,best=h; float near=9.;
  for(int i=0;i<24;i++){ vec3 q=(hash(h*431.+vec3(gl_FragCoord.xy,float(i)*17.))*2.-1.)*.72; float d=abs(sdf(q)); if(d<near){near=d;best=q;} }
  for(int i=0;i<4;i++){ float d=sdf(best); best-=slope(best,d)*d*.9; } o=vec4(best,1.); }`;

const MOVE = `${HEAD}
uniform sampler2D A,O,S,V,D; uniform mat4 view; uniform mat4 model; uniform mat3 back; uniform float t,pull,heal; uniform int form;
${SHAPES}
vec3 drift(vec3 p){ return normalize(vec3(
  cos(p.z*1.8+p.y*3.-1.9)+cos(p.z*4.8+p.y*4.5)-cos(p.z*2.56+p.x*5.4+1.7),
  cos(p.x*1.8+p.z*3.)+cos(p.x*4.8+p.z*4.5)-cos(p.x*2.56+p.y*5.4-4.8),
  cos(p.y*1.8+p.x*3.-2.8)+cos(p.y*4.8+p.x*4.5+7.4)-cos(p.y*2.56+p.z*5.4))+1e-5); }
void main(){
  vec3 p=texture(A,v).xyz,home=texture(O,v).xyz;
  if(length(p)>.8)p*=.5;
  p+=drift(p*1.6+t*.05)*.0002;
  float d=sdf(p); vec3 g=slope(p,d); p-=g*d*pull;
  if(form==0)p+=cross(normalize(p+1e-6),g)*.0005+(home-p)*.0002;
  home=texture(S,v).xyz; if(form==1)home.y*=loud(round(home.x/.215)); p+=(home-p)*heal;
  vec4 c=view*model*vec4(p,1.); vec2 s=c.xy/c.w*.5+.5;
  vec3 flow=back*vec3(texture(V,s).xy,0.)*min(texture(D,s).r,5.)*.000022;
  p+=flow*min(1.,.05/max(length(flow),1e-6));
  o=vec4(p,1.);
}`;

const POINT_V = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D P,O; uniform mat4 view,model; uniform vec3 eye; uniform float px; uniform int side; out vec4 r; out float size;
void main(){ ivec2 c=ivec2(gl_VertexID%side,gl_VertexID/side); vec3 h=texelFetch(O,c,0).xyz*.5+.5;
  r=vec4(h,fract(h.x*91.7+h.y*37.3)); vec3 p=texelFetch(P,c,0).xyz*mix(1.,1.5,pow(r.y,150.));
  vec4 w=model*vec4(p,1.); float d=length(w.xyz-eye); size=smoothstep(3.,15.,d)*mix(.5,1.,r.z);
  gl_PointSize=80.*px*size/d; gl_Position=view*w; }`;
const POINT_F = `#version 300 es
precision highp float; in vec4 r; in float size; uniform float t,gain; out vec4 o;
float soft(float a,float b){ return b<.5?2.*a*b+a*a*(1.-2.*b):sqrt(a)*(2.*b-1.)+2.*a*(1.-b); }
float over(float a,float b){ return a<.5?2.*a*b:1.-2.*(1.-a)*(1.-b); }
void main(){
  vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.; float z=1.-dot(q,q); if(z<0.||size<.05)discard;
  vec3 c=mix(vec3(r.x*.2),vec3(.6,.45,1.),pow(r.z,100.)); c*=.5+(.4+sin(t*4.+r.y*20.))*pow(r.z,10.)*2.5; c=max(c,0.);
  float a=sin(t+r.z*20.)*.5+1.; vec3 n=vec3(q,sqrt(z)); float m=clamp(.12+.85*max(dot(n,normalize(vec3(sin(a)*.6,cos(a)*.7,.6))),0.),0.,1.);
  for(int i=0;i<3;i++){ c[i]=mix(c[i],soft(c[i],m),.8); c[i]=mix(c[i],over(c[i],m),.2); }
  o=vec4(c*gain,1.);
}`;

const mul = (a: number[], b: number[]) => {
  const out = new Array<number>(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return out;
};
const norm = (v: number[]) => { const l = Math.hypot(...v); return v.map((n) => n / l); };
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ramp = (v: number, a: number, b: number) => Math.min(Math.max(v / a, 0), 1) * b;

type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Pair = { read: Target; write: Target };

/** Returns null when the browser cannot run it; the page is complete without it. */
export function startAxon(canvas: HTMLCanvasElement, onReady: () => void): AxonApi | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const small = matchMedia("(pointer: coarse)").matches || innerWidth < 761;
  const side = small ? 256 : 512;

  const program = (vs: string, fs: string) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    const at = new Map<string, WebGLUniformLocation | null>();
    return { p, ok: gl.getProgramParameter(p, gl.LINK_STATUS) as boolean, u: (name: string) => (at.has(name) ? at.get(name)! : (at.set(name, gl.getUniformLocation(p, name)), at.get(name)!)) };
  };
  type Program = ReturnType<typeof program>;
  const [curl, vortex, diverge, fade, pressure, gradient, advect, splat, move, seed] = [CURL, VORTEX, DIVERGE, FADE, PRESSURE, GRADIENT, ADVECT, SPLAT, MOVE, SEED].map((f) => program(QUAD, f));
  const points = program(POINT_V, POINT_F);
  if (![curl, vortex, diverge, fade, pressure, gradient, advect, splat, move, seed, points].every((x) => x.ok)) return null;

  const texture = (w: number, h: number, internal: number, type: number, filter: number, data: Float32Array | null = null): Target => {
    const tex = gl.createTexture(), fb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, data);
    for (const [k, value] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const pair = (n: number): Pair => ({ read: texture(n, n, gl.RGBA16F, gl.HALF_FLOAT, gl.LINEAR), write: texture(n, n, gl.RGBA16F, gl.HALF_FLOAT, gl.LINEAR) });
  const swap = (p: Pair) => { [p.read, p.write] = [p.write, p.read]; };
  const velocity = pair(SIM), press = pair(SIM), dye = pair(DYE), [spin, div, blank] = [SIM, SIM, 1].map((n) => texture(n, n, gl.RGBA16F, gl.HALF_FLOAT, gl.LINEAR));

  const home = new Float32Array(side * side * 4).map(() => Math.random() * 2 - 1);
  const cloud = () => texture(side, side, gl.RGBA32F, gl.FLOAT, gl.NEAREST, home);
  const origin = cloud(), spot = cloud(), rest: Pair = { read: cloud(), write: cloud() }, pos: Pair = { read: cloud(), write: cloud() };

  const quad = gl.createVertexArray(), none = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.SCISSOR_TEST);

  const use = (p: Program, inputs: Record<string, Target>) => {
    gl.useProgram(p.p);
    Object.entries(inputs).forEach(([name, target], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, target.tex);
      gl.uniform1i(p.u(name), i);
    });
  };
  const fill = (target: Target, rows = target.h) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
    gl.viewport(0, 0, target.w, target.h);
    gl.scissor(0, 0, target.w, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let W = 1, H = 1, px = 1, rows = side;
  /** Size and place on the screen: the loop fills it, the other forms stand between the two columns. */
  let sizes = [1, 1], places = [0, 0], fit = 1, aside = 0, lift = 0;
  let form = 0, changed = 0, time = 0, view: number[] = [], model: number[] = [];
  const eye = [-1.17, 0, 6], turn = [...TURN[0]], back = new Float32Array(9);
  const mouse = { x: 0, y: 0, lx: 0, ly: 0, px: 0, py: 0, at: 0, live: false };

  const aim = (ease: number) => {
    const mx = mouse.live ? (mouse.x / W) * 2 - 1 : 0, my = mouse.live ? (mouse.y / H) * 2 - 1 : 0;
    eye[0] += (-1.17 - mx - eye[0]) * ease;
    eye[1] += (my * 2 - eye[1]) * ease;
    const other = form ? 1 : 0;
    fit += (sizes[other] - fit) * ease;
    aside += (places[other] - aside) * ease;
    turn.forEach((value, i) => { turn[i] = value + (TURN[form][i] - value) * ease; });
    const z = norm(eye), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan((FOV * Math.PI) / 360);
    const dot = (a: number[]) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    view = mul([(f * H) / W, 0, 0, 0, 0, f, 0, 0, -aside, -lift, -1.0002, -1, 0, 0, -0.2, 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]);
    const [a, b, c] = turn.map((d) => (d * Math.PI) / 180), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
    const m = [cb * cc, ca * sc + sa * cc * sb, sa * sc - ca * cc * sb, -cb * sc, ca * cc - sa * sc * sb, sa * cc + ca * sc * sb, sb, -sa * cb, ca * cb];
    const s = [5 * fit, 5 * fit, 6 * fit];
    model = [...m.slice(0, 3).map((n) => n * s[0]), 0, ...m.slice(3, 6).map((n) => n * s[1]), 0, ...m.slice(6).map((n) => n * s[2]), 0, (form ? 0 : 0.343) * fit, (form ? 0 : 0.16) * fit, -1, 1];
    // The push is measured on the screen, so turn it back into the form's own axes.
    const wide = [x, y, z];
    for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) back[col * 3 + row] = m[row * 3] * wide[col][0] + m[row * 3 + 1] * wide[col][1] + m[row * 3 + 2] * wide[col][2];
  };

  const stir = () => {
    const dx = mouse.x - mouse.lx, dy = mouse.y - mouse.ly, len = Math.hypot(dx, dy);
    mouse.lx = mouse.x;
    mouse.ly = mouse.y;
    if (len < 0.01) return;
    const now = performance.now(), nx = mouse.x / W, ny = 1 - mouse.y / H;
    if (now - mouse.at > 50) { mouse.px = nx; mouse.py = ny; }
    const force = ramp(len, 15, 10), radius = (ramp(len, 5, 60) * (small ? 0.8 : 0.6)) / 200;
    for (const [field, ink] of [[velocity, [dx * force, -dy * force, 1]], [dye, [1, 1, 1]]] as [Pair, number[]][]) {
      use(splat, { A: field.read });
      gl.uniform4f(splat.u("seg"), mouse.px, mouse.py, nx, ny);
      gl.uniform3f(splat.u("ink"), ink[0], ink[1], ink[2]);
      gl.uniform1f(splat.u("radius"), radius);
      gl.uniform1f(splat.u("aspect"), W / H);
      fill(field.write);
      swap(field);
    }
    mouse.px = nx;
    mouse.py = ny;
    mouse.at = now;
  };

  const flow = () => {
    use(curl, { A: velocity.read }); fill(spin);
    use(vortex, { A: velocity.read, B: spin }); fill(velocity.write); swap(velocity);
    use(diverge, { A: velocity.read }); fill(div);
    use(fade, { A: press.read }); gl.uniform1f(fade.u("k"), 0.95); fill(press.write); swap(press);
    for (let i = 0; i < 5; i++) { use(pressure, { A: press.read, B: div }); fill(press.write); swap(press); }
    use(gradient, { A: velocity.read, B: press.read }); fill(velocity.write); swap(velocity);
    for (const [field, keep, n] of [[velocity, 0.98, SIM], [dye, 0.97, DYE]] as [Pair, number, number][]) {
      use(advect, { A: velocity.read, B: field.read });
      gl.uniform1f(advect.u("k"), keep);
      gl.uniform1f(advect.u("texel"), 1 / n);
      fill(field.write);
      swap(field);
    }
  };

  const push = (cloud: Pair, shape: number, pull: number, heal: number, height: number) => {
    const alone = cloud === rest;
    use(move, { A: cloud.read, O: origin, S: shape ? spot : rest.read, V: velocity.read, D: alone ? blank : dye.read });
    gl.uniformMatrix4fv(move.u("view"), false, view);
    gl.uniformMatrix4fv(move.u("model"), false, model);
    gl.uniformMatrix3fv(move.u("back"), false, back);
    gl.uniform1f(move.u("t"), time);
    gl.uniform1f(move.u("pull"), pull);
    gl.uniform1f(move.u("heal"), heal);
    gl.uniform1i(move.u("form"), shape);
    fill(cloud.write, height);
    swap(cloud);
  };
  /** The loop has no fixed places, so a second cloud nobody can stir finds them: that is what a stirred one returns to. */
  let rested = 0;
  const settleLoop = (steps: number) => {
    gl.bindVertexArray(quad);
    for (; steps > 0 && rested < REST; steps--, rested++) push(rest, 0, 0.5, 0, side);
  };

  const step = () => {
    time += STEP;
    gl.bindVertexArray(quad);
    if (!still.matches) { stir(); flow(); }
    // A new form takes hold slowly, so the cloud is seen travelling to it.
    const pull = 0.012 + 0.488 * Math.min((time - changed) / 1.3, 1) ** 3;
    push(pos, form, pull, form || rested >= REST ? 0.004 + (form ? 0.075 : 0.05) * pull : 0, rows);
  };

  const draw = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.scissor(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(none);
    use(points, { P: pos.read, O: origin });
    gl.uniformMatrix4fv(points.u("view"), false, view);
    gl.uniformMatrix4fv(points.u("model"), false, model);
    gl.uniform3f(points.u("eye"), eye[0], eye[1], eye[2]);
    gl.uniform1f(points.u("px"), px * (small ? 1.05 : H / 900));
    gl.uniform1f(points.u("t"), time);
    gl.uniform1f(points.u("gain"), (small && form ? 0.6 : 1) * Math.min(side / rows, 1.8));
    gl.uniform1i(points.u("side"), side);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, side * rows);
    gl.disable(gl.BLEND);
  };

  /** Reduced motion: the form is simply there, with no travel and no camera. */
  const settle = () => {
    aim(1);
    settleLoop(REST);
    for (let i = 0; i < 130; i++) step();
    draw();
  };

  const resize = () => {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    px = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * px);
    canvas.height = Math.round(H * px);
    const narrow = W < 761;
    // Keep in step with the columns in axon.css.
    const left = 344, right = W > 1100 ? W - 470 : W - 344, free = narrow ? Math.min(W * 0.86, H * 0.46) : Math.max(Math.min(right - left - 30, H * 0.8), H * 0.42);
    const middle = narrow ? 0 : (left + right) / W - 1;
    sizes = [narrow ? Math.min(0.42, (W / H) * 0.78) : Math.min(0.86, (W / H) * 0.54), free / (H / 3.75) / 6.1];
    places = [middle * 0.6, middle];
    lift = narrow ? 0.4 : 0;
    if (still.matches) settle();
  };

  /** On a slow graphics chip, show fewer points instead of fewer frames. */
  let frames = 0, spent = 0;
  const pace = (dt: number) => {
    spent += dt;
    if (++frames < 40) return;
    if (spent / frames > 0.021 && rows > side / 4) rows = Math.round(rows * 0.7);
    frames = spent = 0;
  };

  let raf = 0, last = 0, owed = 0, dead = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    owed = Math.min(owed + dt, STEP * 2);
    if (rested < REST) settleLoop(3);
    else pace(dt);
    aim(1 - Math.pow(0.95, dt * 60));
    for (; owed >= STEP; owed -= STEP) step();
    draw();
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (dead || document.hidden) return;
    if (still.matches) return settle();
    last = performance.now();
    frames = spent = 0;
    raf = requestAnimationFrame(loop);
  };

  const point = (x: number, y: number, fresh: boolean) => {
    mouse.x = x;
    mouse.y = y;
    if (fresh || !mouse.live) { mouse.lx = x; mouse.ly = y; }
    mouse.live = true;
  };
  const stop = new AbortController(), on = { signal: stop.signal, passive: true };
  addEventListener("pointermove", (e) => e.pointerType === "mouse" && point(e.clientX, e.clientY, false), on);
  addEventListener("touchstart", (e) => point(e.touches[0].clientX, e.touches[0].clientY, true), on);
  addEventListener("touchmove", (e) => point(e.touches[0].clientX, e.touches[0].clientY, false), on);
  addEventListener("resize", resize, on);
  document.addEventListener("visibilitychange", run, on);
  still.addEventListener("change", run, on);
  canvas.addEventListener("webglcontextlost", () => { dead = true; cancelAnimationFrame(raf); canvas.style.opacity = "0"; }, on);

  resize();
  aim(1);
  run();
  onReady();

  return {
    form: (next) => {
      const i = FORMS.indexOf(next);
      if (i === form) return;
      form = i;
      changed = time;
      if (dead) return;
      gl.bindVertexArray(quad);
      use(seed, { O: origin });
      // The voice is spread at full height, then follows the sound.
      gl.uniform1f(seed.u("t"), 0);
      gl.uniform1i(seed.u("form"), i);
      fill(spot);
      if (still.matches && !dead) settle();
    },
    dispose: () => {
      dead = true;
      cancelAnimationFrame(raf);
      stop.abort();
      // React may mount the same canvas again in development, so free the memory but keep the context.
      for (const p of [velocity, press, dye, pos, rest]) for (const x of [p.read, p.write]) { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); }
      for (const x of [spin, div, blank, origin, spot]) { gl.deleteTexture(x.tex); gl.deleteFramebuffer(x.fb); }
    },
  };
}
