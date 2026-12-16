import { fragment, SCENES, VERTEX, type ChromeObject } from "./shader";

export interface Pose {
  /** Extra rotation on top of the rest pose, in radians. */
  yaw: number;
  pitch: number;
  /** 0 to 1: how far droplets drift or bars move. */
  amp: number;
  /** 0 to 1: ripple on the surface. */
  ripple: number;
  time: number;
}

export const REST: Pose = { yaw: 0, pitch: 0, amp: 0, ripple: 0, time: 0 };

type Program = { handle: WebGLProgram; uniforms: Record<string, WebGLUniformLocation | null> };

/** One WebGL context draws every object; each component copies its picture into a 2D canvas. */
export class ChromeRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private programs = new Map<ChromeObject, Promise<Program>>();
  private glyph?: Promise<void>;
  lost = false;

  constructor(preserveDrawingBuffer = false) {
    this.canvas = document.createElement("canvas");
    const gl = this.canvas.getContext("webgl2", { antialias: false, depth: false, preserveDrawingBuffer });
    if (!gl) throw new Error("WebGL2 is not available");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    if (!preserveDrawingBuffer && /swiftshader|llvmpipe|software|basic render/i.test(name)) {
      throw new Error("No graphics hardware");
    }
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", () => (this.lost = true));
  }

  load(object: ChromeObject): Promise<Program> {
    let program = this.programs.get(object);
    if (!program) {
      program = this.compile(object);
      this.programs.set(object, program);
    }
    return program;
  }

  private async compile(object: ChromeObject): Promise<Program> {
    const gl = this.gl;
    if (object === "glyph") await (this.glyph ??= this.loadGlyph());
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const handle = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment(object)]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
    }
    gl.linkProgram(handle);
    // Reading the link status blocks the page, so wait until the driver says it is done.
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) {
      await new Promise((done) => setTimeout(done, 30));
    }
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const log = gl.getAttachedShaders(handle)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
      throw new Error(`Chrome shader failed: ${log || gl.getProgramInfoLog(handle)}`);
    }
    const uniforms = Object.fromEntries(
      ["R", "J", "Rot", "S", "V", "T", "Amp", "Rip"].map((name) => [name, gl.getUniformLocation(handle, name)])
    );
    return { handle, uniforms };
  }

  /** The letter ন as a 160 x 160 half-float distance field, written by scripts/render-chrome.mjs. */
  private async loadGlyph(): Promise<void> {
    const response = await fetch("/chrome/glyph.bin");
    if (!response.ok) throw new Error("The glyph is missing");
    const data = new Uint16Array(await response.arrayBuffer());
    const size = Math.sqrt(data.length);
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, size, size, 0, gl.RED, gl.HALF_FLOAT, data);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
  }

  /** Draws into the lower-left corner of the shared canvas. Copy it out in the same task. */
  draw(object: ChromeObject, program: Program, width: number, height: number, pose: Pose, jitter = [0, 0]): void {
    const gl = this.gl;
    if (this.canvas.width < width) this.canvas.width = width;
    if (this.canvas.height < height) this.canvas.height = height;
    const u = program.uniforms;
    gl.viewport(0, 0, width, height);
    gl.useProgram(program.handle);
    gl.uniform2f(u.R, width, height);
    gl.uniform2f(u.J, jitter[0], jitter[1]);
    gl.uniform2f(u.Rot, pose.yaw, pose.pitch);
    gl.uniform3f(u.V, ...SCENES[object].view);
    gl.uniform1f(u.T, pose.time);
    gl.uniform1f(u.Amp, pose.amp);
    gl.uniform1f(u.Rip, pose.ripple);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Averages many slightly shifted frames. Used only to make the posters. */
  async poster(object: ChromeObject, scale: number, samples: number): Promise<HTMLCanvasElement> {
    const program = await this.load(object);
    const gl = this.gl;
    const width = SCENES[object].width * scale;
    const height = SCENES[object].height * scale;
    const sum = new Float32Array(width * height * 4);
    const pixels = new Uint8Array(width * height * 4);
    for (let i = 0; i < samples * samples; i++) {
      const jitter = [((i % samples) + 0.5) / samples - 0.5, (Math.floor(i / samples) + 0.5) / samples - 0.5];
      this.draw(object, program, width, height, REST, jitter);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      for (let k = 0; k < sum.length; k++) sum[k] += pixels[k];
    }
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const image = new ImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = (y * width + x) * 4;
        const to = ((height - 1 - y) * width + x) * 4;
        const alpha = sum[from + 3];
        for (let c = 0; c < 3; c++) image.data[to + c] = alpha ? (sum[from + c] / alpha) * 255 : 0;
        image.data[to + 3] = alpha / (samples * samples);
      }
    }
    out.getContext("2d")!.putImageData(image, 0, 0);
    return out;
  }
}

let shared: ChromeRenderer | null = null;

export function getRenderer(): ChromeRenderer {
  if (!shared || shared.lost) shared = new ChromeRenderer();
  return shared;
}
