"use client";

import type { CSSProperties } from "react";
import { RECS, restOf } from "./data";
import { Face, Source } from "./parts";
import { useTabs } from "./useTabs";
import v from "./round2.module.css";

/**
 * F: a full-width band of portraits, one open at a time. The open one widens
 * and its recommendation sits beside it, so the band is always full and every
 * person stays in view. On a phone the band stacks into rows that unfold.
 */
export function PortraitRow() {
  const { onKeyDown, tab, panel, on } = useTabs(RECS.length);
  return (
    <div className={v.band} role="tablist" aria-label="Recommendations by person" onKeyDown={onKeyDown} style={{ "--n": RECS.length } as CSSProperties}>
      {RECS.map((r, i) => (
        <div key={r.id} className={v.slot} data-on={i === on ? "" : undefined} role="presentation">
          <button className={v.slotFace} {...tab(i)}>
            <Face r={r} size={402} className={v.fill} />
            <span className={v.who}><b>{r.name}</b><small>{r.title}</small></span>
          </button>
          <div className={v.slotClip}>
            <div className={v.slotPanel} {...panel(i)}><blockquote><p className={v.slotKey}>{r.key}</p><p className={v.body}>{restOf(r)}</p></blockquote><Source r={r} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
