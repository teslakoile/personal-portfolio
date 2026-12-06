#!/usr/bin/env node
// Pointer speed check for a cover film (.claude/skills/cover-film/SKILL.md):
// samples the pointer at 240 Hz and lists every move with its distance,
// duration, and peak speed, flagging moves that read as a jump.
//   node scripts/covers/pointer-speed.mjs <name>
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium } from "playwright";

const name = process.argv[2];
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 304, height: 190 } });
await pg.goto(pathToFileURL(path.join(here, "scenes", `${name}.html`)).href);
await pg.evaluate(() => document.fonts.ready);
const pts = await pg.evaluate(() => {
  const out = [];
  for (let i = 0; i <= window.T * 240; i++) {
    const t = i / 240;
    window.frame(t);
    const m = getComputedStyle(document.querySelector("#ptr")).transform.match(/matrix\(([^)]+)\)/);
    const v = m ? m[1].split(",").map(Number) : [1, 0, 0, 1, 0, 0];
    out.push([t, v[4], v[5]]);
  }
  return out;
});
await b.close();

// split into moves: runs where the pointer is moving
const MAX = 800; // px/s at peak; above this, a 30 fps frame jumps about 27 px or more
let move = null;
const moves = [];
for (let i = 1; i < pts.length; i++) {
  const [t, x, y] = pts[i], [, px, py] = pts[i - 1];
  const v = Math.hypot(x - px, y - py) * 240;
  if (v > 5) {
    if (!move) move = { a: pts[i - 1][0], from: [px, py], peak: 0, dist: 0 };
    move.peak = Math.max(move.peak, v);
    move.dist += Math.hypot(x - px, y - py);
    move.b = t; move.to = [x, y];
  } else if (move) { moves.push(move); move = null; }
}
if (move) moves.push(move);
let bad = 0;
for (const m of moves) {
  const flag = m.peak > MAX ? "  <- too fast" : "";
  if (flag) bad++;
  console.log(`${m.a.toFixed(2)}-${m.b.toFixed(2)}s  ${Math.round(m.dist)}px in ${(m.b - m.a).toFixed(2)}s  peak ${Math.round(m.peak)} px/s${flag}`);
}
console.log(bad ? `${bad} moves faster than ${MAX} px/s` : `all moves under ${MAX} px/s`);
