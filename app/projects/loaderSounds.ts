import { chime, tone } from "../_home/sound";

/*
 * The /projects loader sound, played in time with the chevron.
 *
 * The chevron (ChevronLoader in app/samples/loaders) is a 3 by 3 grid that
 * sweeps left to right: its cells light in four groups, 100 ms apart, and the
 * sweep repeats every 700 ms. A cell reaches full brightness 18% into its
 * 700 ms pulse, 126 ms after its group starts. So each sweep has four beats,
 * 100 ms apart, then a 400 ms rest. One tick plays on each beat, climbing a
 * pentatonic scale left to right with the light, for the whole wait. Then one
 * soft note plays as the cards arrive, and the end-of-list chime after the
 * last batch. Other options were compared and set aside on 2026-12-01.
 */

/** the chevron's timing, ms: group spacing, sweep length, and the lit point in a pulse */
const STEP = 100;
const SWEEP = 700;
const LIT = 0.18 * SWEEP;
const GROUPS = 4;

/** major-pentatonic steps above 1320 Hz, one per column of the chevron */
const NOTES = [0, 2, 4, 7].map((s) => 1320 * 2 ** (s / 12));

/** How far the chevron inside `root` is into its sweep, ms, read from its
    running CSS animation; 0 if there is none (it is about to start). */
function chevronPhase(root: Element | null): number {
  if (!root) return 0;
  for (const cell of root.querySelectorAll<HTMLElement>("i")) {
    if (cell.style.getPropertyValue("--d").trim() !== "0") continue;
    const t = cell.getAnimations()[0]?.currentTime;
    if (typeof t === "number") return ((t % SWEEP) + SWEEP) % SWEEP;
  }
  return 0;
}

const at = (ms: number, f: () => void) => setTimeout(f, Math.max(0, ms));

/** One load: a tick on every lit beat of the chevron inside `root` until
    `hold` ms, then the arrival note, and the chime when `last` is true. */
export function playLoad(hold: number, last: boolean, root: Element | null) {
  const phase = chevronPhase(root);
  for (let s = 0; ; s++) {
    const t0 = s * SWEEP + LIT - phase;
    if (t0 > hold - 60) break;
    for (let g = 0; g < GROUPS; g++) {
      const t = t0 + g * STEP;
      if (t >= 0 && t <= hold - 60) at(t, () => tone(NOTES[g], 0.03, 0.011, "triangle"));
    }
  }
  at(hold + 60, () => tone(660, 0.16, 0.022, "sine", 880));
  if (last) at(hold + 700, chime);
}
