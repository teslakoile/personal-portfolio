"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { RECS } from "./data";
import { Face, Quote, Source, Who } from "./parts";
import s from "./recs.module.css";

/** where a sheet rests, by its depth in the stack */
const REST = [
  { x: 0, y: 0, rotate: 0 },
  { x: 12, y: 9, rotate: 1.3 },
  { x: -11, y: 15, rotate: -1.5 },
  { x: 5, y: 21, rotate: 0.7 },
];
const n = RECS.length;
const EASE = [0.45, 0, 0.2, 1] as const;
/** the travelling sheet's whole move, and the point where it is clear of the stack */
const MOVE = 0.62;
const CLEAR = 0.46;

/**
 * D: the recommendations as a stack of letters. Next lifts the top sheet off to
 * the right and tucks it under the stack; Previous brings the bottom sheet
 * back the same way.
 */
export function LetterStack() {
  const box = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [st, setSt] = useState({ top: 0, moved: -1, by: 1, out: 0 });
  /** the travelling sheet has cleared the stack and taken its new place in it.
      A plain z-index switched by a timer: Motion applies a zIndex keyframe's
      last value on the first frame. */
  const [placed, setPlaced] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (by: 1 | -1) => {
    // the sheet clears the stack before it changes place in it
    const out = (box.current?.offsetWidth ?? 640) + 28;
    clearTimeout(timer.current);
    setPlaced(!!reduce);
    if (!reduce) timer.current = setTimeout(() => setPlaced(true), MOVE * CLEAR * 1000);
    setSt(({ top }) => {
      const next = (top + by + n) % n;
      return { top: next, moved: by > 0 ? top : next, by, out };
    });
  };
  return (
    <div className={s.tray}>
      <button type="button" className={`${s.arrow} ${s.prev}`} aria-label="Previous recommendation" onClick={() => go(-1)}><ChevronLeft size={18} strokeWidth={2} aria-hidden="true" /></button>
      <button type="button" className={`${s.arrow} ${s.next}`} aria-label="Next recommendation" onClick={() => go(1)}><ChevronRight size={18} strokeWidth={2} aria-hidden="true" /></button>
      <div ref={box} className={s.stack}>
        {RECS.map((r, i) => {
          const depth = (i - st.top + n) % n;
          const rest = REST[Math.min(depth, REST.length - 1)];
          const travels = st.moved === i;
          // going under: above the stack until clear. Coming back: under it until clear.
          const z = !travels || placed ? n - depth : st.by > 0 ? n + 1 : 0;
          return (
            <motion.figure
              key={r.id}
              className={s.sheet}
              style={{ zIndex: z }}
              inert={depth !== 0}
              initial={false}
              animate={travels
                ? { x: [null, st.out, rest.x], y: [null, -14, rest.y], rotate: [null, 5, rest.rotate] }
                : rest}
              transition={travels
                ? { duration: MOVE, times: [0, CLEAR, 1], ease: EASE }
                : { duration: 0.42, ease: EASE }}
            >
              <Quote r={r} className={s.letter} />
              <figcaption className={s.by}>
                <Face r={r} size={48} />
                <span><Who r={r} /><small>{r.title}</small></span>
                <Source r={r} />
              </figcaption>
            </motion.figure>
          );
        })}
      </div>
    </div>
  );
}
