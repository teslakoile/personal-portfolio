"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

/** Selection, ids, and arrow keys for a row or column of tabs. */
export function useTabs(n: number) {
  const [on, setOn] = useState(0);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = (on + by + n) % n;
    setOn(next);
    refs.current[next]?.focus();
  };
  const tab = (i: number) => ({
    ref: (el: HTMLButtonElement | null) => { refs.current[i] = el; },
    type: "button" as const, role: "tab", id: `${id}-t${i}`, "aria-controls": `${id}-p${i}`,
    "aria-selected": i === on, tabIndex: i === on ? 0 : -1, onClick: () => setOn(i),
  });
  const panel = (i: number) => ({
    role: "tabpanel", id: `${id}-p${i}`, "aria-labelledby": `${id}-t${i}`,
    "data-on": i === on ? "" : undefined, inert: i !== on,
  });
  return { on, id, onKeyDown, tab, panel };
}
