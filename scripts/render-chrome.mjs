/**
 * Renders public/chrome/*.webp (the still posters) and glyph.bin (the letter ন as a distance field)
 * from src/lib/chrome. Run it after changing the shader:
 *
 *   npm install --no-save playwright-core
 *   node scripts/render-chrome.mjs
 *
 * Needs Google Chrome with a real GPU, and downloads the Anek Bangla font from Google Fonts.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import ts from "typescript";

const require = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url);
const { chromium } = require("playwright-core");

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public", "chrome");
const compile = (file) =>
  ts
    .transpileModule(readFileSync(path.join(root, "src/lib/chrome", file), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    .outputText.replace('"./shader"', '"/shader.js"');

const PAGE = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@800&text=%E0%A6%A8">`;
const FILES = { "/shader.js": compile("shader.ts"), "/renderer.js": compile("renderer.ts") };

const server = createServer((request, response) => {
  if (request.url === "/chrome/glyph.bin") return response.end(readFileSync(path.join(out, "glyph.bin")));
  const script = FILES[request.url];
  response.setHeader("content-type", script ? "text/javascript" : "text/html");
  response.end(script ?? PAGE);
}).listen(0, "127.0.0.1");
await new Promise((ready) => server.once("listening", ready));

/** Runs in the browser, which shapes the letter with its own text engine. */
async function glyphField() {
  const N = 512;
  const SIZE = 160;
  await document.fonts.load('800 470px "Anek Bangla"', "ন");
  if (!document.fonts.check('800 470px "Anek Bangla"', "ন")) throw new Error("Anek Bangla did not load");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const g = canvas.getContext("2d");
  g.fillStyle = "#fff";
  g.font = '800 470px "Anek Bangla"';
  g.textAlign = "center";
  const m = g.measureText("ন");
  g.fillText(
    "ন",
    N / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
    N / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
  );
  const alpha = g.getImageData(0, 0, N, N).data;

  // Exact distance transform (Felzenszwalb and Huttenlocher), one axis at a time.
  const line = (src) => {
    const d = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1);
    let k = 0;
    z[0] = -1e9;
    z[1] = 1e9;
    for (let q = 1; q < N; q++) {
      let s;
      do {
        const r = v[k];
        s = (src[q] + q * q - src[r] - r * r) / (2 * q - 2 * r);
      } while (s <= z[k] && --k > -1);
      v[++k] = q;
      z[k] = s;
      z[k + 1] = 1e9;
    }
    k = 0;
    for (let q = 0; q < N; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) ** 2 + src[v[k]];
    }
    return d;
  };
  const distance = (inside) => {
    const f = new Float64Array(N * N);
    for (let i = 0; i < N * N; i++) f[i] = alpha[i * 4 + 3] > 127 === inside ? 0 : 1e9;
    for (let x = 0; x < N; x++) {
      const d = line(Float64Array.from({ length: N }, (_, y) => f[y * N + x]));
      for (let y = 0; y < N; y++) f[y * N + x] = d[y];
    }
    for (let y = 0; y < N; y++) f.set(line(f.slice(y * N, y * N + N)), y * N);
    return f;
  };
  const outside = distance(true), inside = distance(false);
  let field = Float32Array.from(outside, (d, i) => (Math.sqrt(d) - Math.sqrt(inside[i])) / N);

  // Blur a little so the bevel has no ridges for the chrome to reflect.
  const at = (n) => Math.min(N - 1, Math.max(0, n));
  for (let pass = 0; pass < 7; pass++) {
    const next = new Float32Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let sum = 0;
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) sum += field[at(y + j) * N + at(x + i)];
        next[y * N + x] = sum / 25;
      }
    field = next;
  }

  const half = (value) => {
    const bits = new Uint32Array(new Float32Array([value]).buffer)[0];
    const exponent = ((bits >> 23) & 255) - 112;
    if (exponent <= 0) return 0;
    return ((bits >> 16) & 0x8000) | (((exponent << 10) | ((bits >> 13) & 1023)) + ((bits >> 12) & 1));
  };
  const small = [];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const u = ((x + 0.5) / SIZE) * N - 0.5, v = ((y + 0.5) / SIZE) * N - 0.5;
      const X = Math.floor(u), Y = Math.floor(v), a = u - X, b = v - Y;
      const p = (i, j) => field[at(Y + j) * N + at(X + i)];
      small.push(half((p(0, 0) * (1 - a) + p(1, 0) * a) * (1 - b) + (p(0, 1) * (1 - a) + p(1, 1) * a) * b));
    }
  return small;
}

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu-watchdog"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const glyph = Uint16Array.from(await page.evaluate(glyphField));
  writeFileSync(path.join(out, "glyph.bin"), Buffer.from(glyph.buffer));

  for (const object of ["glyph", "cross", "usb", "wave", "voice"]) {
    const url = await page.evaluate(async (name) => {
      const { ChromeRenderer } = await import("/renderer.js");
      window.renderer ??= new ChromeRenderer(true);
      const canvas = await window.renderer.poster(name, 1.5, 4);
      return canvas.toDataURL("image/webp", 0.86);
    }, object);
    const file = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(path.join(out, `${object}.webp`), file);
    console.log(`${object}.webp ${Math.round(file.length / 1024)} KB`);
  }
} finally {
  await browser.close();
  server.close();
}
