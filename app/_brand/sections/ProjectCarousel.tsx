"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import s from "./sections.module.css";

/** The landing page's projects, three at a time (two in a narrow column, one
    on a phone; the CSS sets --vis). It steps one card at a time and loops: the
    first cards are repeated after the last, and the track jumps back to the
    start without a transition once it lands on the repeats.

    It moves on its own every ROTATE ms. The active dot's fill is a CSS
    animation of that length, and its end is what advances the track, so the
    rotation pauses with the animation: while the pointer is over the section,
    while keyboard focus is inside it, while it is off screen, and while the tab is
    hidden. With reduced motion the dot does not animate and nothing moves on
    its own. The arrows, the dots, and a swipe step it by hand. */
const ROTATE = 6000;
const MAX_VIS = 3;

/** How the bar under the cards shows the position and the rotation's timer,
    compared at /samples/projects-entry. */
export type Indicator = "dots" | "pill" | "bare" | "counter" | "segments" | "tabs" | "marks";
const pad = (x: number) => String(x).padStart(2, "0");
/** "on": rotates, pausing on hover and keyboard focus. "controlled": also a
    Play/Pause button, and any arrow, segment, or swipe stops it for good.
    "pausable": the button only; a step by hand keeps the rotation going.
    "off": never moves on its own; the current segment is solid. */
export type Autoplay = "on" | "pausable" | "controlled" | "off";
/** where prev and next sit: on the frame's side edges, or in the row under the cards */
export type Arrows = "edges" | "below";

export function ProjectCarousel({ items, indicator = "dots", autoplay = "on", arrows = "edges", row = false, end, children }: { items: { name: string; mark: string }[]; indicator?: Indicator; autoplay?: Autoplay; arrows?: Arrows; /** `end` sits at the right of the controls' row, not under it */ row?: boolean; /** centred under the indicator */ end?: ReactNode; children: ReactNode[] }) {
  const n = children.length;
  const [i, setI] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [vis, setVis] = useState(MAX_VIS);
  const [paused, setPaused] = useState(false);
  const [away, setAway] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [stopped, setStopped] = useState(autoplay === "off");
  const root = useRef<HTMLDivElement>(null);
  const hover = useRef(false);
  const focus = useRef(false);
  const swipe = useRef<number | null>(null);

  const sync = () => setPaused(hover.current || focus.current);

  // --vis comes from the CSS, so the server render and the breakpoints agree
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setVis(Number(getComputedStyle(el).getPropertyValue("--vis")) || MAX_VIS);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const vh = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", vh);
    return () => { ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vh); };
  }, []);

  const go = useCallback((to: number) => {
    if (to < 0) {
      // from the first card back: jump to the repeats, then step back once
      setAnimate(false);
      setI(n);
      requestAnimationFrame(() => requestAnimationFrame(() => { setAnimate(true); setI(n - 1); }));
      return;
    }
    setAnimate(true);
    setI(Math.min(to, n));
  }, [n]);

  // a step by hand; under "controlled" it ends the rotation for good
  const step = (to: number) => {
    if (autoplay === "controlled") setStopped(true);
    go(to);
  };

  // landed on the repeats of the first cards: jump back to the real ones
  const landed = () => {
    if (i < n) return;
    setAnimate(false);
    setI(0);
    requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
  };

  const at = i % n;
  const cards = [...children, ...children.slice(0, MAX_VIS)];
  // the timer: a fill that runs for one rotation; its end advances the carousel
  const timer = stopped
    ? <i key={i} className={s.carTimer} data-done="" />
    : <i key={i} className={s.carTimer} data-run={paused || away || tabHidden ? undefined : ""} style={{ animationDuration: `${ROTATE}ms` }} onAnimationEnd={() => go(i + 1)} />;

  return (
    <div
      ref={root}
      className={s.car}
      role="region"
      aria-roledescription="carousel"
      aria-label="Projects"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { hover.current = true; sync(); } }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") { hover.current = false; sync(); } }}
      // keyboard focus pauses; a mouse click on a dot or arrow leaves focus on
      // it, and that must not stop the rotation for good
      onFocus={(e) => { focus.current = e.target.matches(":focus-visible"); sync(); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { focus.current = false; sync(); } }}
    >
      {/* the arrows sit on the frame's left and right rules, at the middle of the cards' height */}
      <div className={s.carStage}>
      {arrows === "edges" ? <>
        <button type="button" className={`${s.carArrow} ${s.carPrev}`} aria-label="Previous project" onClick={() => step(i - 1)}><ChevronLeft size={20} strokeWidth={2} aria-hidden="true" /></button>
        <button type="button" className={`${s.carArrow} ${s.carNext}`} aria-label="Next project" onClick={() => step(i + 1)}><ChevronRight size={20} strokeWidth={2} aria-hidden="true" /></button>
      </> : null}
      <div className={s.carView}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") swipe.current = e.clientX; }}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > 40) step(dx < 0 ? i + 1 : i - 1);
        }}
        onPointerCancel={() => { swipe.current = null; }}
      >
        <div className={s.carTrack} data-still={animate ? undefined : ""} style={{ "--i": i } as CSSProperties} onTransitionEnd={(e) => { if (e.target === e.currentTarget) landed(); }}>
          {cards.map((c, k) => {
            const shown = k >= i && k < i + vis;
            return (
              <div key={k} className={s.carCell} inert={!shown} aria-hidden={k >= n ? true : undefined}
                role={k < n ? "group" : undefined} aria-roledescription={k < n ? "slide" : undefined} aria-label={k < n ? `${k + 1} of ${n}` : undefined}>
                {c}
              </div>
            );
          })}
        </div>
      </div>
      </div>
      <div className={s.carBar} data-ind={indicator === "bare" ? "pill" : indicator} data-row={row ? "" : undefined} data-play={autoplay === "controlled" && indicator !== "pill" && indicator !== "bare" ? "" : undefined}>
        {indicator === "pill" || indicator === "bare" ? (
          // Apple's pattern: the dots in a grey pill, the current one a track
          // that fills, and round grey buttons beside it
          <div className={s.carCtl}>
            <div className={s.carPill} data-bare={indicator === "bare" ? "" : undefined}>
              {items.map((it, k) => (
                <button key={it.name} type="button" className={s.carPillDot} aria-label={`Show ${it.name}`} aria-current={k === at ? "true" : undefined} onClick={() => step(k)}>
                  <span className={s.carMark}>{k === at ? timer : null}</span>
                </button>
              ))}
            </div>
            {autoplay === "pausable" || autoplay === "controlled" ? (
              <button type="button" className={s.carRound} aria-label={stopped ? "Play the carousel" : "Pause the carousel"} onClick={() => setStopped((x) => !x)}>
                {stopped ? <Play size={16} strokeWidth={2} fill="currentColor" aria-hidden="true" /> : <Pause size={16} strokeWidth={2} fill="currentColor" aria-hidden="true" />}
              </button>
            ) : null}
            {arrows === "below" ? <>
              <button type="button" className={s.carRound} aria-label="Previous project" onClick={() => step(i - 1)}><ChevronLeft size={18} strokeWidth={2.25} aria-hidden="true" /></button>
              <button type="button" className={s.carRound} aria-label="Next project" onClick={() => step(i + 1)}><ChevronRight size={18} strokeWidth={2.25} aria-hidden="true" /></button>
            </> : null}
          </div>
        ) : indicator === "counter" ? (
          <>
            <span className={s.carRule} aria-hidden="true">{timer}</span>
            <span className={s.carCount} aria-live="polite"><b>{pad(at + 1)}</b> / {pad(n)}</span>
          </>
        ) : (
          <div className={indicator === "segments" ? s.carSegs : indicator === "tabs" ? s.carTabs : indicator === "marks" ? s.carMarks : s.carDots}>
            {items.map((it, k) => (
              <button key={it.name} type="button" className={indicator === "segments" ? s.carSeg : indicator === "tabs" ? s.carTab : indicator === "marks" ? s.carMk : s.carDot}
                aria-label={indicator === "tabs" ? undefined : `Show ${it.name}`} aria-current={k === at ? "true" : undefined} onClick={() => step(k)}>
                {indicator === "tabs" ? <>{it.name}<span className={s.carLine}>{k === at ? timer : null}</span></>
                  : indicator === "marks" ? <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/projects/marks/${it.mark}`} alt="" />
                    <span className={s.carLine}>{k === at ? timer : null}</span>
                  </>
                  : <span className={indicator === "segments" ? s.carLine : s.carMark}>{k === at ? timer : null}</span>}
              </button>
            ))}
          </div>
        )}
        {autoplay === "controlled" && indicator !== "pill" && indicator !== "bare" ? (
          <button type="button" className={s.carPlay} aria-label={stopped ? "Play the carousel" : "Pause the carousel"} onClick={() => setStopped((x) => !x)}>
            {stopped ? <Play size={14} strokeWidth={2} aria-hidden="true" /> : <Pause size={14} strokeWidth={2} aria-hidden="true" />}
          </button>
        ) : null}
        {indicator === "tabs" ? <span className={s.carTabNow} aria-hidden="true">{items[at].name} <span>{at + 1} / {n}</span></span> : null}
        {end}
      </div>
    </div>
  );
}
