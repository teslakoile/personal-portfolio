#!/usr/bin/env node
// Renders a cover film from scripts/covers/scenes/<name>.html: the page draws
// the whole 304 x 190 tile and exposes window.frame(t) and window.T. Each
// frame is set by time and screenshotted at 3x, so a render is the same on
// every run, then encoded as a looping H.264 MP4.
//   node scripts/covers/scene.mjs zervo [--fps 30] [--sheet]
//   writes public/projects/covers/f-<name>.mp4; frames in output/covers/scenes/<name>/
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const name = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FPS = Number(opt("--fps", 30));
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const dir = path.join(root, "output/covers/scenes", name);
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 304, height: 190 }, deviceScaleFactor: 3 });
await pg.goto(pathToFileURL(path.join(here, "scenes", `${name}.html`)).href);
await pg.evaluate(() => document.fonts.ready);
await pg.waitForTimeout(300);
const T = await pg.evaluate(() => window.T);
const N = Math.round(T * FPS);
for (let f = 0; f < N; f++) {
  await pg.evaluate((t) => window.frame(t), f / FPS);
  await pg.screenshot({ path: path.join(dir, `${String(f).padStart(4, "0")}.png`), clip: { x: 0, y: 0, width: 304, height: 190 } });
}
await b.close();
const mp4 = path.join(root, `public/projects/covers/f-${name}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%04d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4]);
if (args.includes("--sheet")) {
  const step = Math.max(1, Math.round(N / 16));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(dir, "%04d.png"), "-vf", `select='not(mod(n\\,${step}))',scale=456:-1,tile=4x4`, "-frames:v", "1", path.join(dir, "..", `${name}-sheet.png`)]);
}
console.log(`${name}: ${N} frames, ${T}s -> ${path.relative(root, mp4)}`);
