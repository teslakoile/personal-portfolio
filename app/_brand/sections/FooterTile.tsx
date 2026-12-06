"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import { spreadSound } from "../../_home/sound";
import f from "./footer.module.css";

/** A soft pulse: the tile dips, swells a touch past rest, and settles. */
const PULSE: Keyframe[] = [
  { transform: "scale(1)", easing: "cubic-bezier(0.33, 1, 0.68, 1)" },
  { transform: "scale(0.96)", offset: 0.3, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
  { transform: "scale(1.015)", offset: 0.65, easing: "cubic-bezier(0.33, 1, 0.68, 1)" },
  { transform: "scale(1)" },
];

/** One footer photo: halftone at rest. A click (or a tap) opens the original
    photo in a circle from the click point with a light spring, and a second
    click grows the halftone back from its click point the same way. On the desktop grid FooterWall draws
    the same thing in WebGL over this tile, with a glass lens under the
    mouse; this tile then only keeps the layout and passes the click on. */
export function FooterTile({ n, ink, bg, i }: { n: number; ink: string; /** the tile's ground where the ink is not; paper when unset */ bg?: string; i?: number }) {
  // closing: the photo is still up and a hole of halftone grows through it
  const [state, setState] = useState<"off" | "on" | "closing">("off");
  const file = `life-${String(n).padStart(2, "0")}`;

  const click = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.currentTarget, b = t.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    // centre the circle on the click; its full radius reaches the far corner
    t.style.setProperty("--lx", `${x}px`);
    t.style.setProperty("--ly", `${y}px`);
    t.style.setProperty("--full", `${Math.ceil(Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)))}px`);
    const opening = state !== "on";
    setState(opening ? "on" : "closing");
    // the drawn wall plays its own sound for the same click
    if (!t.closest("[data-drawn]")) spreadSound(!opening, 0.4);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    t.animate(PULSE, { duration: 420 });
    navigator.vibrate?.(12);   // Android only; a no-op elsewhere
  };

  return (
    <div className={`${f.tile} ${state === "on" ? f.on : state === "closing" ? f.closing : ""}`} aria-hidden="true" data-clickable data-tile={i} onClick={click} style={bg ? ({ "--tile-bg": bg } as CSSProperties) : undefined}>
      <i style={{ "--src": `url(/footer/draft/${file}.webp)`, "--tile-ink": ink } as CSSProperties} aria-hidden="true" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/footer/draft/fx-plain/${file}.webp`} alt="" width={256} height={256} loading="lazy"
        onAnimationEnd={() => setState((v) => (v === "closing" ? "off" : v))} />
    </div>
  );
}
