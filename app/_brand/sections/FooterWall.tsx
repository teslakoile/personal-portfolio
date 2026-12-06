"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { spreadSound } from "../../_home/sound";
import f from "./footer.module.css";

/**
 * The footer's photo wall, drawn with WebGL when the device has a mouse and
 * the wall is in its desktop grid. One canvas sits over the grid and draws
 * every tile: the halftone (the mask tinted in the tile's ink on paper), and
 * on click the original photo, opening in a circle from the click point with
 * a light spring. A second click closes it toward that click. Under the mouse
 * a liquid glass lens, the hero photo's (app/samples/hero-glass/LiquidLens),
 * shows the other side: the photo through the halftone, the halftone through
 * an opened photo. It is cropped to its tile, follows the mouse on a spring,
 * and stretches along its direction of travel.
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
/** the page colour, seen through the glass past the tile's edge */
const PAGE: [number, number, number] = [0xfa, 0xf8, 0xf5];
/** a palette variable or a #rrggbb colour, as 0 to 255 */
const rgb = (c: string): [number, number, number] =>
  INK[c] ?? (/^#[0-9a-f]{6}$/i.test(c) ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : INK["var(--b1)"]);
/** click reveal length, ms */
const REVEAL_MS = 800;
/** a light spring: about 15% past the end, settled by the end */
const spring = (x: number) => (x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(11 * x));
/** the click pulse: dip, swell past rest, settle */
const pulseAt = (x: number) => {
  const k: [number, number][] = [[0, 1], [0.3, 0.96], [0.65, 1.015], [1, 1]];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) {
    const s = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), e = s * s * (3 - 2 * s);
    return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * e;
  }
  return 1;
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

const VERT = `
attribute vec2 a;
uniform vec4 uRect;      // x, y, w, h in canvas pixels, y from the top
uniform vec2 uView;      // canvas size, pixels
uniform float uScale;    // click pulse, around the tile's centre
varying vec2 vUv;
void main() {
  vec2 c = uRect.xy + uRect.zw * 0.5;
  vec2 p = c + (uRect.xy + a * uRect.zw - c) * uScale;
  gl_Position = vec4(p / uView * 2.0 - 1.0, 0.0, 1.0);
  gl_Position.y = -gl_Position.y;
  vUv = a;
}`;

const FRAG = `
precision highp float;
uniform sampler2D uPhoto, uMask;
uniform vec3 uInk, uPaper, uPage;
uniform vec2 uCoverP, uCoverM;  // object-fit: cover, as uv scales
uniform vec2 uClick;            // tile uv
uniform float uAspect, uReveal;
uniform float uFrom;             // the side before the last click: 0 halftone, 1 photo
// the lens, in tile css px: centre, unit stretch direction, unit light
// direction (y down); uLensA is 0 on every tile but the one under the mouse
uniform vec2 uSize, uLens, uDir, uL;
uniform float uLensA, uK, uLScale, uOn, uDpr;
varying vec2 vUv;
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

// the tile at uv: each click grows a circle from the click point (iris; 1.45
// reaches any corner) that shows the other side over the side it had (uFrom),
// so opening and closing both spread outward. flip swaps the two, for the glass.
vec3 side(vec2 uv, float flip) {
  float rad = uReveal * 1.45;
  float inside = clamp(1.0 - smoothstep(rad - 0.035, rad, length((uv - uClick) * vec2(uAspect, 1.0))), 0.0, 1.0);
  float k = mix(uFrom, 1.0 - uFrom, inside);
  k = mix(k, 1.0 - k, flip);
  vec3 photo = texture2D(uPhoto, (uv - 0.5) * uCoverP + 0.5).rgb;
  float m = texture2D(uMask, (uv - 0.5) * uCoverM + 0.5).a;
  return mix(mix(uPaper, uInk, m), photo, k);
}

vec3 glass(vec2 at) {
  vec2 uv = at / uSize;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return uPage;
  return side(uv, 1.0);
}

void main() {
  vec3 base = side(vUv, 0.0);
  if (uLensA <= 0.0) { gl_FragColor = vec4(base, 1.0); return; }

  vec2 raw = vUv * uSize - uLens;
  vec2 p = raw / uLScale;
  float d = sdLens(p);
  float px = 1.0 / (uDpr * uLScale);
  float a = clamp(0.5 - d / px, 0.0, 1.0);
  float ds = sdLens(p - vec2(0.0, 6.0));
  float shadow = 0.24 * exp(-pow(max(ds + 4.0, 0.0) / 14.0, 2.0));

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

  vec3 lensed = mix(base * (1.0 - shadow), g, a);
  gl_FragColor = vec4(mix(base, lensed, uLensA), 1.0);
}`;

export function FooterWall({ tiles, children }: { tiles: WallTile[]; children: ReactNode }) {
  const wall = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const kept = useRef<Set<number>>(new Set());
  const tweens = useRef<Map<number, { from: number; to: number; start: number }>>(new Map());
  const clicks = useRef<Map<number, [number, number]>>(new Map());
  const pulses = useRef<Map<number, number>>(new Map());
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
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      rect: u("uRect"), view: u("uView"), scale: u("uScale"), photo: u("uPhoto"), mask: u("uMask"), ink: u("uInk"), paper: u("uPaper"),
      coverP: u("uCoverP"), coverM: u("uCoverM"), click: u("uClick"), aspect: u("uAspect"), reveal: u("uReveal"), from: u("uFrom"),
      page: u("uPage"), size: u("uSize"), lens: u("uLens"), dir: u("uDir"), light: u("uL"),
      lensA: u("uLensA"), k: u("uK"), lScale: u("uLScale"), on: u("uOn"), dpr: u("uDpr"),
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(U.photo, 0); gl.uniform1i(U.mask, 1);
    gl.uniform3f(U.paper, PAPER[0] / 255, PAPER[1] / 255, PAPER[2] / 255);
    gl.uniform3f(U.page, PAGE[0] / 255, PAGE[1] / 255, PAGE[2] / 255);

    // textures: 12 photos, and 12 masks resized to a power of two so they mipmap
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
    const R = els.map(() => 0);
    reveal.current = R;
    let mx = -9999, my = -9999, raf = 0, last = 0, alive = true, visible = true, loaded = false, moved = false;
    // the lens: the tile it is on (-1: none), its centre in that tile's css
    // px, stretch, scale and fade, as springs and tweens like the hero lens
    let lt = -1, alpha = 0, on = 0, dir: [number, number] = [1, 0];
    const lx: Sp = { x: 0, v: 0 }, ly: Sp = { x: 0, v: 0 }, lk: Sp = { x: 0, v: 0 }, ls: Sp = { x: 1, v: 0 };
    // stale: the canvas no longer shows the wall as it is (cleared by a resize,
    // a click to animate, back on screen). rested: the last frame drawn left
    // nothing moving.
    let stale = true, rested = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const size = () => {
      const b = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
      cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(U.view, cv.width, cv.height);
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

      // the lens: enters a tile from where the mouse is, fades out in a gap
      const hit = rects.findIndex((b) => mx >= b.left && mx < b.right && my >= b.top && my < b.bottom);
      if (hit >= 0 && hit !== lt) {
        lt = hit;
        lx.x = mx - rects[hit].left; ly.x = my - rects[hit].top; lx.v = ly.v = 0;
        lk.x = lk.v = 0; ls.v = 0;
        ls.x = still ? 1 : 0.6; alpha = still ? 1 : 0; on = still ? 1 : 0;
      }
      if (lt >= 0) {
        const b = rects[lt], tx = mx - b.left, ty = my - b.top;
        const aTo = hit === lt ? 1 : 0;
        if (still) { lx.x = tx; ly.x = ty; alpha = aTo; }
        else {
          step(lx, tx, dt, 520, 30, 0.6); step(ly, ty, dt, 520, 30, 0.6);
          // stretch follows the spring's speed; direction holds below 30 px/s
          const v = Math.hypot(lx.v, ly.v);
          if (v > 30) dir = [lx.v / v, ly.v / v];
          step(lk, Math.min(v / 4000, 0.18), dt, 300, 18);
          step(ls, aTo ? (pressed ? 1.07 : 1) : 0.85, dt, aTo ? 420 : 500, aTo ? 24 : 26);
          alpha = toward(alpha, aTo, dt, aTo ? 0.12 : 0.15);
          on = toward(on, 1, dt, 0.18);
        }
        if (!aTo && alpha <= 0) lt = -1;
        else if (Math.abs(lx.x - tx) + Math.abs(ly.x - ty) > 0.05 || Math.abs(lx.v) + Math.abs(ly.v) + Math.abs(lk.v) + Math.abs(ls.v) > 0.5 || Math.abs(lk.x) > 0.002
          || alpha !== aTo || on < 1) busy = true;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      els.forEach((_, i) => {
        const b = rects[i];
        // the reveal: a spring tween from where the tile was to where it is going
        const tw = tweens.current.get(i);
        if (tw) {
          const x = still ? 1 : Math.min(1, (t - tw.start) / REVEAL_MS);
          R[i] = tw.from + (tw.to - tw.from) * spring(x);
          if (x >= 1) { R[i] = tw.to; tweens.current.delete(i); } else busy = true;
        }
        let scale = 1;
        const ps = pulses.current.get(i);
        if (ps !== undefined) { const x = (t - ps) / 420; if (x >= 1) pulses.current.delete(i); else { scale = pulseAt(x); busy = true; } }

        const { n, ink, bg } = tiles[i];
        const ph = tex.get(`p${n}`), mk = tex.get(`m${n}`), c = rgb(ink), g = bg ? rgb(bg) : PAPER;
        if (!ph || !mk) return;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ph);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mk);
        const aspect = b.width / b.height;
        const cover = (ia: number) => (aspect > ia ? [1, ia / aspect] : [aspect / ia, 1]) as [number, number];
        gl.uniform4f(U.rect, (b.left - cb.left) * dpr, (b.top - cb.top) * dpr, b.width * dpr, b.height * dpr);
        gl.uniform2f(U.coverP, ...cover(aspectOf.get(`p${n}`) ?? 1));
        gl.uniform2f(U.coverM, ...cover(aspectOf.get(`m${n}`) ?? 1));
        gl.uniform1f(U.aspect, aspect);
        gl.uniform2f(U.size, b.width, b.height);
        gl.uniform1f(U.lensA, i === lt ? alpha : 0);
        if (i === lt) {
          // light swings up to 20 degrees with the lens's x position on the tile
          const ang = Math.atan2(-0.8, -0.6) + (lx.x / b.width - 0.5) * (40 * Math.PI / 180);
          gl.uniform2f(U.lens, lx.x, ly.x);
          gl.uniform2f(U.dir, dir[0], dir[1]);
          gl.uniform2f(U.light, Math.cos(ang), Math.sin(ang));
          gl.uniform1f(U.k, still ? 0 : Math.max(-0.1, Math.min(0.18, lk.x)));
          gl.uniform1f(U.lScale, ls.x);
          gl.uniform1f(U.on, on);
          gl.uniform1f(U.dpr, dpr);
        }
        const at = clicks.current.get(i) ?? [0.5, 0.5];
        gl.uniform2f(U.click, at[0], at[1]);
        gl.uniform3f(U.ink, c[0] / 255, c[1] / 255, c[2] / 255);
        gl.uniform3f(U.paper, g[0] / 255, g[1] / 255, g[2] / 255);
        gl.uniform1f(U.reveal, R[i]);
        gl.uniform1f(U.from, froms.current.get(i) ?? 0);
        gl.uniform1f(U.scale, scale);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      });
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
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) pulses.current.set(i, performance.now());
    kick.current();
  };

  return (
    <div ref={wall} className={`${f.wall} ${ready ? f.drawn : ""}`} data-drawn={ready || undefined} onClick={click}>
      {children}
      <canvas ref={canvas} className={f.canvas} aria-hidden="true" />
    </div>
  );
}
