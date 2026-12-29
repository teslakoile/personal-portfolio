"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { RECS, restOf } from "./data";
import { Face, Source } from "./parts";
import v from "./round2.module.css";

/**
 * G: one ruled row per person, in Experience's drawer grammar and on its
 * column rule. The key sentences read as a list; a row opens to the rest of
 * the recommendation, and its portrait opens with it.
 */
export function KeyLines() {
  const id = useId();
  const [open, setOpen] = useState<Record<string, boolean>>({ [RECS[0].id]: true });
  return (
    <div className={v.lines}>
      {RECS.map((r) => {
        const is = !!open[r.id];
        return (
          <div key={r.id} className={v.line} data-open={is ? "" : undefined}>
            <Face r={r} size={240} className={v.lineFace} />
            <div className={v.lineMain}>
              <button type="button" className={v.lineHead} aria-expanded={is} aria-controls={`${id}-${r.id}`} onClick={() => setOpen((o) => ({ ...o, [r.id]: !o[r.id] }))}>
                <span className={v.lineKey}>{r.key}</span>
                <span className={v.lineWho}><b>{r.name}</b>{r.title}</span>
                <ChevronDown size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
              <div className={v.lineClip} id={`${id}-${r.id}`} inert={!is}>
                <div><p className={v.body}>{restOf(r)}</p><Source r={r} /></div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
