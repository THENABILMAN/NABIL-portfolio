/** The hero: layout, the unmask trail, the drift away from the cursor, and the opening. All positions are in a 1440 by 900 frame. */
export interface Piece { id: string; name: string; line: string; specs: string[]; href: string; action: string }
export interface HeroApi { dispose(): void; closeSpec(): void }

const W = 1440, H = 900, TOP = -28, BOX = 956;
/** The trail is painted small and stretched, which is what makes it soft. */
const TW = 360, TH = 239;
/** The figure is one drawing, exported twice at the same place: with the mask on, and without it. */
export const MASKED = "/hero/figure-masked.webp";
const UNMASKED = "/hero/figure-open.webp";
/** The same eyes, closed: a strip that is laid over the open ones for a blink. */
const BLINK = "/hero/eyes-closed.webp";

/** Where each piece of kit is on the figure. The first match wins. */
const HIT: [string, (x: number, y: number) => boolean][] = [
  ["visor", (x, y) => x > 565 && x < 845 && y > 318 && y < 420],
  ["mask", (x, y) => x > 574 && x < 836 && y >= 420 && y < 576],
  ["pins", (x, y) => Math.hypot(x - 908, y - 650) < 46],
  ["pendant", (x, y) => x > 654 && x < 754 && y > 735 && y < 880],
  ["jacket", (x, y) => y > 500 && Math.hypot((x - 700) / 540, (y - 930) / 370) < 1],
];

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}";
const FRAG = `precision highp float;
varying vec2 v;uniform sampler2D A,B,T,F;uniform float t,blink;uniform vec2 lean;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  // The head turns a little toward the cursor: the middle of the face moves most, the jacket not at all.
  vec2 k=(v-vec2(.4896,.466))/vec2(.16,.29);
  vec2 u=v-lean*vec2(.0062,.0058)*exp(-dot(k,k)*1.4);
  vec4 a=texture2D(A,u),b=texture2D(B,u);
  vec2 q=(u-vec2(.408691,.386765))/vec2(.161621,.066912);
  vec2 f=smoothstep(vec2(0.),vec2(.05,.12),q)*smoothstep(vec2(0.),vec2(.05,.12),1.-q);
  b.rgb=mix(b.rgb,texture2D(F,clamp(q,0.,1.)).rgb,blink*f.x*f.y);
  float nz=n(v*vec2(14.,9.3)+vec2(t*.35,-t*.2))*.55+n(v*vec2(34.,22.)-t*.5)*.45;
  float tr=texture2D(T,v).r+(nz-.5)*.16;
  float m=smoothstep(.40,.47,tr);
  vec2 ex=vec2(1.6/360.,0.),ey=vec2(0.,1.6/239.);
  float grad=length(vec2(texture2D(T,v+ex).r-texture2D(T,v-ex).r,texture2D(T,v+ey).r-texture2D(T,v-ey).r));
  float edge=smoothstep(.012,.07,grad); // the rim is only where the trail changes, never a flat fill
  float glow=edge*(1.-smoothstep(0.,.2,abs(tr-.43)));
  float line=edge*smoothstep(.405,.43,tr)*(1.-smoothstep(.43,.455,tr));
  vec4 c=mix(a,b,m);vec3 red=vec3(.878,.192,.247);
  c.rgb=mix(c.rgb,red,glow*.78);
  c.rgb=mix(c.rgb,vec3(1.,.86,.87),line*.9);
  c.rgb+=red*glow*glow*.25;
  gl_FragColor=vec4(c.rgb*c.a,c.a);
}`;

export function startHero(root: HTMLElement, word: string, pieces: Piece[], opening: boolean): HeroApi {
  const one = <T extends Element = HTMLElement>(s: string) => root.querySelector<T & HTMLElement>(s)!;
  const all = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wm = one(".wm"), model = one(".model"), cv = one<HTMLCanvasElement>(".model canvas"), loader = one(".loader");
  const card = one(".card"), hint = one(".hint"), tip = one(".tip"), spec = one(".spec");
  const off = new AbortController(), on = { signal: off.signal };
  let dead = false, L = { s: 1, fx: 0, fy: 0 }, scale = 1;
  const set = (k: string, v: string) => root.style.setProperty(k, v);

  /* ---------- layout ---------- */
  // The word is fitted by its ink, so it fills the same width whatever it says.
  let ink = { left: 0.05, width: 3.6 };
  const measure = () => {
    const c = document.createElement("canvas").getContext("2d")!, css = getComputedStyle(one(".band"));
    c.font = `${css.fontWeight} 200px ${css.fontFamily}`;
    if ("fontStretch" in c) (c as unknown as { fontStretch: string }).fontStretch = "expanded";
    if ("letterSpacing" in c) (c as unknown as { letterSpacing: string }).letterSpacing = "-2.4px";
    const m = c.measureText(word), w = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 200;
    if (w > 1) ink = { left: -m.actualBoundingBoxLeft / 200, width: w };
  };
  const layout = () => {
    const vw = root.clientWidth, vh = root.clientHeight, ar = vw / vh;
    const mode = ar < 1.05 ? "p" : vh < 560 ? "s" : "l";
    root.dataset.mode = mode;
    let s: number, fx: number, fy: number, k: number, col = 0, tags = true, rise = 0;
    if (mode === "l") {
      s = vw / W; fx = 0; fy = ar > W / H ? 0 : vh - H * s; k = Math.min(vw / W, vh / H);
    } else if (mode === "s") {
      s = vh / H; fx = vw * 0.64 - 700 * s; fy = 0; k = s;
      const w = Math.max(190, Math.min(330, fx + 300 * s - 32));
      set("--colw", w + "px"); col = 16 + w; tags = vw >= 700;
    } else {
      k = Math.min(1, vw / 900); set("--k", String(k));
      const h = card.offsetHeight; set("--hint-top", 74 + h + "px");
      // On a narrow screen the figure would hide the middle letters, so the word stands on the head instead of behind it.
      rise = (0.71 * Math.min(vw - 40, 1280)) / ink.width * 0.7;
      s = Math.min(vw / 420, (vh - (74 + h + hint.offsetHeight + 14) - rise) / (H - 70), (vw / 900) * 1.9);
      fx = vw / 2 - 705 * s; fy = vh - H * s; tags = vw >= 640;
    }
    root.classList.toggle("notags", !tags);
    const left = (col - fx) / s, right = (vw - fx) / s, pad = mode === "l" ? 0 : 20 / s;
    const from = mode === "l" ? 95 : left + pad, room = mode === "l" ? 1280 : right - left - 2 * pad;
    const size = Math.min(room, 1280) / ink.width, free = Math.max(0, room - 1280) / 2;
    set("--wmf", size + "px"); set("--wmx", from + free - ink.left * size + "px"); set("--wmy", (rise ? 70 - rise / s : 131) - 0.107 * size + "px");
    set("--clx", mode === "l" ? "0px" : -fx / s + "px"); set("--crx", mode === "l" ? "0px" : right - W + "px");
    set("--tagx", mode === "l" ? "0px" : Math.max(0, left + 16 / s - 255) + "px");
    set("--tf", Math.max(11, 11 / s) + "px"); set("--th", Math.max(21, 22 / s) + "px");
    set("--s", String(s)); set("--k", String(k)); set("--fx", fx + "px"); set("--fy", fy + "px");
    L = { s, fx, fy }; scale = k; resizeGL();
  };

  /* ---------- the unmask trail ---------- */
  let gl: WebGLRenderingContext | null = null, ready = false, uTime: WebGLUniformLocation | null = null, uBlink: WebGLUniformLocation | null = null, uLean: WebGLUniformLocation | null = null, trailTex: WebGLTexture | null = null;
  const paint = document.createElement("canvas"); paint.width = TW; paint.height = TH;
  const pen = paint.getContext("2d")!;
  const wipe = () => { pen.globalCompositeOperation = "source-over"; pen.fillStyle = "#000"; pen.fillRect(0, 0, TW, TH); };
  wipe();
  let tx = 0, ty = 0, cx = 0, cy = 0;
  const draw = () => {
    if (!gl || !ready) return;
    const now = performance.now(), beat = now % 5200;
    gl.uniform1f(uTime, (now / 1000) % 1000); gl.uniform2f(uLean, cx, cy);
    gl.uniform1f(uBlink, beat < 130 || (beat > 2300 && beat < 2430) || (beat > 2590 && beat < 2700) ? 1 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  function resizeGL() {
    if (!gl) return;
    const w = Math.min(2048, Math.round(W * L.s * Math.min(devicePixelRatio || 1, 2))), h = Math.round((w * BOX) / W);
    if (cv.width !== w) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); draw(); }
  }
  const upload = () => { gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, trailTex); gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, paint); };
  const initGL = (a: HTMLImageElement, b: HTMLImageElement, f: HTMLImageElement) => {
    try {
      const g = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!g) return;
      const program = g.createProgram()!;
      for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
        const o = g.createShader(type)!; g.shaderSource(o, src); g.compileShader(o);
        if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) ?? "shader");
        g.attachShader(program, o);
      }
      g.linkProgram(program); g.useProgram(program);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
      const at = g.getAttribLocation(program, "p"); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
      ([a, b, paint, f] as TexImageSource[]).forEach((src, i) => {
        const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t);
        for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
        g.uniform1i(g.getUniformLocation(program, "ABTF"[i]), i);
        if (i === 2) trailTex = t;
      });
      uTime = g.getUniformLocation(program, "t"); uBlink = g.getUniformLocation(program, "blink"); uLean = g.getUniformLocation(program, "lean"); g.clearColor(0, 0, 0, 0);
      gl = g; ready = true; resizeGL(); draw(); model.classList.add("gl");
      // If the graphics card drops the page, the plain picture comes back.
      cv.addEventListener("webglcontextlost", () => { ready = false; model.classList.remove("gl"); }, on);
    } catch (e) { console.warn(e); gl = null; }
  };
  let px: number | null = null, py = 0, energy = 0, running = false, last = 0;
  const dots: [number, number, number][] = [];
  const trail = (now: number) => {
    if (dead || !ready) { running = false; return; }
    const dt = Math.min(50, now - last); last = now;
    pen.fillStyle = `rgba(0,0,0,${(1 - Math.pow(0.05, dt / 850)).toFixed(4)})`; pen.fillRect(0, 0, TW, TH);
    pen.globalCompositeOperation = "lighter";
    for (const [x, y, r] of dots) {
      const g = pen.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.6, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
      pen.fillStyle = g; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill();
    }
    dots.length = 0; pen.globalCompositeOperation = "source-over";
    energy *= Math.pow(0.05, dt / 900);
    const more = energy > 0.004;
    if (!more) { wipe(); running = false; px = null; }
    upload(); draw();
    if (more) requestAnimationFrame(trail);
  };
  const touch = (clientX: number, clientY: number) => stroke(...toFrame(clientX, clientY));
  const stroke = (fx: number, fy: number) => {
    const x = (fx / W) * TW, y = ((fy - TOP) / BOX) * TH;
    if (px !== null && Math.hypot(x - px, y - py) > 70) px = null; // a jump starts a new trail
    if (px === null) dots.push([x, y, 26]);
    else {
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy), r = 24 + Math.min(1, d / 18) * 10, n = Math.max(1, Math.ceil(d / (r * 0.25)));
      for (let i = 1; i <= n; i++) dots.push([px + (dx * i) / n, py + (dy * i) / n, r]);
    }
    px = x; py = y; energy = 1;
    if (!running && ready) { running = true; last = performance.now(); requestAnimationFrame(trail); }
  };

  /** Once, after the opening: the mask lifts by itself, so it is clear that there is someone under it. */
  let touched = false;
  const greet = () => {
    const from = performance.now(), step = (now: number) => {
      const t = (now - from) / 1700;
      if (dead || touched || t >= 1) { if (!touched) rest(); px = null; return; }
      const a = t * Math.PI * 5; stroke(705 + Math.cos(a) * 78, 440 + Math.sin(a * 0.5) * 104);
      tx = Math.sin(t * Math.PI * 2) * 0.7; startDrift();
      requestAnimationFrame(step);
    };
    if (ready && !touched) requestAnimationFrame(step);
  };

  /* ---------- the kit ---------- */
  const toFrame = (cx: number, cy: number): [number, number] => { const b = root.getBoundingClientRect(); return [(cx - b.left - L.fx) / L.s, (cy - b.top - L.fy) / L.s]; };
  const hit = (cx: number, cy: number) => { const [x, y] = toFrame(cx, cy), id = HIT.find(([, test]) => test(x, y))?.[0]; return pieces.find((p) => p.id === id) ?? null; };
  let current: Piece | null = null;
  const closeSpec = () => { spec.classList.remove("on"); spec.inert = true; };
  const openSpec = (p: Piece, cx: number, cy: number) => {
    one(".spec h2").textContent = p.name; one(".spec p").textContent = p.line;
    one(".spec ul").replaceChildren(...p.specs.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
    const a = one<HTMLAnchorElement>(".spec a"); a.href = p.href; a.textContent = p.action;
    spec.classList.add("on"); spec.inert = false; tip.classList.remove("on");
    const w = spec.offsetWidth, h = spec.offsetHeight, small = innerWidth < 640;
    spec.style.left = (small ? (innerWidth - w) / 2 : Math.min(Math.max(8, cx + 20), innerWidth - w - 8)) + "px";
    spec.style.top = (small ? Math.max(8, innerHeight - h - 16) : Math.min(Math.max(8, cy - h / 2), innerHeight - h - 8)) + "px";
  };
  closeSpec();

  /* ---------- everything but the figure drifts away from the cursor ---------- */
  const layers = ([[".tex", 8, 1], [".chev", 24, 0], [".wm", 14, 0], [".glass", 9, 0], [".deco", 18, 0], [".tags", 20, 0], [".card", 7, 1], [".hint", 7, 1]] as const).map(([s, d, hud]) => ({ els: all(s), d, hud }));
  let drifting = false, driftAt = 0;
  const drift = (now: number) => {
    if (dead) return;
    const dt = Math.min(64, now - driftAt), a = 1 - Math.exp(-dt / 220); driftAt = now;
    cx += (tx - cx) * a; cy += (ty - cy) * a;
    for (const l of layers) { const m = l.d * (l.hud ? scale : 1); for (const el of l.els) el.style.translate = `${(-cx * m).toFixed(2)}px ${(-cy * m * 0.7).toFixed(2)}px`; }
    if (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) requestAnimationFrame(drift); else drifting = false;
  };
  const startDrift = () => { if (!drifting && !reduce) { drifting = true; driftAt = performance.now(); requestAnimationFrame(drift); } };
  const lean = (x: number, y: number) => {
    if (reduce) return;
    const c = (v: number) => Math.max(-1, Math.min(1, v)), b = root.getBoundingClientRect();
    tx = c(((x - b.left) / b.width - 0.5) * 2); ty = c(((y - b.top) / b.height - 0.5) * 2);
    startDrift();
  };
  const rest = () => { tx = ty = 0; startDrift(); };

  let down = false;
  const inert = (e: Event) => (e.target as Element).closest("a,button,.spec,.card");
  root.addEventListener("pointermove", (e) => {
    const mouse = e.pointerType === "mouse"; touched = true;
    if (mouse || down) { if (!reduce) touch(e.clientX, e.clientY); lean(e.clientX, e.clientY); }
    if (!mouse) return;
    const p = inert(e) ? null : hit(e.clientX, e.clientY);
    if (p !== current) { current = p; if (p) one(".tip b").textContent = p.name; }
    tip.classList.toggle("on", !!p && !spec.classList.contains("on"));
    root.style.cursor = p ? "pointer" : "";
    if (p) {
      const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 18, y = e.clientY + 16;
      if (x + w > innerWidth - 8) x = e.clientX - w - 14;
      if (y + h > innerHeight - 8) y = e.clientY - h - 12;
      tip.style.transform = `translate(${x}px,${y}px)`;
    }
  }, on);
  root.addEventListener("pointerdown", (e) => { down = true; touched = true; if (e.pointerType !== "mouse" && !reduce) { px = null; touch(e.clientX, e.clientY); } }, on);
  const up = (e: PointerEvent) => { down = false; if (e.pointerType !== "mouse") rest(); };
  addEventListener("pointerup", up, on); addEventListener("pointercancel", up, on);
  root.addEventListener("pointerleave", () => { current = null; tip.classList.remove("on"); rest(); }, on);
  root.addEventListener("click", (e) => { if (inert(e)) return; const p = hit(e.clientX, e.clientY); if (p) openSpec(p, e.clientX, e.clientY); else closeSpec(); }, on);
  one(".spec button").addEventListener("click", closeSpec, on);
  addEventListener("keydown", (e) => e.key === "Escape" && closeSpec(), on);
  addEventListener("scroll", () => { tip.classList.remove("on"); closeSpec(); }, { ...on, passive: true });
  const seen = new ResizeObserver(layout); seen.observe(root); seen.observe(card);

  /* ---------- the opening ---------- */
  const dropSlices = () => all(".slice").forEach((b) => b.remove());
  const finish = () => { root.classList.add("done"); dropSlices(); loader.remove(); };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const picture = (src: string) => new Promise<HTMLImageElement | null>((r) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const run = async () => {
    const band = getComputedStyle(one(".band")), pixel = getComputedStyle(one(".loader .word")).fontFamily;
    const fonts = Promise.all([document.fonts.load(`900 100px ${band.fontFamily}`), document.fonts.load(`40px ${pixel}`)]).catch(() => {});
    const pictures = reduce ? null : Promise.all([picture(MASKED), picture(UNMASKED), picture(BLINK)]);
    if (reduce || !opening) {
      finish(); await fonts; if (dead) return; measure(); layout();
      const got = await pictures; if (!dead && got?.[0] && got[1] && got[2]) initGL(got[0], got[1], got[2]);
      return;
    }
    const failsafe = setTimeout(finish, 5000), bar = one(".loader .bar"), name = one(".loader .word"), letters = [...name.children] as HTMLElement[];
    letters.forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.2, offset: 0.5 }, { opacity: 1 }], { duration: 200, delay: 40 + i * 70, fill: "forwards", easing: "steps(4,end)" }));
    letters[0].animate([{ transform: "none" }, { transform: "translate(-6px,-4px)" }, { transform: "none" }], { duration: 120, delay: 300, easing: "steps(2,end)" });
    bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(.8)" }], { duration: 420, fill: "forwards", easing: "cubic-bezier(.3,.6,.3,1)" });
    const [got] = await Promise.all([pictures!, fonts, wait(420)]);
    if (dead) return clearTimeout(failsafe);
    measure(); layout(); if (got[0] && got[1] && got[2]) initGL(got[0], got[1], got[2]);
    if (root.classList.contains("done")) return; // too slow: the page is already showing
    bar.animate([{ transform: "scaleX(.8)" }, { transform: "scaleX(1)" }], { duration: 90, fill: "forwards" });
    await wait(90); clearTimeout(failsafe);
    if (dead || root.classList.contains("done")) return;
    name.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 60, fill: "forwards" }); bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 80, fill: "forwards" });
    all(".strip").forEach((s, i) => s.animate([{ transform: "none" }, { transform: `translateX(${i % 2 ? "" : "-"}104%)` }], { duration: 260, delay: Math.random() * 170, fill: "forwards", easing: "cubic-bezier(.7,0,.3,1)" }));
    one(".band").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: 440, fill: "backwards" });
    all(".slice").forEach((b, i) => {
      const o = (i % 2 ? 1 : -1) * (40 + Math.random() * 90); b.style.visibility = "visible";
      b.animate([{ transform: `translateX(${o}px)`, opacity: 0 }, { transform: `translateX(${-o * 0.25}px)`, opacity: 1, offset: 0.6 }, { transform: "none", opacity: 1 }], { duration: 360, delay: 60 + Math.random() * 20 * i, fill: "backwards", easing: "steps(5,end)" });
    });
    setTimeout(dropSlices, 520);
    model.animate([{ opacity: 0, filter: "brightness(1.9) contrast(.6)" }, { opacity: 1, filter: "brightness(1) contrast(1)" }], { duration: 420, delay: 120, fill: "backwards", easing: "cubic-bezier(.2,.7,.2,1)" });
    const slide = { duration: 520, fill: "backwards" as const, easing: "cubic-bezier(.2,.8,.2,1)" };
    one(".chev-l").animate([{ translate: "-420px 0" }, { translate: "0 0" }], { ...slide, delay: 180 });
    one(".chev-r").animate([{ translate: "420px 0" }, { translate: "0 0" }], { ...slide, delay: 240 });
    root.classList.add("done");
    let i = 0;
    const settle = (el: Element | null, y: number) => el?.animate([{ opacity: 0, ...(y && { translate: `0 ${y}px` }) }, { opacity: 1, ...(y && { translate: "0 0" }) }], { duration: 900, delay: 360 + i++ * 55, fill: "backwards", easing: "cubic-bezier(.16,.84,.24,1)" });
    settle(document.querySelector(".logo"), 8); settle(document.querySelector(".nav-pill"), 0);
    for (const s of [".deco", ".g1", ".g2", ".tag", ".brk", ".card", ".hint"]) all(s).forEach((el) => settle(el, s === ".card" || s === ".hint" ? 14 : 8));
    setTimeout(() => loader.remove(), 700); setTimeout(greet, 1300);
  };
  layout(); void run();
  return { closeSpec, dispose: () => { dead = true; off.abort(); seen.disconnect(); gl?.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
