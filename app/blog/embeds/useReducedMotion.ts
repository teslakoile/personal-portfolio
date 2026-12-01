"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the reader asked for reduced motion. Embeds use this instead of
 * Motion's hook so an embed that only needs a timer doesn't load Motion.
 * Server rendering assumes motion is allowed.
 */
const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}
