/**
 * Renders public/observatory/*.webp (the layers of the hero scene) from scripts/observatory.glsl and
 * src/lib/observatory.ts. Run it after changing either:
 *
 *   npm install --no-save playwright-core
 *   node scripts/render-observatory.mjs            (add a shape name, "sky" or "star" to draw only that)
 *
 * Needs Google Chrome with a real GPU. Takes a few minutes.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import sharp from "sharp";
import ts from "typescript";

const require = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url);
const { chromium } = require("playwright-core");

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public", "observatory");
mkdirSync(out, { recursive: true });
const shader = readFileSync(path.join(root, "scripts/observatory.glsl"), "utf8");
const numbers = ts.transpileModule(readFileSync(path.join(root, "src/lib/observatory.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { SHAPES, STAR } = await import(`data:text/javascript,${encodeURIComponent(numbers)}`);

const only = process.argv.slice(2);
const jobs = [
  { name: "sky-wide", group: "sky", mode: 0, width: 2400, height: 1500, star: [0.84, 0.2], base: [0, 0], unit: 1, samples: 2, widths: [2400], quality: 72 },
  { name: "sky-tall", group: "sky", mode: 0, width: 1080, height: 2000, star: [0.84, 0.12], base: [0, 0], unit: 1, samples: 2, widths: [1080], quality: 68 },
  { name: "star", group: "star", mode: 2, width: 1000, height: 1000, star: [0.5, 0.5], base: [0, 0], unit: 460, samples: 2, widths: [1000], quality: 82 },
  ...SHAPES.map((shape) => {
    const width = Math.max(...shape.widths), vw = width / 100, height = Math.round(shape.height * vw);
    return {
      name: shape.name, group: shape.name, mode: 1, width, height, samples: 4, widths: shape.widths, quality: 80,
      star: [STAR.x / 100, (STAR.y * vw) / height], base: [shape.x * vw, shape.y * vw], unit: shape.unit * vw,
    };
  }),
  // The telescope's tube on its own, the same size as its scene, so the page can tilt it.
  ...SHAPES.map((shape) => {
    const width = Math.max(...shape.widths), vw = width / 100, height = Math.round(shape.height * vw);
    return {
      name: `${shape.name}-scope`, group: shape.name, mode: 3, width, height, samples: 4, widths: shape.widths, quality: 82,
      star: [STAR.x / 100, (STAR.y * vw) / height], base: [shape.x * vw, shape.y * vw], unit: shape.unit * vw,
    };
  }),
].filter((job) => !only.length || only.includes(job.group));

/** Runs in the browser. Draws in tiles, so no single draw call holds the GPU for long. */
async function draw({ shader, mode, width, height, star, base, unit, samples }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
  const program = gl.createProgram();
  const vertex = "#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}";
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, shader]]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  gl.viewport(0, 0, width, height);
  gl.uniform2f(at("R"), width, height);
  gl.uniform2f(at("C"), ...base);
  gl.uniform1f(at("U"), unit);
  gl.uniform2f(at("Star"), star[0] * width, star[1] * height);
  gl.uniform1i(at("Mode"), mode);
  gl.enable(gl.SCISSOR_TEST);

  const sum = new Float32Array(width * height * 4);
  const pixels = new Uint8Array(width * height * 4);
  for (let i = 0; i < samples * samples; i++) {
    gl.uniform2f(at("J"), ((i % samples) + 0.5) / samples - 0.5, (Math.floor(i / samples) + 0.5) / samples - 0.5);
    for (let y = 0; y < height; y += 128)
      for (let x = 0; x < width; x += 128) {
        gl.scissor(x, y, 128, 128);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.finish();
      }
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    for (let k = 0; k < sum.length; k += 4) {
      const alpha = pixels[k + 3];
      for (let c = 0; c < 3; c++) sum[k + c] += pixels[k + c] * alpha;
      sum[k + 3] += alpha;
    }
  }
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4, to = ((height - 1 - y) * width + x) * 4, alpha = sum[from + 3];
      if (alpha) for (let c = 0; c < 3; c++) image.data[to + c] = sum[from + c] / alpha;
      image.data[to + 3] = alpha / (samples * samples);
    }
  canvas.getContext("webgl2").getExtension("WEBGL_lose_context")?.loseContext();
  const flat = document.createElement("canvas");
  flat.width = width;
  flat.height = height;
  flat.getContext("2d").putImageData(image, 0, 0);
  return flat.toDataURL("image/png");
}

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu-watchdog"] });
try {
  for (const job of jobs) {
    const page = await browser.newPage();
    const url = await page.evaluate(draw, { ...job, shader });
    await page.close();
    const png = Buffer.from(url.split(",")[1], "base64");
    for (const width of job.widths) {
      const file = job.mode === 1 || job.mode === 3 ? `${job.name}-${width}.webp` : `${job.name}.webp`;
      const info = await sharp(png).resize({ width }).webp({ quality: job.quality, alphaQuality: 90, effort: 6 }).toFile(path.join(out, file));
      console.log(`${file} ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
    }
  }
} finally {
  await browser.close();
}
