"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Kbd } from "../../kyllm-ui/kit";
import { KyllmLive } from "../../kyllm-ui/rig/KyllmLive";
import { openKyllm } from "./events";
import h from "./hero.module.css";

/*
 * KYLLM promoted in the hero, under the contact links (the bar, picked
 * 2026-10-14 over question pills and a one-line link): a composer-like bar
 * that types example questions. A click opens the bottom-right sheet with the
 * whole question shown in its composer, ready to send.
 */

const QUESTIONS = [
  "Who is Kyle and what does he do?",
  "Can you give me a quick summary of Kyle's experience?",
  "What tools and languages does he use most?",
];

/** Holds each question, clears it, types the next. Starts on the first one in
    full, so the server render and reduced motion both show a whole question.
    While `paused` (the pointer is on the bar), a whole question stays put. */
function useTypewriter(items: string[], paused: boolean) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(items[0].length);
  const [phase, setPhase] = useState<"type" | "hold" | "clear">("hold");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const full = items[i].length;
    const id = phase === "type"
      ? setTimeout(() => (n < full ? setN(n + 1) : setPhase("hold")), n === 0 ? 400 : 38 + Math.random() * 40)
      : phase === "hold"
        ? (paused ? undefined : setTimeout(() => setPhase("clear"), 2400))
        : setTimeout(() => { if (n > 0) setN(n - 1); else { setI((i + 1) % items.length); setPhase("type"); } }, 16);
    return () => clearTimeout(id);
  }, [i, n, phase, items, paused]);
  return { q: items[i], shown: items[i].slice(0, n), typing: phase !== "hold" };
}

export function KyllmPromo() {
  const [hover, setHover] = useState(false);
  const { q, shown, typing } = useTypewriter(QUESTIONS, hover);
  // a question too long for the bar ends in an ellipsis; hovering shows it whole in the site tooltip
  const text = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    const check = () => setCut(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown]);
  return (
    <div className={`${h.tokens} ${h.promo}`} data-kyllm-avoid="always">
      <button type="button" className={h.promoBar} data-primary onClick={() => openKyllm(q)} aria-label={`Ask KYLLM: ${q}`}
        data-tip={cut && !typing ? q : undefined} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
        <KyllmLive mood={typing ? "typing" : "idle"} size={30} />
        <span ref={text} className={h.promoQ}>{shown}<i className={h.promoCaret} aria-hidden="true" /></span>
        <Kbd>⌘K</Kbd>
        <span className={h.promoGo} aria-hidden="true"><ArrowRight size={15} strokeWidth={2} /></span>
      </button>
    </div>
  );
}
