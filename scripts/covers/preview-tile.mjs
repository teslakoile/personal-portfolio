#!/usr/bin/env node
// Shows a drafted cover as the site will: the captured pieces on a ground, at
// the tile sizes the site uses, with the site's corner radius and shadow
// (.coverStack in app/_brand/sections/sections.module.css), saved at 2x.
//   node scripts/covers/preview-tile.mjs <name> [--ground <bg webp>] [--dir output/covers/drafts]
// Reads <dir>/r-<name>-4x.png and r-<name>-n-4x.png (from capture.mjs) and the
// ground (default <dir>/bg-<name>.webp, else public/projects/covers/bg-<name>.webp).
// Writes <dir>/tile-<name>.png: a wide tile (467 by 292, two across), a narrow
// tile (303 by 189, three across on the landing page), and a phone tile (348 by 217).
// Add --flat when the piece has transparent gaps (no rounded corners, drop shadow).
import { existsSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const flag = (k) => { const i = args.indexOf(k); if (i >= 0) { args.splice(i, 1); return true; } return false; };
const dir = opt("--dir", "output/covers/drafts");
const flat = flag("--flat");
const name = args[0];
if (!name) { console.error("usage: preview-tile.mjs <name> [--ground file] [--dir dir] [--flat]"); process.exit(1); }
const local = path.resolve(dir, `bg-${name}.webp`);
const ground = path.resolve(opt("--ground", existsSync(local) ? local : `public/projects/covers/bg-${name}.webp`));
const url = (f) => pathToFileURL(path.resolve(f)).href;
const wide = path.resolve(dir, `r-${name}-4x.png`);
const narrow = path.resolve(dir, `r-${name}-n-4x.png`);
for (const f of [wide, narrow, ground]) if (!existsSync(f)) { console.error(`missing ${f}`); process.exit(1); }

const tile = (w, h, src, share) => `
  <figure><div class="t" style="width:${w}px;height:${h}px;background-image:url(${url(ground)})">
    <img src="${url(src)}" style="height:${Math.round(h * share)}px">
  </div><figcaption>${w} by ${h}</figcaption></figure>`;
const html = `<!doctype html><style>
  body { margin: 0; padding: 24px; display: flex; gap: 24px; align-items: flex-start; background: #faf9f7; font: 12px system-ui; color: #6b6660; }
  figure { margin: 0; } figcaption { margin-top: 6px; }
  .t { container-type: size; display: grid; place-items: center; background-size: cover; background-position: center; overflow: hidden; }
  .t img { display: block; width: auto; ${flat
    ? "filter: drop-shadow(0 0.24cqh 0.48cqh rgb(28 25 23 / 0.1)) drop-shadow(0 2.08cqh 2.4cqh rgb(28 25 23 / 0.2));"
    : "border-radius: 2.56cqh; box-shadow: 0 0.24cqh 0.64cqh rgb(28 25 23 / 0.1), 0 2.88cqh 5.12cqh -2.24cqh rgb(28 25 23 / 0.34);"} }
</style>${tile(467, 292, wide, 0.73)}${tile(303, 189, narrow, 0.76)}${tile(348, 217, narrow, 0.76)}`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1250, height: 360 }, deviceScaleFactor: 2 });
// a file page, so it may load the local images
const page = path.resolve(dir, `.tile-${name}.html`);
writeFileSync(page, html);
await p.goto(pathToFileURL(page).href, { waitUntil: "load" });
const out = path.resolve(dir, `tile-${name}.png`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
rmSync(page);
console.log(out);
