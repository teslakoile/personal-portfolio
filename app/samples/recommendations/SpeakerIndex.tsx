"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { RECS } from "./data";
import { Face, Quote, Source } from "./parts";
import s from "./recs.module.css";

/** quotes up to this many words are set a size larger, so they fill the panel */
const SHORT = 45;

/**
 * A: one recommendation at reading size beside a ruled list of who wrote them.
 * The list is the site rail's grammar: the active row lifts to white with a
 * coral tick, and the tick slides between rows. Each row starts with the
 * person's portrait. Every quote sits in the same grid cell, so the section
 * keeps the height of the longest one.
 */
export function SpeakerIndex() {
  const [on, setOn] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = (on + by + RECS.length) % RECS.length;
    setOn(next);
    tabs.current[next]?.focus();
  };
  return (
    <div className={s.index}>
      <div className={s.stage}>
        {RECS.map((r, i) => (
          <div key={r.id} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} className={s.panel} data-on={i === on ? "" : undefined} inert={i !== on}>
            <Quote r={r} className={`${s.big} ${r.quote.split(" ").length <= SHORT ? s.short : ""}`} />
            <div className={s.panelFoot}>
              <span className={s.panelWho}><b>{r.name}</b>{r.title}</span>
              <Source r={r} />
            </div>
          </div>
        ))}
      </div>
      <div className={s.people} role="tablist" aria-label="Recommendations by person" onKeyDown={key}>
        {RECS.map((r, i) => (
          <button key={r.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`${id}-t${i}`} aria-controls={`${id}-p${i}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} className={s.person} onClick={() => setOn(i)}>
            {i === on ? <motion.i layoutId={`${id}-mark`} className={s.mark} transition={{ type: "spring", stiffness: 500, damping: 40 }} aria-hidden="true" /> : null}
            <Face r={r} size={104} />
            <span className={s.personText}><b>{r.name}</b><span>{r.title}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
