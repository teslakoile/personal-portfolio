"use client";

import { animate, motion, useMotionValue, useReducedMotion, useSpring, type Transition } from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { flipSound, flowTick } from "../../_home/sound";
import type { GalleryImage } from "./Gallery";
import c from "./coverflow.module.css";
import { Light } from "./Light";

/**
 * Coverflow carousel: the current photo faces the reader at full size, and
 * the photos on either side turn away, smaller, dimmer, and closer together
 * the further they are, so a long set stays compact. The set loops, so the
 * first photo sits between the last and the second.
 *
 * The stage is a real scroll container with CSS scroll snap, so the browser
 * runs a trackpad or touch scroll, its momentum, and the snap to each photo;
 * the photos are drawn from the scroll position as a fractional number of
 * photos. The container is 40 loops long and recentres when a scroll ends,
 * so it never runs out. The arrows, the arrow keys, a mouse drag, and a click
 * on a side photo scroll the same container. A tick plays each time a photo
 * passes the centre.
 *
 * Click the current photo to turn it over and read its caption and
 * description; a quick foil light (Light.tsx) plays across it as it turns.
 * The same light plays on a photo the reader clicks toward, a side photo or
 * an arrow, as it reaches the centre. A scroll, a drag, or the arrow keys
 * never play it. Every
 * visible photo leans a few degrees toward the mouse pointer.
 *
 * Each photo carries its own perspective instead of sharing a 3D scene, so
 * z-index decides which photo is on top and the click area matches what is
 * drawn.
 */

const mod = (a: number, n: number) => ((a % n) + n) % n;
const pad = (k: number) => String(k).padStart(2, "0");

/** Signed distance from position p to photo k the short way round the loop. */
function offset(k: number, p: number, n: number) {
  const r = mod(k - p, n);
  return r > n / 2 ? r - n : r;
}

/** Reads a table of values at a fractional index, straight-line between entries. */
function at(table: number[], f: number) {
  const x = Math.min(Math.max(f, 0), table.length - 1);
  const i = Math.min(Math.floor(x), table.length - 2);
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

// Each step away from the centre: the photo sits further out (in percent of
// its width, with gaps that shrink), tilts more, and gets smaller. The
// photo next to the centre tucks under it, so a long set stays compact.
const ALONG = [0, 46, 64, 77, 87, 94];
const TILT = [0, 16, 28, 36, 40, 42];
const SIZE = [1, 0.84, 0.74, 0.66, 0.6, 0.56];

/** Three nearby pitches in turn, so a run of ticks doesn't drone. */
const pitch = (k: number) => [1, 1.035, 0.97][mod(k, 3)];

const MOVE: Transition = { type: "spring", stiffness: 210, damping: 28, mass: 0.9 };
const FLIP: Transition = { type: "spring", stiffness: 140, damping: 15, mass: 1 };
const NOW: Transition = { duration: 0 };

// scroll pixels per photo, and how many loops the container holds
const NATIVE_PX = 170;
const NATIVE_LOOPS = 40;

export function Coverflow({ images, caption }: { images: GalleryImage[]; caption?: string }) {
  const n = images.length;
  // pos is a fractional count of photos that never wraps; the current photo is round(pos) mod n
  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  // true while a scroll is running: the photos track it directly, without a spring
  const [instant, setInstant] = useState(false);
  const [flipped, setFlipped] = useState(false);
  // which photo was last clicked over, and how many times: the effect plays only for that click
  // where on the card it was clicked, and a seed that varies the light from one click to the next
  const [turn, setTurn] = useState({ photo: -1, count: 0, x: 0.5, y: 0.5, seed: 0, arrive: false });
  // a photo the reader clicked toward (a side photo or an arrow): its light plays as it reaches the centre
  const arriving = useRef<{ photo: number; x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; left: number; id: number; moving: boolean } | null>(null);
  const dragged = useRef(false);

  const cur = mod(Math.round(pos), n);
  // photos further than this fade out, so the one that wraps round moves out of sight
  const reach = Math.min(3, Math.floor((n - 1) / 2));
  const mid = n * (NATIVE_LOOPS / 2);

  /** Moves to a position, ticking and turning the card back as photos pass the centre. */
  const move = (to: number) => {
    const from = posRef.current;
    posRef.current = to;
    // a jump by whole loops (native recentring) lands on the same photo, so it stays silent
    if (mod(Math.round(to), n) !== mod(Math.round(from), n)) {
      flowTick(pitch(Math.round(to)));
      setFlipped(false);
      const here = mod(Math.round(to), n);
      const a = arriving.current;
      if (a && a.photo === here) {
        // a clicked-to photo catches the light as it reaches the centre
        arriving.current = null;
        setTurn((t) => ({ photo: here, count: t.count + 1, x: a.x, y: a.y, seed: Math.random(), arrive: true }));
      } else {
        // the effect belongs to a click; scrolling to or back to a photo never plays it
        setTurn((t) => ({ ...t, photo: -1 }));
      }
    }
    setInstant(true);
    setPos(to);
  };

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** Moves a whole number of photos by scrolling the container. */
  const step = (by: number) => {
    const el = stage.current;
    if (!el) return;
    const target = (Math.round(el.scrollLeft / NATIVE_PX) + by) * NATIVE_PX;
    el.scrollTo({ left: target, behavior: reduceMotion() ? "auto" : "smooth" });
  };
  const goTo = (k: number) => step(Math.round(offset(k, Math.round(posRef.current), n)));
  /** An arrow button click: step, and light the photo it lands on, from the side it came in. */
  const arrowStep = (by: number) => {
    arriving.current = { photo: mod(Math.round(posRef.current) + by, n), x: by > 0 ? 0.85 : 0.15, y: 0.4 };
    step(by);
  };

  // start in the middle of the long container, and recentre when a scroll ends
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    el.scrollLeft = mid * NATIVE_PX;
    const onEnd = () => {
      // once the scroll has stopped, springs take over again (a flip moves the side photos)
      setInstant(false);
      const p = el.scrollLeft / NATIVE_PX - mid;
      if (Math.abs(p) < n * 10) return;
      el.scrollLeft -= Math.round(p / n) * n * NATIVE_PX;
    };
    el.addEventListener("scrollend", onEnd);
    return () => el.removeEventListener("scrollend", onEnd);
  }, [mid, n]);

  // a mouse drag slides the photos under the pointer, about one photo per photo width
  const photoWidth = () => (stage.current?.clientHeight ?? 400) * 0.8 * 0.9;
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // a finger scrolls the container itself
    if (e.pointerType !== "mouse") return;
    drag.current = { x: e.clientX, from: posRef.current, left: e.currentTarget.scrollLeft, id: e.pointerId, moving: false };
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moving && Math.abs(dx) < 6) return;
    if (!d.moving) {
      d.moving = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.scrollSnapType = "none";
    }
    e.currentTarget.scrollLeft = d.left - (dx / photoWidth()) * NATIVE_PX;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moving) return;
    dragged.current = true;
    arriving.current = null;
    const el = e.currentTarget;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const moved = posRef.current - d.from;
    // a short drag still carries on to the next photo in its direction
    const bias = Math.abs(moved) > 0.12 ? Math.sign(moved) * 0.35 : 0;
    el.style.scrollSnapType = "";
    el.scrollTo({ left: Math.round(el.scrollLeft / NATIVE_PX + bias) * NATIVE_PX, behavior: reduceMotion() ? "auto" : "smooth" });
  };

  const pick = (k: number) => (x: number, y: number) => {
    if (dragged.current) { dragged.current = false; return; }
    if (Math.abs(offset(k, posRef.current, n)) < 0.5) {
      flipSound(!flipped);
      setTurn((t) => ({ photo: k, count: t.count + 1, x, y, seed: Math.random(), arrive: false }));
      setFlipped(!flipped);
    } else {
      arriving.current = { photo: k, x, y };
      goTo(k);
    }
  };

  const photos = images.map((im, k) => (
    <Photo
      key={k}
      image={im}
      index={k}
      total={n}
      r={offset(k, pos, n)}
      reach={reach}
      flipped={flipped}
      sheen={turn.photo === k ? turn.count : 0}
      at={turn}
      instant={instant}
      onPick={pick(k)}
    />
  ));

  return (
    <figure className={c.figure}>
      <div
        ref={stage}
        className={`${c.stage} ${c.native}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={caption || "Photos"}
        onScroll={(e) => move(e.currentTarget.scrollLeft / NATIVE_PX - mid)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        }}
      >
        <div className={c.rail} style={{ width: `calc(100cqw + ${String(n * NATIVE_LOOPS * NATIVE_PX)}px)` }}>
            {Array.from({ length: n * NATIVE_LOOPS + 1 }, (_, i) => (
              <span key={i} className={c.mark} style={{ left: i * NATIVE_PX }} />
            ))}
            <div className={c.viewport}>{photos}</div>
          </div>
      </div>

      <div className={c.controls}>
        <button type="button" className={c.arrow} onClick={() => arrowStep(-1)} aria-label="Previous photo">
          <Chevron dir="left" />
        </button>
        <span className={c.count} aria-live="polite">{`${String(cur + 1)} / ${String(n)}`}</span>
        <button type="button" className={c.arrow} onClick={() => arrowStep(1)} aria-label="Next photo">
          <Chevron dir="right" />
        </button>
      </div>
    </figure>
  );
}

function Photo({
  image,
  index,
  total,
  r,
  reach,
  flipped,
  sheen,
  at: click,
  instant,
  onPick,
}: {
  image: GalleryImage;
  index: number;
  total: number;
  r: number;
  reach: number;
  flipped: boolean;
  sheen: number;
  at: { x: number; y: number; seed: number; arrive: boolean };
  instant: boolean;
  onPick: (x: number, y: number) => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const far = Math.abs(r);
  const side = Math.sign(r);
  const active = far < 0.5;
  // past the reach a photo fades out, and once it is out of sight it moves without animating
  const fade = Math.min(Math.max(reach + 0.6 - far, 0), 1);
  const gone = fade === 0;
  const turned = active && flipped;
  // while the centre photo is turned over, the others step back to give it room
  const back = flipped && !active ? 1 : 0;
  // the light plays only for a click on this photo, never for a scroll
  const lit = active && sheen > 0 && !reduce;

  // every visible photo leans a few degrees toward the pointer, the side ones a little less
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(tiltY, { stiffness: 180, damping: 18 });
  const lean = (e: PointerEvent<HTMLButtonElement>) => {
    if (gone || reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = active ? 1 : 0.7;
    tiltY.set(((e.clientX - box.left) / box.width - 0.5) * 10 * k);
    tiltX.set(-((e.clientY - box.top) / box.height - 0.5) * 8 * k);
  };
  const rest = () => { tiltX.set(0); tiltY.set(0); };

  // the turn is a value the light can read every frame
  const angle = useMotionValue(0);
  const lift = useMotionValue(0);
  useEffect(() => {
    if (reduce) {
      angle.jump(turned ? 180 : 0);
      lift.jump(turned ? 40 : 0);
      return;
    }
    const spin = animate(angle, turned ? 180 : 0, FLIP);
    const up = animate(lift, turned ? 40 : 0, FLIP);
    return () => { spin.stop(); up.stop(); };
  }, [turned, reduce, angle, lift]);

  // the click lands on the face that was showing; the other face sees it mirrored
  const glow = (face: "front" | "back") =>
    lit ? (
      <Light
        key={`${face}-${String(sheen)}`}
        face={face}
        angle={angle}
        seed={click.seed}
        x={(face === "front") === turned ? click.x : 1 - click.x}
        y={click.y}
        arrive={click.arrive}
      />
    ) : null;

  return (
    <motion.button
      type="button"
      className={c.item}
      data-active={active || undefined}
      tabIndex={gone ? -1 : 0}
      aria-hidden={gone || undefined}
      aria-label={active ? (flipped ? "Show the photo" : "Turn the photo over") : `Show ${image.caption || `photo ${String(index + 1)}`}`}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        // a keyboard press has no pointer position, so the light starts from the middle
        const keyed = e.detail === 0;
        onPick(keyed ? 0.5 : (e.clientX - box.left) / box.width, keyed ? 0.45 : (e.clientY - box.top) / box.height);
      }}
      onPointerMove={lean}
      onPointerLeave={rest}
      style={{ zIndex: 100 - Math.round(far * 10), transformPerspective: 1100, ["--far" as string]: String(Math.min(far, 4) + back * 0.6) }}
      initial={false}
      animate={{
        x: `${String(-50 + side * (at(ALONG, far) + back * 10))}%`,
        rotateY: -side * at(TILT, far),
        scale: at(SIZE, far) * (1 - back * 0.06),
        opacity: fade,
      }}
      transition={gone || instant ? NOW : MOVE}
    >
      <motion.span className={c.tilt} style={{ rotateX, rotateY }}>
        <motion.span className={c.card} style={{ rotateY: angle, z: lift }} whileTap={active ? { scale: 0.96 } : undefined}>
          <span className={c.front}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.src} alt={active ? image.alt : ""} draggable={false} />
            {glow("front")}
          </span>
          <span className={c.back} aria-hidden={!turned}>
            <span className={c.backNum}>{`${pad(index + 1)} / ${pad(total)}`}</span>
            <span className={c.backCaption}>{image.caption}</span>
            <span className={c.backAlt}>{image.alt}</span>
            {glow("back")}
          </span>
        </motion.span>
      </motion.span>
    </motion.button>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d={dir === "left" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
