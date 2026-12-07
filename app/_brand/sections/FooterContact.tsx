"use client";

import { useEffect, useRef, useState } from "react";
import { animate as tween, motion, stagger, useAnimate, useMotionValue, useReducedMotion } from "motion/react";
import { copySound } from "../../_home/sound";
import f from "./footer.module.css";

/**
 * The footer's email card: a line of copy over the address, with a coral
 * up-right arrow after it. A click copies the address (the mailto stays for
 * middle clicks and no script), with the site tooltip (Copy Address, then
 * Copied), a motion on the address and its arrow, and the copy sound.
 */

const EMAIL = "kyle.naranjo@gmail.com";
const LINE = "For work projects & everything else";

function useCopy() {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); } catch { return false; }
    copySound();
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1000);
    return true;
  };
  return { done, copy };
}

const svgProps = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** The arrow turns into a check as one stroke runs along a single path (the arrow's shaft, a
    curl from the tip onto a circle round the icon's centre, an arc
    counter-clockwise to the circle's left side, then the check), and only a
    window of it is drawn. The window starts as the whole shaft while the
    arrowhead folds into the tip, shrinks to a short segment that curls over
    the top and runs round the circle, and ends as exactly the check. Going
    counter-clockwise, the stroke arrives at the left side heading down, so it
    turns only 45 degrees into the check's first stroke. On the way back the
    same window runs in reverse. */
const R = Math.SQRT2 * 5;
const SHAFT = Math.hypot(10, 10);
const TOP = `M7 17 L17 7 C18.8 5.2 15.2 ${12 - R} 12 ${12 - R}`;
const LEFT = `A${R} ${R} 0 0 0 ${12 - R} 12`;
const CHECK_O = "L9.5 16.5 L19 7";
const CHECK_LEN = Math.hypot(9.5 - (12 - R), 4.5) + Math.hypot(9.5, 9.5);
const PATH = `${TOP} ${LEFT} ${CHECK_O}`;
const DURATION = 0.55;
const ARMS = ["M17 7 L7.5 7", "M17 7 L17 16.5"];
/** piecewise-linear lookup of y over the stops x at t */
const lerp = (x: number[], y: number[], t: number) => {
  let i = 0;
  while (i < x.length - 2 && t > x[i + 1]) i++;
  const k = Math.min(1, Math.max(0, (t - x[i]) / (x[i + 1] - x[i])));
  return y[i] + (y[i + 1] - y[i]) * k;
};

function ArrowCheck({ done, lead = 0 }: { done: boolean; /** seconds to wait before the arrow moves */ lead?: number }) {
  const duration = DURATION;
  const line = useRef<SVGPathElement>(null);
  const arms = useRef<(SVGPathElement | null)[]>([]);
  const [svg, run] = useAnimate<SVGSVGElement>();
  const p = useMotionValue(0);
  const still = useReducedMotion();
  useEffect(() => {
    // where the check starts along the path
    const pre = (line.current?.getTotalLength() ?? 0) - CHECK_LEN;
    // the window, [start, end] along the path: the shaft, an 8-unit stroke at
    // the curl, a 13-unit stroke mid-orbit where it moves fastest (stretch),
    // 8 units again as it reaches the check, then the check itself
    const lift = [SHAFT - 2, SHAFT + 6], land = [pre - 8, pre];
    const mid = (lift[0] + lift[1] + land[0] + land[1]) / 4;
    const stops = [0, 0.22, 0.5, 0.8, 1];
    const draw = (t: number) => {
      const a = lerp(stops, [0, lift[0], mid - 6.5, land[0], pre], t);
      const b = lerp(stops, [SHAFT, lift[1], mid + 6.5, land[1], pre + CHECK_LEN], t);
      line.current?.setAttribute("stroke-dasharray", `${b - a} 999`);
      line.current?.setAttribute("stroke-dashoffset", `${-a}`);
      const arm = Math.max(0, 1 - t / 0.15);
      arms.current.forEach((el) => {
        el?.setAttribute("stroke-dasharray", `${arm} 2`);
        el?.setAttribute("opacity", arm > 0.02 ? "1" : "0");
      });
    };
    draw(p.get());
    return p.on("change", draw);
  }, [p]);
  useEffect(() => {
    if (still) { p.set(done ? 1 : 0); return; }
    if (!done) {
      if (p.get() === 0) return;
      // the way back gets the same treatment: the check dips (anticipation),
      // the stroke runs the path in reverse on the same ease-in-out curve,
      // and the arrow lands with a small push along its own direction that
      // settles back (follow-through)
      run(svg.current, { scale: [1, 0.86, 1] }, { duration: 0.22, times: [0, 0.36, 1], ease: "easeOut" });
      const c = tween(p, 0, { duration, delay: lead + 0.07, ease: [0.4, 0, 0.2, 1] });
      c.then(() => run(svg.current, { x: [0, 2, 0], y: [0, -2, 0] }, { duration: 0.34, times: [0, 0.35, 1], ease: "easeOut" }));
      return () => c.stop();
    }
    // anticipation: the arrow pulls back against its own direction and
    // squashes a little, then the stroke sets off as it springs back
    run(svg.current, { x: [0, -2.5, 0], y: [0, 2.5, 0], scale: [1, 0.84, 1] }, { duration: 0.22, times: [0, 0.36, 1], ease: "easeOut", delay: lead });
    const c = tween(p, 1, { duration, delay: lead + 0.07, ease: [0.4, 0, 0.2, 1] });
    // overshoot: the finished check pops past full size and settles
    c.then(() => run(svg.current, { scale: [1, 1.16, 1] }, { duration: 0.3, times: [0, 0.35, 1], ease: "easeOut" }));
    return () => c.stop();
  }, [done, duration, lead, p, run, svg, still]);
  return (
    <span className={f.glyph} aria-hidden="true">
      <svg ref={svg} className={f.arrow} {...svgProps}>
        <path ref={line} d={PATH} />
        {ARMS.map((a, i) => <path key={a} ref={(el) => { arms.current[i] = el; }} d={a} pathLength={1} />)}
      </svg>
    </span>
  );
}

/** The address with an arrow; a click copies it. A lift runs through the
    letters left to right, into the arrow (each letter rises, dips a little
    below the line and settles), and the arrow winds up as the lift reaches
    it, so the two read as one motion. The arrow then turns into a check
    (ArrowCheck), and the tooltip turns to Copied with a small pop. After 1 s the check gives way to the
    arrow, and the tooltip stays hidden until the mouse leaves. */
const CHARS = Array.from(EMAIL);
const STEP = 0.006;
function CopyMail() {
  const { done, copy } = useCopy();
  const [quiet, setQuiet] = useState(false);
  const [scope, animate] = useAnimate<HTMLAnchorElement>();
  const still = useReducedMotion();
  const press = async () => {
    if (!still) {
      const chars = scope.current.querySelectorAll<HTMLElement>("[data-ch]");
      animate(chars, { y: [0, -6, 1.2, 0] }, { duration: 0.32, times: [0, 0.35, 0.75, 1], ease: "easeOut", delay: stagger(STEP) });
    }
    if (await copy()) setQuiet(true);
  };
  // the arrow waits for the lift to reach it
  const lead = still ? 0 : STEP * (CHARS.length - 1) + 0.02;
  return (
    <motion.a ref={scope} className={`${f.cardMail} ${f.mailArrow}`} href={`mailto:${EMAIL}`}
      onClick={(e) => { e.preventDefault(); press(); }} onPointerLeave={() => setQuiet(false)}
      data-tip={done ? "Copied" : "Copy Address"} data-on={done ? "" : undefined} data-quiet={quiet && !done ? "" : undefined}
      aria-label={done ? "Copied" : `Copy ${EMAIL}`}>
      <span className={f.chars} aria-hidden="true" data-chars>
        {CHARS.map((c, i) => <span key={i} data-ch>{c}</span>)}
      </span>
      <ArrowCheck done={done} lead={lead} />
    </motion.a>
  );
}

export function FooterContact() {
  return (
    <>
      <p className={f.cardLine}>{LINE}</p>
      <CopyMail />
    </>
  );
}
