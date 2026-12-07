"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { spreadSound } from "../../_home/sound";
import f from "./footer.module.css";

/**
 * The footer's photo wall, drawn with WebGL when the device has a mouse and
 * the wall is in its desktop grid. One canvas sits over the grid and draws
 * every tile: the halftone (the mask tinted in the tile's ink on paper), and
 * on click the original photo, opening in a circle from the click point with
 * an ease in and out. A second click grows the halftone back the same way.
 *
 * Under the mouse a liquid glass lens, the hero photo's
 * (app/samples/hero-glass/LiquidLens), shows the other side: the photo
 * through the halftone, the halftone through an opened photo. The tiles are
 * drawn twice into textures, once as they are and once with the sides
 * swapped, and a last pass copies the first to the canvas and draws the lens
 * from the second. So the lens is one piece of glass over the whole wall: it
 * spans gaps and covers two or four tiles at once, and is cut only by the
 * wall's outer edge and the email card. It follows the mouse on a spring and
 * stretches along its direction of travel.
 *
 * The DOM tiles underneath keep the layout and take the clicks; on phones,
 * touch screens, or without WebGL they are the footer, with the same click
 * reveal in CSS (FooterTile). The halftone masks are mipmapped so their fine
 * dots average out instead of beating into moire, and the loop only runs
 * while something moves and the wall is on screen. A frame is drawn only when
 * it would differ from the last one: the mouse moved, the lens or a tile is
 * still moving, or the canvas was cleared.
 */
export type WallTile = { n: number; ink: string; /** the ground where the ink is not; paper when unset */ bg?: string };

const INK: Record<string, [number, number, number]> = {
  "var(--b1)": [0xf2, 0x6a, 0x4b], "var(--b2)": [0x7f, 0xb9, 0x9a], "var(--b3)": [0x86, 0xa9, 0xc8], "var(--b4)": [0xe9, 0xb6, 0x5c],
};
const PAPER: [number, number, number] = [0xfa, 0xf9, 0xf7];
/** the page colour, seen through the glass in the gaps and past the wall */
const PAGE: [number, number, number] = [0xfa, 0xf8, 0xf5];
/** a palette variable or a #rrggbb colour, as 0 to 255 */
const rgb = (c: string): [number, number, number] =>
  INK[c] ?? (/^#[0-9a-f]{6}$/i.test(c) ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : INK["var(--b1)"]);
/** click reveal length, ms */
const REVEAL_MS = 500;
/** the lens radius at rest, css px (R in LENS_FRAG) */
const LENS_R = 30;
/** cubic-bezier(0.4, 0, 0.2, 1), as in footer.module.css: the standard ease
    in and out, with a shorter ease in than ease out, so the circle picks up
    speed quickly and settles softly */
const easeInOut = (x: number) => {
  const X1 = 0.4, X2 = 0.2, Y2 = 1;
  const bx = (u: number) => 3 * X1 * u * (1 - u) ** 2 + 3 * X2 * u * u * (1 - u) + u ** 3;
  let u = x;
  for (let k = 0; k < 8; k++) {
    const d = 3 * X1 * (1 - u) ** 2 + 6 * (X2 - X1) * u * (1 - u) + 3 * (1 - X2) * u * u;
    if (Math.abs(d) < 1e-6) break;
    u = Math.min(1, Math.max(0, u - (bx(u) - x) / d));
  }
  return 3 * Y2 * u * u * (1 - u) + u ** 3;
};
/** moves `to` seconds' worth toward a target at a fixed rate (1 per `secs`) */
const toward = (v: number, to: number, dt: number, secs: number) => (to > v ? Math.min(to, v + dt / secs) : Math.max(to, v - dt / secs));
/** a damped spring, [value, velocity], stepped at 240 Hz for stability */
type Sp = { x: number; v: number };
const step = (s: Sp, to: number, dt: number, k: number, c: number, m = 1) => {
  for (let t = 0; t < dt; t += 1 / 240) {
    const h = Math.min(1 / 240, dt - t);
    s.v += ((-k * (s.x - to) - c * s.v) / m) * h;
    s.x += s.v * h;
  }
};

/** one tile, into a texture the canvas's size */
const TILE_VERT = `
attribute vec2 a;
uniform vec4 uRect;      // x, y, w, h in canvas pixels, y from the top
uniform vec2 uView;      // canvas size, pixels
varying vec2 vUv;
void main() {
  vec2 p = uRect.xy + a * uRect.zw;
  gl_Position = vec4(p / uView * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
  vUv = a;
}`;

const TILE_FRAG = `
precision highp float;
uniform sampler2D uPhoto, uMask;
uniform vec3 uInk, uPaper;
uniform vec2 uCoverP, uCoverM;  // object-fit: cover, as uv scales
uniform vec2 uClick;            // tile uv
uniform float uAspect, uReveal;
uniform float uStart;           // the lens radius, in tile heights
uniform float uFrom;            // the side before the last click: 0 halftone, 1 photo
uniform float uFlip;            // 1 swaps the two sides, for the glass
varying vec2 vUv;
// each click grows a circle from the click point (iris) that shows the other
// side over the side it had (uFrom), so opening and closing both spread
// outward. It starts at the lens's edge, since the glass hides anything
// smaller, and at uReveal 1 just covers the corner farthest from the click.
// uReveal eases the circle's area, not its radius, so the tile fills at the
// pace of the curve instead of mostly in the first third.
void main() {
  float far = length(max(uClick, 1.0 - uClick) * vec2(uAspect, 1.0)) + 0.035;
  float r0 = min(uStart, far);
  float rad = uReveal > 0.0 ? sqrt(mix(r0 * r0, far * far, uReveal)) : 0.0;
  float inside = clamp(1.0 - smoothstep(rad - 0.035, rad, length((vUv - uClick) * vec2(uAspect, 1.0))), 0.0, 1.0);
  float k = mix(uFrom, 1.0 - uFrom, inside);
  k = mix(k, 1.0 - k, uFlip);
  vec3 photo = texture2D(uPhoto, (vUv - 0.5) * uCoverP + 0.5).rgb;
  float m = texture2D(uMask, (vUv - 0.5) * uCoverM + 0.5).a;
  gl_FragColor = vec4(mix(mix(uPaper, uInk, m), photo, k), 1.0);
}`;

/** the canvas: the wall texture, and the lens over it */
const LENS_VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a * 2.0 - 1.0, 0.0, 1.0); }`;

const LENS_FRAG = `
precision highp float;
uniform sampler2D uWall, uOther;  // the tiles as they are, and with sides swapped
uniform vec2 uView;               // canvas size, pixels
uniform float uDpr;
uniform vec3 uPage;
// in canvas css px, y down: the wall's outer edge and the email card, as
// x0, y0, x1, y1; the lens centre, unit stretch direction, unit light direction
uniform vec4 uBox, uCard;
uniform vec2 uLens, uDir, uL;
uniform float uLensA, uK, uLScale, uOn;
// radius, bezel width, refraction depth, and centre zoom: the hero lens's
// numbers at radius 30 (bezel and depth scale with the radius)
const float R = 30.0;
const float BZ = 7.2;
const float TH = 13.6;
const float MAG = 1.08;

// uK = 0 is a circle; uK > 0 stretches along uDir, uK < 0 squashes
float sdLens(vec2 p) {
  vec2 q = vec2(dot(p, uDir), dot(p, vec2(-uDir.y, uDir.x)));
  q /= vec2(1.0 + uK, 1.0 - uK * 0.6);
  return (length(q) - R) * min(1.0 + uK, 1.0 - uK * 0.6);
}

// how far inside a box, in device px (negative outside)
float inBox(vec2 p, vec4 b) {
  return min(min(p.x - b.x, b.z - p.x), min(p.y - b.y, b.w - p.y)) * uDpr;
}

// the other side at a canvas css point; the gaps are the page
vec3 glass(vec2 at) {
  vec4 c = texture2D(uOther, vec2(at.x * uDpr / uView.x, 1.0 - at.y * uDpr / uView.y));
  return c.rgb + uPage * (1.0 - c.a);
}

void main() {
  vec4 c = texture2D(uWall, gl_FragCoord.xy / uView);
  if (uLensA <= 0.0) { gl_FragColor = c; return; }
  vec2 P = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y) / uDpr;
  // the glass shows only inside the wall's edge and outside the card
  float clip = clamp(inBox(P, uBox) + 0.5, 0.0, 1.0) * clamp(0.5 - inBox(P, uCard), 0.0, 1.0);
  if (clip <= 0.0) { gl_FragColor = c; return; }

  vec2 raw = P - uLens;
  vec2 p = raw / uLScale;
  float d = sdLens(p);
  float px = 1.0 / (uDpr * uLScale);
  float a = clamp(0.5 - d / px, 0.0, 1.0);
  float ds = sdLens(p - vec2(0.0, 6.0));
  float shadow = 0.24 * exp(-pow(max(ds + 4.0, 0.0) / 14.0, 2.0));
  float wgt = uLensA * clip * clamp(max(a, shadow * 40.0), 0.0, 1.0);
  if (wgt <= 0.0) { gl_FragColor = c; return; }

  vec2 e = vec2(0.5, 0.0);
  vec2 n = normalize(vec2(sdLens(p + e.xy) - sdLens(p - e.xy),
                          sdLens(p + e.yx) - sdLens(p - e.yx)) + 1e-6);
  // convex squircle bezel h(u) = (1 - (1-u)^4)^(1/4), u = 0 at the rim,
  // bending the picture inward by Snell's law (IOR 1.5)
  float u = clamp(-d / BZ, 0.02, 1.0);
  float w = 1.0 - u;
  float w3 = w * w * w;
  float slope = w3 / pow(max(1.0 - w3 * w, 1e-4), 0.75);
  float ti = atan(slope);
  float tt = asin(sin(ti) / 1.5);
  float off = TH * tan(ti - tt) * uOn;

  vec3 disp = vec3(0.92, 1.0, 1.08);
  vec3 g;
  g.r = glass(uLens + (raw - n * off * disp.r) / MAG).r;
  g.g = glass(uLens + (raw - n * off * disp.g) / MAG).g;
  g.b = glass(uLens + (raw - n * off * disp.b) / MAG).b;

  float lit = max(dot(n, uL), 0.0);
  float back = max(dot(n, -uL), 0.0);
  float rim = smoothstep(1.6 * px + 0.6, 0.0, -d);
  float spec = pow(lit, 3.0) + 0.5 * pow(back, 3.0);
  g += rim * spec * 1.1;
  g += w * w * 0.16 * pow(lit, 2.0) + w * w * 0.06 * pow(back, 2.0);
  g += 0.03 * uOn;
  g *= 1.0 - 0.10 * w * w * back;

  vec3 base = c.rgb + uPage * (1.0 - c.a);
  gl_FragColor = mix(c, vec4(mix(base * (1.0 - shadow), g, a), 1.0), wgt);
}`;

export function FooterWall({ tiles, children }: { tiles: WallTile[]; children: ReactNode }) {
  const wall = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const kept = useRef<Set<number>>(new Set());
  const tweens = useRef<Map<number, { from: number; to: number; start: number }>>(new Map());
  const clicks = useRef<Map<number, [number, number]>>(new Map());
  const reveal = useRef<number[]>([]);
  /** per tile, the side before its last click: 0 halftone, 1 photo */
  const froms = useRef<Map<number, number>>(new Map());
  const kick = useRef<() => void>(() => {});

  useEffect(() => {
    const w = wall.current, cv = canvas.current;
    // the drawn wall is for a mouse on the desktop grid; elsewhere the DOM tiles stand
    if (!w || !cv || !matchMedia("(pointer: fine) and (min-width: 761px)").matches) return;
    const gl = cv.getContext("webgl", { antialias: false, alpha: true });
    if (!gl) return;

    const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const program = (vert: string, frag: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vert));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag));
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    };
    const tileProg = program(TILE_VERT, TILE_FRAG), lensProg = program(LENS_VERT, LENS_FRAG);
    if (!tileProg || !lensProg) return;
    const T = (n: string) => gl.getUniformLocation(tileProg, n);
    const L = (n: string) => gl.getUniformLocation(lensProg, n);
    const UT = {
      rect: T("uRect"), view: T("uView"), photo: T("uPhoto"), mask: T("uMask"), ink: T("uInk"), paper: T("uPaper"),
      coverP: T("uCoverP"), coverM: T("uCoverM"), click: T("uClick"), aspect: T("uAspect"), reveal: T("uReveal"), start: T("uStart"),
      from: T("uFrom"), flip: T("uFlip"),
    };
    const UL = {
      wall: L("uWall"), other: L("uOther"), view: L("uView"), dpr: L("uDpr"), page: L("uPage"), box: L("uBox"), card: L("uCard"),
      lens: L("uLens"), dir: L("uDir"), light: L("uL"), lensA: L("uLensA"), k: L("uK"), lScale: L("uLScale"), on: L("uOn"),
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(tileProg);
    gl.uniform1i(UT.photo, 0); gl.uniform1i(UT.mask, 1);
    gl.useProgram(lensProg);
    gl.uniform1i(UL.wall, 2); gl.uniform1i(UL.other, 3);
    gl.uniform3f(UL.page, PAGE[0] / 255, PAGE[1] / 255, PAGE[2] / 255);

    // two render targets the canvas's size: the tiles as they are, and with
    // their sides swapped for the glass
    const target = (unit: number) => {
      const t = gl.createTexture()!, fb = gl.createFramebuffer()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, fb, unit };
    };
    const targets = [target(2), target(3)];

    // textures: one photo and one mask per tile, the masks resized to a power of two so they mipmap
    const tex = new Map<string, WebGLTexture>();
    const aspectOf = new Map<string, number>();
    const pot = (img: HTMLImageElement) => {
      const side = (n: number) => 2 ** Math.round(Math.log2(n));
      const c = document.createElement("canvas");
      c.width = side(img.naturalWidth); c.height = side(img.naturalHeight);
      const ctx = c.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return c;
    };
    const load = (key: string, src: string, mask: boolean) => new Promise<void>((done) => {
      const img = new Image();
      img.onload = () => {
        const t = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        aspectOf.set(key, img.naturalWidth / img.naturalHeight);
        if (mask) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot(img));
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        tex.set(key, t);
        done();
      };
      img.onerror = () => done();
      img.src = src;
    });

    const els = Array.from(w.querySelectorAll<HTMLElement>("[data-tile]"));
    const card = w.querySelector<HTMLElement>("[data-card]");
    const R = els.map(() => 0);
    reveal.current = R;
    let mx = -9999, my = -9999, raf = 0, last = 0, alive = true, visible = true, loaded = false, moved = false;
    // the lens: centre in canvas css px, stretch, scale and fade, as springs
    // and tweens like the hero lens. live: it is showing or fading out.
    let live = false, alpha = 0, on = 0, dir: [number, number] = [1, 0];
    const lx: Sp = { x: 0, v: 0 }, ly: Sp = { x: 0, v: 0 }, lk: Sp = { x: 0, v: 0 }, ls: Sp = { x: 1, v: 0 };
    // stale: the canvas no longer shows the wall as it is (cleared by a resize,
    // a click to animate, back on screen). rested: the last frame drawn left
    // nothing moving.
    let stale = true, rested = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const size = () => {
      const b = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
      cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr);
      targets.forEach(({ t, fb, unit }) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
      stale = true;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive || !loaded) return;
      const t = performance.now();
      const dt = Math.min((now - (last || now)) / 1000, 1 / 20);
      last = now;
      const cb = cv.getBoundingClientRect(), dpr = cv.width / cb.width;
      if (!stale && rested && !moved) { last = 0; return; }
      stale = false;
      moved = false;
      const rects = els.map((el) => el.getBoundingClientRect());
      let busy = false;

      // the wall's outer edge and the card, in canvas css px
      const box = [Math.min(...rects.map((b) => b.left)), Math.min(...rects.map((b) => b.top)),
        Math.max(...rects.map((b) => b.right)), Math.max(...rects.map((b) => b.bottom))].map((v, i) => v - (i % 2 ? cb.top : cb.left));
      const cr = card?.getBoundingClientRect();
      const cardBox = cr ? [cr.left - cb.left, cr.top - cb.top, cr.right - cb.left, cr.bottom - cb.top] : [0, 0, 0, 0];

      // the lens: shows while the mouse is on the wall and off the card, and
      // grows in from where the mouse is when it was not showing
      const px = mx - cb.left, py = my - cb.top;
      const over = px >= box[0] && px < box[2] && py >= box[1] && py < box[3]
        && !(px >= cardBox[0] && px < cardBox[2] && py >= cardBox[1] && py < cardBox[3]);
      if (over && !live) {
        live = true;
        lx.x = px; ly.x = py; lx.v = ly.v = 0;
        lk.x = lk.v = 0; ls.v = 0;
        ls.x = still ? 1 : 0.6; alpha = still ? 1 : 0; on = still ? 1 : 0;
      }
      if (live) {
        const aTo = over ? 1 : 0;
        if (still) { lx.x = px; ly.x = py; alpha = aTo; }
        else {
          step(lx, px, dt, 520, 30, 0.6); step(ly, py, dt, 520, 30, 0.6);
          // stretch follows the spring's speed; direction holds below 30 px/s
          const v = Math.hypot(lx.v, ly.v);
          if (v > 30) dir = [lx.v / v, ly.v / v];
          step(lk, Math.min(v / 4000, 0.18), dt, 300, 18);
          step(ls, aTo ? (pressed ? 1.07 : 1) : 0.85, dt, aTo ? 420 : 500, aTo ? 24 : 26);
          alpha = toward(alpha, aTo, dt, aTo ? 0.12 : 0.15);
          on = toward(on, 1, dt, 0.18);
        }
        if (!aTo && alpha <= 0) live = false;
        else if (Math.abs(lx.x - px) + Math.abs(ly.x - py) > 0.05 || Math.abs(lx.v) + Math.abs(ly.v) + Math.abs(lk.v) + Math.abs(ls.v) > 0.5 || Math.abs(lk.x) > 0.002
          || alpha !== aTo || on < 1) busy = true;
      }

      // the tiles, as they are and (while the lens shows) with sides swapped
      gl.useProgram(tileProg);
      gl.uniform2f(UT.view, cv.width, cv.height);
      els.forEach((_, i) => {
        // the reveal: an eased tween from where the tile was to where it is going
        const tw = tweens.current.get(i);
        if (!tw) return;
        const x = still ? 1 : Math.min(1, (t - tw.start) / REVEAL_MS);
        R[i] = tw.from + (tw.to - tw.from) * easeInOut(x);
        if (x >= 1) { R[i] = tw.to; tweens.current.delete(i); } else busy = true;
      });
      (live ? [0, 1] : [0]).forEach((flip) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, targets[flip].fb);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(UT.flip, flip);
        els.forEach((_, i) => {
          const b = rects[i];
          const { n, ink, bg } = tiles[i];
          const ph = tex.get(`p${n}`), mk = tex.get(`m${n}`), c = rgb(ink), g = bg ? rgb(bg) : PAPER;
          if (!ph || !mk) return;
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ph);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mk);
          const aspect = b.width / b.height;
          const cover = (ia: number) => (aspect > ia ? [1, ia / aspect] : [aspect / ia, 1]) as [number, number];
          gl.uniform4f(UT.rect, (b.left - cb.left) * dpr, (b.top - cb.top) * dpr, b.width * dpr, b.height * dpr);
          gl.uniform2f(UT.coverP, ...cover(aspectOf.get(`p${n}`) ?? 1));
          gl.uniform2f(UT.coverM, ...cover(aspectOf.get(`m${n}`) ?? 1));
          gl.uniform1f(UT.aspect, aspect);
          const at = clicks.current.get(i) ?? [0.5, 0.5];
          gl.uniform2f(UT.click, at[0], at[1]);
          gl.uniform3f(UT.ink, c[0] / 255, c[1] / 255, c[2] / 255);
          gl.uniform3f(UT.paper, g[0] / 255, g[1] / 255, g[2] / 255);
          gl.uniform1f(UT.reveal, R[i]);
          gl.uniform1f(UT.start, LENS_R / b.height);
          gl.uniform1f(UT.from, froms.current.get(i) ?? 0);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        });
      });

      // the canvas: the wall, and the lens drawn from the swapped wall
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(lensProg);
      targets.forEach(({ t, unit }) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform2f(UL.view, cv.width, cv.height);
      gl.uniform1f(UL.dpr, dpr);
      gl.uniform1f(UL.lensA, live ? alpha : 0);
      if (live) {
        // light swings up to 20 degrees with the lens's x position on the wall
        const ang = Math.atan2(-0.8, -0.6) + ((lx.x - box[0]) / Math.max(1, box[2] - box[0]) - 0.5) * (40 * Math.PI / 180);
        gl.uniform4f(UL.box, box[0], box[1], box[2], box[3]);
        gl.uniform4f(UL.card, cardBox[0], cardBox[1], cardBox[2], cardBox[3]);
        gl.uniform2f(UL.lens, lx.x, ly.x);
        gl.uniform2f(UL.dir, dir[0], dir[1]);
        gl.uniform2f(UL.light, Math.cos(ang), Math.sin(ang));
        gl.uniform1f(UL.k, still ? 0 : Math.max(-0.1, Math.min(0.18, lk.x)));
        gl.uniform1f(UL.lScale, ls.x);
        gl.uniform1f(UL.on, on);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rested = !busy;
      if (busy && visible) raf = requestAnimationFrame(frame); else last = 0;
    };
    const go = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
    kick.current = () => { stale = true; go(); };

    let pressed = false;
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; moved = true; if (visible) go(); } };
    const away = () => { mx = my = -9999; moved = true; go(); };
    const down = (e: PointerEvent) => { if (e.pointerType === "mouse") { pressed = true; moved = true; go(); } };
    const up = () => { if (pressed) { pressed = false; moved = true; go(); } };
    const ro = new ResizeObserver(() => { size(); go(); });
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; stale = true; go(); });
    const scroll = () => { if (visible) { moved = true; go(); } };
    addEventListener("pointermove", move, { passive: true });
    w.addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    addEventListener("scroll", scroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", away);
    ro.observe(w); ro.observe(cv); io.observe(w);
    size();
    const files = Array.from(new Set(tiles.map((x) => x.n)));
    Promise.all(files.flatMap((n) => {
      const file = `life-${String(n).padStart(2, "0")}`;
      return [load(`p${n}`, `/footer/draft/fx-plain/${file}.webp`, false), load(`m${n}`, `/footer/draft/${file}.webp`, true)];
    })).then(() => {
      // draw only once every image is in, so the canvas never shows half a wall
      if (!alive || tex.size < files.length * 2) return;
      loaded = true;
      stale = true;
      setReady(true);
      go();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", move);
      w.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("scroll", scroll);
      document.documentElement.removeEventListener("pointerleave", away);
      ro.disconnect(); io.disconnect();
      tex.forEach((x) => gl.deleteTexture(x));
      targets.forEach(({ t, fb }) => { gl.deleteTexture(t); gl.deleteFramebuffer(fb); });
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [tiles]);

  // clicks reach the tiles first (FooterTile keeps its own state for the CSS
  // fallback); here the same click drives the drawn tile
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-tile]");
    if (!el) return;
    const i = Number(el.dataset.tile), b = el.getBoundingClientRect();
    const k = kept.current, to = k.has(i) ? 0 : 1;
    if (to) k.add(i); else k.delete(i);
    clicks.current.set(i, [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]);
    // every click grows a fresh circle from 0 that shows the side clicked to
    froms.current.set(i, to ? 0 : 1);
    reveal.current[i] = 0;
    tweens.current.set(i, { from: 0, to: 1, start: performance.now() });
    spreadSound(!to, 0.4);
    kick.current();
  };

  return (
    <div ref={wall} className={`${f.wall} ${ready ? f.drawn : ""}`} data-drawn={ready || undefined} onClick={click}>
      {children}
      <canvas ref={canvas} className={f.canvas} aria-hidden="true" />
    </div>
  );
}
