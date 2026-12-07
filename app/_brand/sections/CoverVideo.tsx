"use client";

import { useEffect, useRef, useState } from "react";
import s from "./sections.module.css";

/**
 * A project cover playing its one feature as a short loop, over the still
 * cover. A film (an f- file from scripts/covers/scenes) draws the whole tile
 * and shows at every tile width; a loop of the narrow piece alone shows on a
 * narrow tile only. Neither shows with reduced motion. The still stays underneath, so the tile never shows
 * the loop's empty first frame before it plays.
 *
 * "loop" plays while the tile is on screen and pauses when it leaves. With a
 * mouse over the tile, the film fades out to the still cover until the
 * pointer leaves (.projCover:hover in sections.module.css).
 * "hover" plays from the start while the pointer is over the card (or focus
 * is in it) and falls back to the still when it leaves.
 */
export function CoverVideo({ src, mode, film = false }: { src: string; mode: "loop" | "hover"; /** draws the whole tile (scripts/covers/scenes), so it shows at every tile width */ film?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const play = () => { v.play().then(() => setOn(true), () => {}); };
    const stop = () => { v.pause(); setOn(false); };

    if (mode === "loop") {
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : v.pause()), { threshold: 0.5 });
      io.observe(v);
      return () => io.disconnect();
    }
    const card = v.closest("article");
    if (!card) return;
    // focus moving between the card's links must not restart it
    let inside = false;
    const enter = () => { if (inside) return; inside = true; v.currentTime = 0; play(); };
    const leave = (e: Event) => {
      if (e.type === "focusout" && card.contains((e as FocusEvent).relatedTarget as Node)) return;
      inside = false;
      stop();
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    card.addEventListener("focusin", enter);
    card.addEventListener("focusout", leave);
    return () => {
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
      card.removeEventListener("focusin", enter);
      card.removeEventListener("focusout", leave);
    };
  }, [mode]);

  return <video ref={ref} className={s.coverVideo} data-on={on ? "" : undefined} data-film={film ? "" : undefined} data-loop={mode === "loop" ? "" : undefined} src={src} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />;
}
