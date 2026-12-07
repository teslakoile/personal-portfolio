// Bakes each badge in public/badges into public/badges/outlined/<name>.png:
// the badge at 2x, a white rim and a warm hairline that follow its shape, and
// its contact and cast shadows. The page then shows a plain <img> with no CSS
// filters, which is what made /samples/cert-board slow to scroll.
//
//   node scripts/badges/bake.mjs
//
// Sizes are at 2x for a 108px badge: 216px art, 4px rim, 2px line, on a
// 264px canvas (132px on screen, so 12px of room on each side for shadow).
import sharp from "sharp";
import { readdirSync, mkdirSync } from "node:fs";
import { join, parse } from "node:path";

const SRC = "public/badges";
const OUT = join(SRC, "outlined");
const ART = 216, PAD = 24, W = ART + PAD * 2;
const RIM = 4, LINE = 2;
// trim the white square around the AI/ML Pre-Sales tile: 13% each side, rounded
const CROP = { "gcp-aiml-presales": 0.13 };

mkdirSync(OUT, { recursive: true });

async function art(file, name) {
  let img = sharp(join(SRC, file), { density: 300 });
  if (CROP[name]) {
    const { width: w, height: h } = await img.metadata();
    const c = Math.round(w * CROP[name]);
    const side = w - c * 2;
    const r = Math.round(side * 0.07);
    const mask = Buffer.from(`<svg width="${side}" height="${side}"><rect width="${side}" height="${side}" rx="${r}" fill="#fff"/></svg>`);
    img = sharp(await img.extract({ left: c, top: c, width: side, height: h - c * 2 }).png().toBuffer())
      .composite([{ input: mask, blend: "dest-in" }]);
    img = sharp(await img.png().toBuffer());
  }
  const size = CROP[name] ? Math.round(ART * 0.76) : ART;
  const inset = (ART - size) / 2;
  return img
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: PAD + Math.floor(inset), bottom: PAD + Math.ceil(inset), left: PAD + Math.floor(inset), right: PAD + Math.ceil(inset), background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha().raw().toBuffer();
}

/** Alpha grown by `r` px with a disk-shaped max filter. */
function dilate(alpha, r) {
  const out = new Uint8Array(W * W);
  const offs = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r) offs.push([x, y]);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    let m = 0;
    for (const [dx, dy] of offs) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= W) continue;
      const a = alpha[yy * W + xx];
      if (a > m) { m = a; if (m === 255) break; }
    }
    out[y * W + x] = m;
  }
  return out;
}

/** A solid-colour RGBA layer shaped by `alpha` at `opacity`. */
function layer(alpha, [r, g, b], opacity) {
  const buf = Buffer.alloc(W * W * 4);
  for (let i = 0; i < W * W; i++) {
    buf[i * 4] = r; buf[i * 4 + 1] = g; buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = Math.round(alpha[i] * opacity);
  }
  return buf;
}

const raw = { raw: { width: W, height: W, channels: 4 } };
async function shadow(alpha, dy, sigma, opacity) {
  const shifted = new Uint8Array(W * W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const sy = y - dy;
    shifted[y * W + x] = sy >= 0 && sy < W ? alpha[sy * W + x] : 0;
  }
  return sharp(layer(shifted, [28, 25, 23], opacity), raw).blur(sigma).png().toBuffer();
}

for (const file of readdirSync(SRC)) {
  if (!/\.(png|svg)$/.test(file) || file === "felt.png" || file === "grain.png") continue;
  const name = parse(file).name;
  const px = await art(file, name);
  const alpha = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) alpha[i] = px[i * 4 + 3];
  const rim = dilate(alpha, RIM);
  const line = dilate(rim, LINE);
  await sharp({ create: { width: W, height: W, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: await shadow(line, 14, 8, 0.16) },
      { input: await shadow(line, 2, 1, 0.2) },
      { input: layer(line, [120, 108, 96], 0.45), ...raw },
      { input: layer(rim, [255, 255, 255], 1), ...raw },
      { input: px, ...raw },
    ])
    .png({ compressionLevel: 9, palette: false })
    .toFile(join(OUT, `${name}.png`));
  console.log(name);
}

// The felt grain for the board backing, as a 160px tile: warm dark specks at
// up to 16% alpha. A PNG tile is drawn once; the SVG feTurbulence it replaces
// was rasterized again whenever the board repainted.
{
  const T = 160, buf = Buffer.alloc(T * T * 4);
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < T * T; i++) {
    buf[i * 4] = 28; buf[i * 4 + 1] = 25; buf[i * 4 + 2] = 23;
    buf[i * 4 + 3] = Math.round(rand() * rand() * 22);
  }
  await sharp(buf, { raw: { width: T, height: T, channels: 4 } }).blur(0.5).png({ compressionLevel: 9 }).toFile(join(SRC, "felt.png"));
  // a quieter grain for the on-brand boards: the same specks at half strength
  for (let i = 0; i < T * T; i++) buf[i * 4 + 3] = Math.round(buf[i * 4 + 3] / 2);
  await sharp(buf, { raw: { width: T, height: T, channels: 4 } }).blur(0.5).png({ compressionLevel: 9 }).toFile(join(SRC, "grain.png"));
  console.log("felt, grain");
}
