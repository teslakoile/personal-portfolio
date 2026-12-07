// Seamless background tiles for the pressed-well board options on
// /samples/cert-board/iterate, written to public/badges/:
//   plaster.png  soft low-frequency mottling, like troweled plaster
//   fiber.png    short pale and dark fibers, like a cotton rag paper
//   brushed.png  fine horizontal streaks, like brushed suede or mat board
// Every tile is drawn at 2x (CSS sets half its pixel size) so it stays sharp
// on 2x screens. Each tile is computed on a 3x3 repeat and cropped to the middle copy, so its
// edges match when the browser repeats it. Run: node scripts/badges/textures.mjs
import sharp from "sharp";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "../../public/badges");
let seed = 11;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

/** Repeat a T×T RGBA tile 3×3, run `fx` on the big image, keep the middle. */
async function seamless(tile, T, fx, name) {
  const big = Buffer.alloc(T * 3 * T * 3 * 4);
  for (let y = 0; y < T * 3; y++) for (let x = 0; x < T * 3; x++) {
    tile.copy(big, (y * T * 3 + x) * 4, ((y % T) * T + (x % T)) * 4, ((y % T) * T + (x % T)) * 4 + 4);
  }
  const img = fx(sharp(big, { raw: { width: T * 3, height: T * 3, channels: 4 } }));
  const mid = await img.extract({ left: T, top: T, width: T, height: T }).png({ compressionLevel: 9 }).toBuffer();
  await sharp(mid).toFile(join(OUT, name));
  console.log(name);
}

// plaster: a 16×16 grid of random alpha, scaled up 32× with a smooth kernel
{
  const N = 16, S = 32, T = N * S, small = Buffer.alloc(N * 3 * N * 3 * 4);
  const cells = Array.from({ length: N * N }, () => rand());
  for (let y = 0; y < N * 3; y++) for (let x = 0; x < N * 3; x++) {
    const i = (y * N * 3 + x) * 4;
    small[i] = 60; small[i + 1] = 50; small[i + 2] = 40;
    small[i + 3] = Math.round(cells[(y % N) * N + (x % N)] ** 2 * 16);
  }
  const big = await sharp(small, { raw: { width: N * 3, height: N * 3, channels: 4 } })
    .resize(T * 3, T * 3, { kernel: "cubic" }).blur(12)
    .extract({ left: T, top: T, width: T, height: T }).png({ compressionLevel: 9 }).toBuffer();
  await sharp(big).toFile(join(OUT, "plaster.png"));
  console.log("plaster.png");
}

// fiber: 500 short strokes, a third of them pale, the rest warm dark
{
  const T = 512, buf = Buffer.alloc(T * T * 4);
  for (let n = 0; n < 500; n++) {
    const pale = rand() < 0.35, len = 10 + rand() * 32, a = rand() * Math.PI, bend = (rand() - 0.5) * 0.08;
    let x = rand() * T, y = rand() * T, ang = a;
    const alpha = pale ? 60 : 6 + rand() * 6;
    for (let k = 0; k < len; k++) {
      const i = ((((Math.round(y) % T) + T) % T) * T + (((Math.round(x) % T) + T) % T)) * 4;
      if (pale) { buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255; } else { buf[i] = 70; buf[i + 1] = 60; buf[i + 2] = 50; }
      buf[i + 3] = Math.max(buf[i + 3], alpha);
      x += Math.cos(ang); y += Math.sin(ang); ang += bend;
    }
  }
  await seamless(buf, T, (s) => s.blur(0.45), "fiber.png");
}

// brushed: per-pixel noise smeared along x with a 31px box kernel (sharp needs 3 rows; the outer two are zero)
{
  const T = 384, buf = Buffer.alloc(T * T * 4);
  for (let i = 0; i < T * T; i++) {
    const v = rand();
    buf[i * 4] = 70; buf[i * 4 + 1] = 60; buf[i * 4 + 2] = 50;
    buf[i * 4 + 3] = Math.round(v * v * 40);
  }
  await seamless(buf, T, (s) => s.convolve({ width: 31, height: 3, kernel: [...Array(31).fill(0), ...Array(31).fill(1), ...Array(31).fill(0)] }), "brushed.png");
}
