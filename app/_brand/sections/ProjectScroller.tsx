"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { flowTick } from "../../_home/sound";
import s from "./sections.module.css";

/**
 * The landing page's projects as a horizontal scroller, scrolled the way the
 * blog's Coverflow is (app/blog/render/Coverflow.tsx): a real scroll container
 * with CSS scroll snap, so the browser runs a trackpad or touch scroll, its
 * momentum, and the snap to each card. A mouse drag, the arrow keys, and the
 * two arrow buttons scroll the same container, and a tick plays as each card
 * passes.
 *
 * --vis cards show at once (three, two in a narrow column, one on a phone).
 * The cards are repeated LOOPS times so the row never runs out; when a scroll
 * ends, the container jumps by whole sets back to the middle set. Cards out of
 * view are inert, so Tab only reaches the ones on screen.
 *
 * With `edges`, the arrows sit on the frame's sides on desktop; a phone keeps
 * them under the card with the count, since the frame meets the screen there.
 *
 * It steps one card every `rotate` ms on its own, paused while a mouse is
 * over a card's cover (the image or film; the rest of the card does not
 * count, unless `pauseOn` is "card"), while focus is inside it, while it is off screen, and while the tab
 * is hidden. A sideways scroll, drag, key, or arrow by the visitor pauses it
 * for QUIET ms after their last move, and a mouse that leaves a cover waits
 * one `rotate` before the next step. A vertical wheel over it scrolls the page and
 * does not count. With reduced motion it never moves on its own.
 */
const ROTATE = 6000;
const LOOPS = 5;
/** how long the rotation waits after the visitor's last scroll, drag, key, or arrow */
const QUIET = 10000;

/* The side arrows' press: the button grows a little under the pointer, sinks
   on press, and springs back past its size on release. */
const PRESS = { type: "spring", stiffness: 520, damping: 18, mass: 0.6 } as const;

function SideArrow({ dir, noun, onClick }: { dir: -1 | 1; noun: string; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <motion.button
      type="button"
      className={`${s.scrSide} ${dir < 0 ? s.scrPrev : s.scrNext}`}
      aria-label={dir < 0 ? `Previous ${noun}` : `Next ${noun}`}
      onClick={onClick}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap="press"
      variants={{ rest: { scale: 1 }, hover: { scale: 1.08 }, press: { scale: 0.84 } }}
      transition={PRESS}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
    </motion.button>
  );
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Three nearby pitches in turn, so a run of ticks doesn't drone (as in Coverflow). */
const pitch = (k: number) => [1, 1.035, 0.97][mod(k, 3)];

export function ProjectScroller({ row = false, edges = false, rotate = ROTATE, end, label = "Projects", noun = "project", pauseOn = "cover", children }: { /** ms between steps on its own; 0 never steps */ rotate?: number; /** the region's name for screen readers */ label?: string; /** what one card is, in the arrows' labels */ noun?: string; /** what the mouse rests on to pause the rotation: a card's cover, or the whole card when the card is text to read */ pauseOn?: "cover" | "card"; /** `end` sits at the right of the arrows' row, not under it */ row?: boolean; /** the arrows on the frame's side edges, halfway up the cards, with no row under the cards but `end` */ edges?: boolean; end?: ReactNode; children: ReactNode[] }) {
  const n = children.length;
  const mid = n * Math.floor(LOOPS / 2);
  const box = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(mid);
  const [vis, setVis] = useState(3);
  /** `vis` for the handlers: a scroll event can arrive before the re-render */
  const visRef = useRef(3);
  const firstRef = useRef(mid);
  /** the rotation does not step before this time (ms, performance.now) */
  const quietUntil = useRef(0);
  const hush = (ms: number) => { quietUntil.current = Math.max(quietUntil.current, performance.now() + ms); };
  const hold = useRef({ hover: false, focus: false, away: false });
  const drag = useRef<{ x: number; left: number; id: number; moving: boolean } | null>(null);

  /** the mouse moved onto or off a cover */
  const onCover = (on: boolean) => {
    if (hold.current.hover && !on) hush(rotate);
    hold.current.hover = on;
  };

  const cell = () => (box.current ? box.current.clientWidth / visRef.current : 1);
  const smooth = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

  /** Scrolls a whole number of cards from the one at the left edge. */
  const step = (by: number) => {
    const el = box.current;
    if (!el) return;
    el.scrollTo({ left: (Math.round(el.scrollLeft / cell()) + by) * cell(), behavior: smooth() });
  };
  /** A step the visitor asked for: it pauses the rotation. */
  const byHand = (by: number) => {
    hush(QUIET);
    step(by);
  };

  // start on the middle set; --vis comes from the CSS so the breakpoints agree
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const v = Number(getComputedStyle(el).getPropertyValue("--vis")) || 3;
      visRef.current = v;
      setVis(v);
      el.scrollLeft = firstRef.current * (el.clientWidth / v);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // when a scroll ends, jump back by whole sets to the middle one
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onEnd = () => {
      const w = el.clientWidth / visRef.current;
      const k = Math.round(el.scrollLeft / w);
      const back = Math.floor((k - mid) / n) * n;
      if (back !== 0) el.scrollLeft -= back * w;
    };
    el.addEventListener("scrollend", onEnd);
    return () => el.removeEventListener("scrollend", onEnd);
  }, [vis, mid, n]);

  // a sideways scroll or a touch by the visitor pauses the rotation; a
  // vertical wheel scrolls the page past the row, so it does not
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) hush(QUIET); };
    const onTouch = () => hush(QUIET);
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("touchstart", onTouch, { passive: true });
    return () => { el.removeEventListener("wheel", onWheel); el.removeEventListener("touchstart", onTouch); };
  }, []);

  // the rotation
  useEffect(() => {
    const el = box.current;
    if (!el || !rotate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => { hold.current.away = !e.isIntersecting; }, { threshold: 0.2 });
    io.observe(el);
    const id = window.setInterval(() => {
      const h = hold.current;
      if (h.hover || h.focus || h.away || document.hidden || performance.now() < quietUntil.current) return;
      step(1);
    }, rotate);
    return () => { io.disconnect(); window.clearInterval(id); };
    // step reads the live container and --vis; the interval needs no restart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vis, rotate]);

  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    const k = Math.round(el.scrollLeft / cell());
    if (k === firstRef.current) return;
    // a jump by whole sets lands on the same card, so it stays silent
    if (mod(k, n) !== mod(firstRef.current, n)) flowTick(pitch(k));
    firstRef.current = k;
    setFirst(k);
  };

  // a mouse drag slides the row under the pointer
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType !== "mouse") return;
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, id: e.pointerId, moving: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moving && Math.abs(dx) < 6) return;
    if (!d.moving) {
      d.moving = true;
      hush(QUIET);
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = "none";
    }
    e.currentTarget.scrollLeft = d.left - dx;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moving) return;
    const el = e.currentTarget;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const moved = (d.left - el.scrollLeft) / cell();
    // a short drag still carries on to the next card in its direction
    const bias = Math.abs(moved) > 0.12 ? -Math.sign(moved) * 0.35 : 0;
    // read the target first: turning snap back on snaps the box at once
    const to = Math.round(el.scrollLeft / cell() + bias) * cell();
    el.style.scrollSnapType = "";
    el.scrollTo({ left: to, behavior: smooth() });
    // the click that ends a drag must not open a link
    el.addEventListener("click", (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
  };

  return (
    <div
      className={s.scr}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerOver={(e) => { if (e.pointerType === "mouse") onCover((e.target as Element).closest(`.${pauseOn === "card" ? s.carCell : s.projCover}`) !== null); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") onCover(false); }}
      onFocus={(e) => { hold.current.focus = e.target.matches(":focus-visible"); }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) hold.current.focus = false; }}
    >
      <div className={s.carStage}>
      {edges ? <>
        <SideArrow dir={-1} noun={noun} onClick={() => byHand(-1)} />
        <SideArrow dir={1} noun={noun} onClick={() => byHand(1)} />
      </> : null}
      <div
        ref={box}
        className={s.scrBox}
        tabIndex={0}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        // a cover image or link would start the browser's own drag and cancel ours
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowRight") { e.preventDefault(); byHand(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); byHand(-1); }
        }}
      >
        <div className={s.scrTrack}>
          {Array.from({ length: n * LOOPS }, (_, k) => (
            <div key={k} className={s.carCell} inert={k < first || k >= first + vis}
              role="group" aria-roledescription="slide" aria-label={`${mod(k, n) + 1} of ${n}`}>
              {children[mod(k, n)]}
            </div>
          ))}
        </div>
      </div>
      </div>
      <div className={s.scrBar} data-row={row ? "" : undefined} data-edges={edges ? "" : undefined}>
        <div className={s.scrNav}>
          <button type="button" className={s.scrArrow} onClick={() => byHand(-1)} aria-label={`Previous ${noun}`}><ChevronLeft size={16} strokeWidth={2} aria-hidden="true" /></button>
          <span className={s.scrCount} aria-live="polite">{`${mod(first, n) + 1} / ${n}`}</span>
          <button type="button" className={s.scrArrow} onClick={() => byHand(1)} aria-label={`Next ${noun}`}><ChevronRight size={16} strokeWidth={2} aria-hidden="true" /></button>
        </div>
        {end}
      </div>
    </div>
  );
}
