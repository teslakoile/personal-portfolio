#!/usr/bin/env node
/**
 * Real-time frames of an interaction, for checking motion one frame at a
 * time. It clicks (or hovers) an element, records the page with Chrome's
 * screencast at the display rate (about 60 frames a second, about 16 ms
 * apart), and writes a contact sheet of one region with each frame's time
 * since the click.
 *
 *   npm run frames -- / --click "footer [data-card] a" --watch "footer [data-card] svg"
 *   npm run frames -- / --click "#cta" --ms 1600 --from -40
 *
 * Options:
 *   --click S     element to click (required unless --hover)
 *   --hover S     hover this element instead of clicking
 *   --watch S     region to crop, default the clicked element
 *   --pad N       CSS px of margin round the region, default 10
 *   --ms N        how long to record after the click, default 1200
 *   --from N      first frame on the sheet, in ms from the click, default -30
 *   --to N        last frame on the sheet, default --ms
 *   --size N      width of each cell on the sheet in px, default 110
 *   --cols N      cells per row on the sheet, default 12
 *   --base URL    default http://localhost:3000, or $SCREENSHOT_BASE_URL
 *   --out FILE    default output/frames/<route>.png (gitignored)
 *
 * The page runs at normal speed. Do not slow time with a patched clock or
 * CDP Animation.setPlaybackRate to get more frames: Motion runs opacity,
 * transform and filter on the compositor, which those do not slow evenly, so
 * the frames show states that never happen. If a frame looks wrong here, it
 * is wrong on screen.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chromium } from "playwright";

const o = { route: "/", click: null, hover: null, watch: null, pad: 10, ms: 1200, from: -30, to: null, size: 110, cols: 12,
  base: process.env.SCREENSHOT_BASE_URL ?? "http://localhost:3000", out: null };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith("--")) { o.route = a; continue; }
  const k = a.slice(2), v = argv[++i];
  if (!(k in o)) throw new Error(`Unknown option ${a}`);
  o[k] = ["pad", "ms", "from", "to", "size", "cols"].includes(k) ? Number(v) : v;
}
if (!o.click && !o.hover) throw new Error("Pass --click or --hover");
o.to ??= o.ms;
o.out ??= `output/frames/${o.route.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "home"}.png`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
await page.goto(new URL(o.route, o.base).toString(), { waitUntil: "load", timeout: 120_000 });
await page.addStyleTag({ content: "html,body{scroll-behavior:auto!important}nextjs-portal{display:none!important}" });
await page.waitForTimeout(1500);

const target = page.locator(o.click ?? o.hover).first();
await target.scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
const tb = await target.boundingBox();
const wb = o.watch ? await page.locator(o.watch).first().boundingBox() : tb;
const clip = { x: wb.x - o.pad, y: wb.y - o.pad, w: wb.width + o.pad * 2, h: wb.height + o.pad * 2 };
await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
await page.waitForTimeout(o.hover ? 50 : 500);

const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on("Page.screencastFrame", (f) => {
  frames.push({ t: f.metadata.timestamp, data: f.data });
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
await page.waitForTimeout(250);
const t0 = await page.evaluate(() => Date.now() / 1000);
if (o.click) { await page.mouse.down(); await page.mouse.up(); }
else await page.mouse.move(tb.x + tb.width / 2 + 1, tb.y + tb.height / 2);
await page.waitForTimeout(o.ms);
await cdp.send("Page.stopScreencast");

// The sheet is an HTML page of crops, screenshotted.
const shots = frames.map((f) => ({ ms: Math.round((f.t - t0) * 1000), data: f.data })).filter((f) => f.ms >= o.from && f.ms <= o.to);
const scale = o.size / clip.w;
const cell = (f) => `<figure><div style="width:${o.size}px;height:${Math.round(clip.h * scale)}px;background:url(data:image/png;base64,${f.data}) ${-clip.x * scale}px ${-clip.y * scale}px / ${1440 * scale}px auto no-repeat"></div><figcaption>${f.ms} ms</figcaption></figure>`;
const html = `<body style="margin:0;padding:8px;background:#fff;font:11px system-ui;display:flex;flex-wrap:wrap;gap:4px;width:${(o.size + 4) * o.cols}px">
<style>figure{margin:0}figcaption{padding:2px 0}div{image-rendering:auto}</style>${shots.map(cell).join("")}</body>`;
const sheet = await ctx.newPage();
await sheet.setViewportSize({ width: (o.size + 4) * o.cols + 16, height: 400 });
await sheet.setContent(html);
await mkdir(dirname(o.out), { recursive: true });
await sheet.screenshot({ path: o.out, fullPage: true });
await writeFile(o.out.replace(/\.png$/, ".json"), JSON.stringify({ clip, frames: shots.map((f) => f.ms) }));
console.log(`${shots.length} frames, ${o.from} to ${o.to} ms after the ${o.click ? "click" : "hover"} -> ${o.out}`);
await browser.close();
