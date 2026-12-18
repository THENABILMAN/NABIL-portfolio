/**
 * Renders public/chrome/*.webp (the still posters) from src/lib/chrome. Run it after changing the shader:
 *
 *   npm install --no-save playwright-core
 *   node scripts/render-chrome.mjs
 *
 * Needs Google Chrome with a real GPU.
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

const PAGE = `<!doctype html><meta charset="utf-8">`;
const FILES = { "/shader.js": compile("shader.ts"), "/renderer.js": compile("renderer.ts") };

const server = createServer((request, response) => {
  const script = FILES[request.url];
  response.setHeader("content-type", script ? "text/javascript" : "text/html");
  response.end(script ?? PAGE);
}).listen(0, "127.0.0.1");
await new Promise((ready) => server.once("listening", ready));

const browser = await chromium.launch({ channel: "chrome", args: ["--disable-gpu-watchdog"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(String(error)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const object of ["orbit", "helix", "usb", "voice"]) {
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
