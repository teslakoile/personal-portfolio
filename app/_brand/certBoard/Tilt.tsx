"use client";

import type { ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

/**
 * The few-degree springy pointer-follow tilt from the blog Coverflow
 * (app/blog/render/Coverflow.tsx), for one badge. Mouse only; reduced motion
 * keeps it flat. `max` is the largest lean in degrees.
 */
export function Tilt({ children, className, max = 6, href, label, attrs, style: extra }: {
  children: ReactNode;
  className?: string;
  max?: number;
  href?: string;
  label?: string;
  /** extra attributes for the element, such as the data-chip tooltip */
  attrs?: Record<string, string>;
  /** extra inline style, such as custom properties */
  style?: Record<string, string>;
}) {
  const reduce = useReducedMotion();
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const rotateX = useSpring(tx, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(ty, { stiffness: 180, damping: 18 });
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    ty.set(((e.clientX - box.left) / box.width - 0.5) * 2 * max);
    tx.set(-((e.clientY - box.top) / box.height - 0.5) * 2 * max * 0.8);
  };
  const rest = () => { tx.set(0); ty.set(0); };
  // The link stays flat and only its inner span leans, so the area that takes
  // the pointer never moves under it: a leaning link moved its own edge, lost
  // the hover, sprang back, and won it again, which flickered.
  const lean = <motion.span style={{ display: "block", width: "100%", height: "100%", willChange: "transform", rotateX, rotateY, transformPerspective: 700 }}>{children}</motion.span>;
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" aria-label={label} className={className} {...attrs}
        style={extra} onPointerMove={move} onPointerLeave={rest}>
        {lean}
      </a>
    );
  }
  return (
    <div className={className} style={extra} onPointerMove={move} onPointerLeave={rest}>
      {lean}
    </div>
  );
}
