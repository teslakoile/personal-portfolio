"use client";

import { useAnimationFrame, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";
import c from "./coverflow.module.css";

/**
 * Foil light that plays over a photo as it turns over: coral, peach, and
 * pale gold stripes and a hairline grating slide at different speeds and
 * angles, revealed by one ring that pulses outward from the click after a
 * bright core blooms there, like printed foil catching the light. It is mounted only on the centre card, only for the
 * click that turned it, and reads two clocks: the card's angle (brightest
 * when the card is edge-on) and the time since the click. It is quick and
 * faint by design: it peaks during the turn and is gone in about 0.65s. Each
 * frame writes CSS variables straight to the DOM, so nothing re-renders.
 */

type Props = {
  face: "front" | "back";
  angle: MotionValue<number>;
  seed: number;
  /** Where the click landed on this face, as fractions of its width and height. */
  x: number;
  y: number;
  /** True when the photo was clicked toward rather than turned over: the card faces the reader, so it gets a steadier base light. */
  arrive?: boolean;
};

export function Light(p: Props) {
  return <Foil {...p} />;
}

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const easeOut = (t: number) => 1 - (1 - clamp(t)) ** 3;
const easeOutCubic = easeOut;
const easeOutQuart = (t: number) => 1 - (1 - clamp(t)) ** 4;
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;

/** How far the card is from facing the reader, 0 to 180 degrees. */
function away(a: number) {
  const r = ((a % 360) + 360) % 360;
  return Math.abs(r > 180 ? r - 360 : r);
}

/** A small seeded generator, so one click's light is repeatable and the next click's differs. */
function rng(seed: number) {
  let s = Math.floor(seed * 2 ** 31) || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const set = (el: HTMLElement | null, vars: Record<string, string | number>) => {
  if (!el) return;
  for (const k in vars) el.style.setProperty(k, String(vars[k]));
};

/* ------------------------------------------------------------------ foil */

function Foil({ face, angle, seed, x, y, arrive = false }: Props) {
  const root = useRef<HTMLSpanElement>(null);
  // stripe angles and drift speeds differ from click to click
  const [look] = useState(() => {
    const r = rng(seed);
    return { a1: 100 + r() * 30, a2: 35 + r() * 30, v1: 0.6 + r() * 0.5, v2: -(0.9 + r() * 0.6) };
  });

  useEffect(() => set(root.current, { "--a1": `${String(look.a1)}deg`, "--a2": `${String(look.a2)}deg` }), [look]);

  useAnimationFrame((time) => {
    const s = time / 1000;
    const m = away(angle.get());
    const edge = Math.sin(rad(m));
    // progress through the turn, 0 to 1 whichever way it is going
    const turn = m / 180;
    // envelope: eases out on the way in (fast start, soft landing at full),
    // then eases in and out on the way down; the whole effect is over by about 0.65s
    const rise = easeOut(s / 0.06);
    const fall = 1 - easeInOutSine((s - 0.3) / 0.35);
    const level = clamp(rise * fall * ((arrive ? 0.6 : 0.42) + 0.6 * edge));
    // one ring of light pulses outward from the click, widening and fading as it travels,
    // easing out so it slows as it reaches the edges
    const p1 = easeOutCubic(s / 0.5);
    // a bright core blooms at the click and fades as the first ring leaves it
    const core = 1 - easeOut(s / 0.24);
    // the stripes drift on eased time, so they slow to a stop as the light fades instead of halting
    const drift = 0.6 * easeOutQuart(s / 0.6);
    set(root.current, {
      // the pulse starts where the card was clicked and stays there; it ignores the pointer afterwards
      "--lx": `${(x * 100).toFixed(1)}%`,
      "--ly": `${(y * 100).toFixed(1)}%`,
      "--lv": level.toFixed(3),
      "--r1": `${(p1 * 105).toFixed(1)}%`,
      "--w1": `${(5 + p1 * 8).toFixed(1)}%`,
      "--m1": (1 - p1 ** 2).toFixed(3),
      "--g": core.toFixed(3),
      "--gr": `${(8 + 30 * easeOut(s / 0.3)).toFixed(1)}%`,
      // the wide bands and the grating slide at different rates and against each other
      "--p1": `${(turn * 260 + drift * 160 * look.v1).toFixed(1)}px`,
      "--p2": `${(turn * -70 + drift * 50 * look.v2).toFixed(2)}px`,
      "--p3": `${clamp(10 + turn * 55 + drift * 40, 0, 100).toFixed(1)}%`,
    });
  });

  return (
    <span ref={root} className={`${c.foil} ${face === "back" ? c.foilBack : ""}`} aria-hidden="true">
      <span className={c.foilWide} />
      <span className={c.foilFine} />
      <span className={c.foilSheen} />
      <span className={c.foilGlare} />
    </span>
  );
}
