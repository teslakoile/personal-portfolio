"use client";

import { motion } from "motion/react";
import { RECS, restOf } from "./data";
import { Face, Source } from "./parts";
import { useTabs } from "./useTabs";
import v from "./round2.module.css";

/**
 * E: the key sentence as a headline, the rest under it, and a large portrait
 * flush with the frame. The people sit in four ruled cells below. Changing
 * person wipes the new portrait up over the old one.
 */
export function Feature() {
  const { on, id, onKeyDown, tab, panel } = useTabs(RECS.length);
  return (
    <div className={v.feature}>
      <div className={v.fText}>
        {RECS.map((r, i) => (
          <div key={r.id} className={v.fPanel} {...panel(i)}>
            <blockquote>
              <p className={v.fKey}>{r.key}</p>
              <p className={v.body}>{restOf(r)}</p>
            </blockquote>
            <Source r={r} />
          </div>
        ))}
      </div>
      <div className={v.fShots} aria-hidden="true">
        {RECS.map((r, i) => <div key={r.id} className={v.fShot} data-on={i === on ? "" : undefined}><Face r={r} size={420} className={v.fill} /></div>)}
      </div>
      <div className={v.fPeople} role="tablist" aria-label="Recommendations by person" onKeyDown={onKeyDown}>
        {RECS.map((r, i) => (
          <button key={r.id} className={v.fPerson} {...tab(i)}>
            {i === on ? <motion.i layoutId={`${id}-mark`} className={v.fMark} transition={{ type: "spring", stiffness: 500, damping: 40 }} aria-hidden="true" /> : null}
            <Face r={r} size={48} />
            <span className={v.who}><b>{r.name}</b><small>{r.title}</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}
