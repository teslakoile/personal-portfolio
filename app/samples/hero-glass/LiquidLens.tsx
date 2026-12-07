"use client";

/* eslint-disable @next/next/no-img-element -- same plain <img> the hero uses; it doubles as the GL texture */
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { animate, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "motion/react";
import { spreadSound } from "@/app/_home/sound";
import s from "./glass.module.css";

/**
 * Liquid glass lens over the hero portrait, drawn with WebGL.
 *
 * A small canvas (CANVAS css px square) follows the pointer and draws one
 * lens: a nearly flat centre at 1.08x, an 18px convex bezel that bends the
 * photo inward by Snell's law (IOR 1.5), R/G/B bent by slightly different
 * amounts at the rim, a hairline specular rim lit from the top left, and a
 * soft drop shadow. By default the lens stays a perfect circle; with
 * `stretch` it stretches up to 18% along its direction of travel and settles
 * with a small squash. With `dither` (the dithered twin of the photo), the
 * glass shows the photo in the dithered style while the photo around it
 * stays clear. GL starts on the first mouse hover, so touch visitors
 * never pay for it, and a frame is drawn only when a value changes.
 */

const SRC = "/hero/portrait-hero-clear.webp";
const ALT = "Kyle Naranjo at the Golden Gate Bridge";
const CANVAS = 260;
const RADIUS = 75; // default; the bezel and refraction depth scale with it
const IMG_W = 1500;
const IMG_H = 1772;
const PAGE_BG = [0xfa / 255, 0xf8 / 255, 0xf5 / 255];

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uTex2;  // the style seen through the glass
uniform vec2 uCentre;   // lens centre in photo css px
uniform vec2 uPhoto;    // drawn photo size in css px
uniform vec2 uOff;      // drawn photo's top left in the box, nonzero when \`fill\` crops it
uniform vec2 uL;        // unit light direction (y down)
uniform vec2 uDir;      // unit stretch direction
uniform vec3 uBg;       // page colour, seen through the glass past the photo
uniform float uR, uB, uT, uK, uOn, uMag, uDpr, uScale, uAlpha, uHalf, uSizePx;
uniform float uSwap;     // 1 while a click has spread the dither: the glass shows uTex instead
out vec4 o;

// uK = 0 is a circle; uK > 0 stretches along uDir, uK < 0 squashes
float sdLens(vec2 p) {
  vec2 q = vec2(dot(p, uDir), dot(p, vec2(-uDir.y, uDir.x)));
  q /= vec2(1.0 + uK, 1.0 - uK * 0.6);
  return (length(q) - uR) * min(1.0 + uK, 1.0 - uK * 0.6);
}

vec3 photo(vec2 at) {
  vec2 uv = (at - uOff) / uPhoto;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return uBg;
  return uSwap > 0.5 ? texture(uTex, uv).rgb : texture(uTex2, uv).rgb;
}

void main() {
  vec2 raw = vec2(gl_FragCoord.x, uSizePx - gl_FragCoord.y) / uDpr - uHalf;
  vec2 p = raw / uScale;
  float d = sdLens(p);
  float px = 1.0 / (uDpr * uScale);

  float a = clamp(0.5 - d / px, 0.0, 1.0);
  float ds = sdLens(p - vec2(0.0, 6.0));
  float shadow = 0.24 * exp(-pow(max(ds + 4.0, 0.0) / 14.0, 2.0));
  if (a <= 0.0) { o = vec4(0.0, 0.0, 0.0, shadow * uAlpha); return; }

  vec2 e = vec2(0.5, 0.0);
  vec2 n = normalize(vec2(sdLens(p + e.xy) - sdLens(p - e.xy),
                          sdLens(p + e.yx) - sdLens(p - e.yx)) + 1e-6);

  // convex squircle bezel h(u) = (1 - (1-u)^4)^(1/4), u = 0 at the rim
  float u = clamp(-d / uB, 0.02, 1.0);
  float w = 1.0 - u;
  float w3 = w * w * w;
  float slope = w3 / pow(max(1.0 - w3 * w, 1e-4), 0.75);
  float ti = atan(slope);
  float tt = asin(sin(ti) / 1.5);
  float off = uT * tan(ti - tt) * uOn;

  vec3 disp = vec3(0.92, 1.0, 1.08);
  vec3 col;
  col.r = photo(uCentre + (raw - n * off * disp.r) / uMag).r;
  col.g = photo(uCentre + (raw - n * off * disp.g) / uMag).g;
  col.b = photo(uCentre + (raw - n * off * disp.b) / uMag).b;

  float lit = max(dot(n, uL), 0.0);
  float back = max(dot(n, -uL), 0.0);
  float rim = smoothstep(1.6 * px + 0.6, 0.0, -d);
  float spec = pow(lit, 3.0) + 0.5 * pow(back, 3.0);
  col += rim * spec * 1.1;
  col += w * w * 0.16 * pow(lit, 2.0) + w * w * 0.06 * pow(back, 2.0);
  col += 0.03 * uOn;
  col *= 1.0 - 0.10 * w * w * back;

  float alpha = a + shadow * (1.0 - a);
  o = vec4(col * a, alpha) * uAlpha;
}`;

type Gl = {
  gl: WebGL2RenderingContext;
  u: Record<string, WebGLUniformLocation | null>;
};

/** Uploads an image to a texture unit. A dither must skip mipmaps: averaging
 *  its 6px cells turns it back into a smooth photo, so it samples level 0. */
function upload(gl: WebGL2RenderingContext, unit: number, img: HTMLImageElement, mips: boolean) {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function initGl(canvas: HTMLCanvasElement, radius: number, img: HTMLImageElement, img2?: HTMLImageElement): Gl | null {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const x = gl.createShader(type)!;
    gl.shaderSource(x, src);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x));
    return x;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  upload(gl, 0, img, true);
  upload(gl, 1, img2 ?? img, !img2);

  const names = ["uTex", "uTex2", "uCentre", "uPhoto", "uL", "uDir", "uK", "uBg", "uR", "uB", "uT", "uOn",
    "uMag", "uDpr", "uScale", "uAlpha", "uHalf", "uSizePx", "uSwap", "uOff"];
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(u.uTex, 0);
  gl.uniform1i(u.uTex2, 1);
  gl.uniform3fv(u.uBg, PAGE_BG);
  gl.uniform1f(u.uR, radius);
  gl.uniform1f(u.uB, 18 * radius / RADIUS);
  gl.uniform1f(u.uT, 34 * radius / RADIUS);
  gl.uniform1f(u.uMag, 1.08);
  gl.uniform1f(u.uHalf, CANVAS / 2);
  gl.uniform2f(u.uDir, 1, 0);
  gl.clearColor(0, 0, 0, 0);
  return { gl, u };
}

/**
 * `fill` makes the lens fill its parent, with the photo covering it from the
 * top (the landing hero's photo cell); without it the lens is the photo's
 * own size. The dither loads on the first hover or tap, so a visitor who never
 * touches the photo never downloads it.
 */
export function LiquidLens({ stretch = false, dither, radius = RADIUS, fill = false }: { stretch?: boolean; dither?: string; radius?: number; fill?: boolean } = {}) {
  const [armed, setArmed] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const ditherImg = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<Gl | null>(null);
  const starting = useRef(false);
  const rect = useRef<DOMRect | null>(null);
  const client = useRef({ x: 0, y: 0 });
  const hovering = useRef(false);
  const raf = useRef(0);
  const dir = useRef({ x: 1, y: 0 });
  const reduce = useReducedMotion();

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 520, damping: 30, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 520, damping: 30, mass: 0.6 });
  const kTarget = useMotionValue(0);
  const k = useSpring(kTarget, { stiffness: 300, damping: 18 });
  const scale = useMotionValue(0.6);
  const alpha = useMotionValue(0);
  const on = useMotionValue(0);
  // click to spread the dither over the whole photo: a circle that grows from
  // the lens out past the farthest corner. 0 hides it. A second click grows a
  // hole of clear photo from the lens the same way (`hole`), so both clicks
  // spread outward from where you clicked.
  const spread = useMotionValue(0);
  const hole = useMotionValue(0);
  const origin = useRef({ x: 0, y: 0 });
  const spreadOn = useRef(false);
  const run = useRef<{ stop: () => void } | null>(null);

  // the latest values, read by draw() so it never closes over stale hook state
  const live = useRef({ reduce, stretch, sx, sy, x, y, radius, fill });
  useEffect(() => { live.current = { reduce, stretch, sx, sy, x, y, radius, fill }; });

  useEffect(() => {
    const draw = () => {
      raf.current = 0;
      const g = glRef.current;
      const c = canvas.current;
      const r = rect.current;
      if (!g || !c || !r) return;
      const { gl, u } = g;
      const L = live.current;
      const px = (L.reduce ? L.x : L.sx).get();
      const py = (L.reduce ? L.y : L.sy).get();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = Math.round(CANVAS * dpr);
      if (c.width !== size) { c.width = size; c.height = size; }
      c.style.transform = `translate3d(${px - CANVAS / 2}px, ${py - CANVAS / 2}px, 0)`;

      // light swings up to 20 degrees with the lens's x position on the photo
      const ang = Math.atan2(-0.8, -0.6) + ((px / r.width) - 0.5) * (40 * Math.PI / 180);
      gl.viewport(0, 0, size, size);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uCentre, px, py);
      // with \`fill\` the photo covers the box from the top, as object-fit:
      // cover with object-position 50% 0 lays it out
      const k0 = L.fill ? Math.max(r.width / IMG_W, r.height / IMG_H) : r.width / IMG_W;
      const dw = IMG_W * k0;
      gl.uniform2f(u.uPhoto, dw, IMG_H * k0);
      gl.uniform2f(u.uOff, (r.width - dw) / 2, 0);
      gl.uniform2f(u.uL, Math.cos(ang), Math.sin(ang));
      gl.uniform2f(u.uDir, dir.current.x, dir.current.y);
      gl.uniform1f(u.uK, L.stretch && !L.reduce ? Math.max(-0.1, Math.min(0.18, k.get())) : 0);
      gl.uniform1f(u.uOn, on.get());
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uScale, scale.get());
      gl.uniform1f(u.uAlpha, alpha.get());
      gl.uniform1f(u.uSizePx, size);
      // while the dither is spread, the glass shows the clear photo; a click
      // starts either circle at the lens's radius, so the swap lines up
      gl.uniform1f(u.uSwap, spreadOn.current ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const schedule = () => { if (!raf.current) raf.current = requestAnimationFrame(draw); };

    // stretch follows the spring's velocity; direction holds below 30 px/s
    const follow = () => {
      if (live.current.stretch && !live.current.reduce) {
        const vx = sx.getVelocity();
        const vy = sy.getVelocity();
        const v = Math.hypot(vx, vy);
        if (v > 30) dir.current = { x: vx / v, y: vy / v };
        kTarget.set(Math.min(v / 4000, 0.18));
      }
      schedule();
    };
    const offs = [
      sx.on("change", follow), sy.on("change", follow),
      x.on("change", schedule), y.on("change", schedule),
      k.on("change", schedule), scale.on("change", schedule),
      alpha.on("change", schedule), on.on("change", schedule), spread.on("change", schedule),
      hole.on("change", schedule),
    ];

    // a scroll moves the photo under a still pointer without a pointer event
    const onScroll = () => {
      if (!hovering.current || !wrap.current) return;
      const r = wrap.current.getBoundingClientRect();
      rect.current = r;
      const { x: cx, y: cy } = client.current;
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) { leaveLens(); return; }
      x.set(cx - r.left);
      y.set(cy - r.top);
    };
    const leaveLens = () => {
      hovering.current = false;
      animate(scale, 0.85, { duration: 0.15 });
      animate(alpha, 0, { duration: 0.15 });
      kTarget.set(0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const lost = (e: Event) => { e.preventDefault(); glRef.current = null; starting.current = false; };
    const c = canvas.current;
    c?.addEventListener("webglcontextlost", lost);
    return () => {
      offs.forEach((off) => off());
      window.removeEventListener("scroll", onScroll);
      c?.removeEventListener("webglcontextlost", lost);
      cancelAnimationFrame(raf.current);
    };
  }, [sx, sy, x, y, k, kTarget, scale, alpha, on, spread, hole]);

  // the dither shows inside the spread circle and outside the hole
  useEffect(() => {
    const paint = () => {
      const el = ditherImg.current;
      if (!el) return;
      const { x: ox, y: oy } = origin.current;
      const h = Math.max(0, hole.get());
      el.style.clipPath = `circle(${Math.max(0, spread.get())}px at ${ox}px ${oy}px)`;
      const m = h > 0 ? `radial-gradient(circle ${h}px at ${ox}px ${oy}px, transparent ${h}px, #000 ${h + 0.5}px)` : "none";
      el.style.maskImage = m;
      el.style.setProperty("-webkit-mask-image", m);
    };
    const offs = [spread.on("change", paint), hole.on("change", paint)];
    return () => offs.forEach((off) => off());
  }, [spread, hole]);

  /** Distance from (px, py) to the photo's farthest corner. */
  const far = (px: number, py: number) => {
    const r = rect.current;
    if (!r) return 0;
    return Math.max(Math.hypot(px, py), Math.hypot(r.width - px, py),
      Math.hypot(px, r.height - py), Math.hypot(r.width - px, r.height - py));
  };

  const toggle = async (e: MouseEvent<HTMLDivElement>) => {
    if (!dither) return;
    rect.current = e.currentTarget.getBoundingClientRect();
    const target = e.currentTarget;
    if (!armed) setArmed(true);
    await ready();
    rect.current = target.getBoundingClientRect();
    const px = e.clientX - rect.current.left;
    const py = e.clientY - rect.current.top;
    const to = far(px, py);
    // the standard ease in and out, as on the footer tiles (FooterWall); it
    // eases the circle's area, not its radius, so the photo fills at the pace
    // of the curve instead of mostly in the first third
    const ease = reduce ? { duration: 0 } : { duration: 0.5, ease: [0.4, 0, 0.2, 1] as const };
    const grow = (mv: MotionValue<number>) => (p: number) => mv.set(Math.sqrt(radius ** 2 + (to ** 2 - radius ** 2) * p));
    run.current?.stop();
    origin.current = { x: px, y: py };
    spreadOn.current = !spreadOn.current;
    spreadSound(spreadOn.current);
    if (spreadOn.current) {
      // the dither grows from the lens over the photo
      hole.jump(0);
      spread.jump(radius);
      run.current = animate(0, 1, { ...ease, onUpdate: grow(spread) });
    } else {
      // the clear photo grows from the lens through the dither, then the
      // dither is hidden
      spread.jump(to);
      hole.jump(radius);
      run.current = animate(0, 1, { ...ease, onUpdate: grow(hole), onComplete: () => { spread.jump(0); hole.jump(0); } });
    }
  };

  /** Resolves once the dither <img> has mounted (after `armed`) and decoded. */
  const ready = async () => {
    if (!dither) return undefined;
    for (let i = 0; i < 60 && !ditherImg.current; i++) await new Promise((f) => requestAnimationFrame(f));
    const el = ditherImg.current;
    if (el) { try { await el.decode(); } catch { /* already decoded, or failed */ } }
    return el ?? undefined;
  };

  const start = async () => {
    if (glRef.current || starting.current || !canvas.current || !imgRef.current) return;
    starting.current = true;
    try { await imgRef.current.decode(); } catch { /* already decoded */ }
    const second = await ready();
    glRef.current = initGl(canvas.current, radius, imgRef.current, second);
    if (!glRef.current) starting.current = false;
    scale.set(scale.get()); // force a first draw
  };

  const place = (e: PointerEvent<HTMLDivElement>) => {
    const r = rect.current;
    if (!r) return;
    client.current = { x: e.clientX, y: e.clientY };
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const enter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovering.current = true;
    rect.current = e.currentTarget.getBoundingClientRect();
    client.current = { x: e.clientX, y: e.clientY };
    const px = e.clientX - rect.current.left;
    const py = e.clientY - rect.current.top;
    x.jump(px); y.jump(py); sx.jump(px); sy.jump(py);
    kTarget.jump(0); k.jump(0);
    if (!armed) setArmed(true);
    void start();
    if (reduce) {
      scale.set(1); alpha.set(1); on.set(1);
      return;
    }
    scale.jump(0.6);
    on.jump(0);
    animate(scale, 1, { type: "spring", stiffness: 420, damping: 24 });
    animate(alpha, 1, { duration: 0.12 });
    animate(on, 1, { duration: 0.18, ease: "easeOut" });
  };

  const leave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovering.current = false;
    if (reduce) { alpha.set(0); return; }
    animate(scale, 0.85, { duration: 0.15 });
    animate(alpha, 0, { duration: 0.15 });
    kTarget.set(0);
  };

  const press = (to: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !hovering.current || reduce) return;
    animate(scale, to, { type: "spring", stiffness: 500, damping: 26 });
  };

  return (
    <div ref={wrap} className={fill ? `${s.liquid} ${s.liquidFill}` : s.liquid} onPointerEnter={enter} onPointerMove={place}
      onPointerLeave={leave} onPointerDown={press(1.07)} onPointerUp={press(1)} onClick={toggle}>
      <img ref={imgRef} src={SRC} alt={ALT} width={IMG_W} height={IMG_H} draggable={false} />
      {dither && armed ? (
        <img ref={ditherImg} src={dither} alt="" aria-hidden="true" width={IMG_W} height={IMG_H}
          draggable={false} className={s.liquidSrc} />
      ) : null}
      <canvas ref={canvas} className={s.liquidCanvas} aria-hidden="true"
        style={{ width: CANVAS, height: CANVAS }} />
    </div>
  );
}

