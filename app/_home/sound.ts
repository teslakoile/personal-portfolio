"use client";

/**
 * Micro sound effects, tiny WebAudio blips, no audio files. Everything is
 * guarded: SSR-safe (nothing touches the window on the server), autoplay-safe
 * (where the browser holds audio back, the context starts on the first click,
 * tap, or key press anywhere on the page), and user-controllable (persisted
 * toggle, default ON at a near-subliminal volume).
 */

const KEY = "kn-sound";
/** A sound asked for while the context is not running yet plays if the context
    is running within LATE ms. Older ones are dropped, so the sounds asked for
    while audio was blocked never play together when it starts. */
const LATE = 200;
let ctx: AudioContext | null = null;
let waiting: { at: number; play: (a: AudioContext) => void }[] = [];
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((l) => l(on));
  if (on) tick(); // audible confirmation
}

/** Subscribe to toggle changes (useSyncExternalStore-compatible). */
export function onSoundChange(l: (on: boolean) => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Play what was asked for in the last LATE ms, once the context is running. */
function flush() {
  if (ctx?.state !== "running") return;
  const a = ctx;
  const now = performance.now();
  const due = waiting.filter((w) => now - w.at < LATE);
  waiting = [];
  due.forEach((w) => w.play(a));
}

/** The shared context, made on first use and asked to run. Whether it runs
    before the first click, tap, or key press is the browser's call: Chrome
    allows it on sites the visitor uses often, and most others hold it
    suspended until that press. */
function ac(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      ctx.addEventListener("statechange", flush);
    }
    // asked again on every call: a browser that is holding audio back only
    // grants a resume() made during a press
    if (ctx.state !== "running") void ctx.resume().then(flush, () => {});
    return ctx;
  } catch {
    return null;
  }
}

if (typeof window !== "undefined") {
  // Open the context once the page is idle, so audio is already running at
  // the first hover where the browser allows it.
  const warm = () => { if (soundEnabled()) ac(); };
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 2000 });
  else setTimeout(warm, 300);

  // Where the browser holds audio until a press, start it on the first press
  // of any kind, whether or not that press makes a sound of its own, so the
  // next hover is audible. pointerup, touchend, and click are here for touch,
  // where a browser counts the release and not the press. The listeners stay:
  // a context can be suspended again, for example when a phone puts the page
  // in the background.
  const unlock = () => {
    if (ctx?.state !== "running" && soundEnabled()) ac();
  };
  for (const type of ["pointerdown", "pointerup", "touchend", "keydown", "click"]) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

/** One short blip. freq/dur/vol tuned per call site. */
function blip(freq: number, dur: number, vol: number, type: OscillatorType = "triangle", glideTo?: number) {
  if (!soundEnabled()) return;
  const a = ac();
  if (!a) return;
  const play = (a: AudioContext) => {
    const t = a.currentTime;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  if (a.state === "running") {
    play(a);
    return;
  }
  waiting.push({ at: performance.now(), play });
  if (waiting.length > 8) waiting.shift();
}

/** Nav hover / keystroke, a faint mechanical tick. `rate` scales the pitch
    (1 is the site's tick), for callers that play a scale. */
export function tick(rate = 1) {
  blip(1850 * rate, 0.045, 0.028);
}

/** Chip hover, a soft pitched tick. Pass a frequency so each chip keeps its
    own note; it sits well under the nav tick so a row of chips stays calm. */
export function chipTick(freq = 1100) {
  blip(freq, 0.07, 0.02, "sine");
}

/** Click / confirm, slightly rounder. `rate` scales the pitch as in tick(). */
export function click(rate = 1) {
  blip(940 * rate, 0.07, 0.04, "triangle", 660 * rate);
}

/** Modal open, soft rising pop. */
export function popOpen() {
  blip(320, 0.12, 0.045, "sine", 520);
}

/** Modal close, soft falling pop. */
export function popClose() {
  blip(480, 0.11, 0.04, "sine", 260);
}

/** Typing-test error, low thud. */
export function thud() {
  blip(160, 0.09, 0.05, "sine", 110);
}

/** Typing-test finish, a tiny two-note chime. */
export function chime() {
  blip(660, 0.14, 0.045, "sine");
  setTimeout(() => blip(990, 0.2, 0.045, "sine"), 110);
}

/** KYLLM boop: a soft rising squeak that climbs a step with each quick boop in
    a row (`combo`); the fourth adds a little giggle trill. */
export function boopSound(combo = 1) {
  const step = Math.min(combo - 1, 4);
  const base = 520 * Math.pow(1.12, step);
  blip(base, 0.09, 0.045, "sine", base * 1.5);
  if (combo >= 4) {
    [0, 1, 2].forEach((i) => setTimeout(() => blip(base * (1.6 + i * 0.12), 0.05, 0.03, "sine"), 90 + i * 55));
  }
}

/** Major-pentatonic steps above 620 Hz, so any two named things sound friendly. */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16];

/** A stable note for a name: the same chip always plays the same pitch. */
export function noteFor(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return 620 * 2 ** (STEPS[h % STEPS.length] / 12);
}

/** Button and link hover: a soft, airy lift, lower and rounder than the chip
    tick, so actions and chips sound different. `primary` sits a fourth lower. */
export function hoverSound(primary = false) {
  const f = primary ? 660 : 880;
  blip(f, 0.08, 0.018, "sine", f * 1.12);
}

/** Button and link press: a small body thump under a short click, so it reads
    as a key going down. */
export function pressSound() {
  blip(240, 0.07, 0.04, "sine", 150);
  blip(1400, 0.025, 0.018, "triangle");
}

/** Copied to the clipboard: two soft notes a fifth apart, rising, after the
    press sound the click already played. */
export function copySound() {
  blip(988, 0.06, 0.022, "sine");
  setTimeout(() => blip(1480, 0.12, 0.02, "sine"), 70);
}

/** A press on nothing in particular: the faintest tap. */
export function tapSound() {
  blip(520, 0.035, 0.012, "sine", 380);
}

/** A KYLLM trace step starting: a soft rising note per step, `i` steps up. */
export function stepSound(i = 0) {
  blip(784 * 2 ** ((i * 2) / 12), 0.06, 0.014, "sine");
}

/** KYLLM writing: a very faint, slightly random typewriter tick. */
export function streamSound() {
  blip(2200 + Math.random() * 700, 0.014, 0.006, "triangle");
}

/** KYLLM finished an answer: a quiet two-note chime, falling for an error. */
export function answerSound(ok = true) {
  const [a, b] = ok ? [784, 1175] : [523, 392];
  blip(a, 0.12, 0.022, "sine");
  setTimeout(() => blip(b, 0.18, 0.022, "sine"), 90);
}

/** A band of filtered noise that sweeps from one pitch to another: air
    moving, for things that turn or slide. */
function swish(from: number, to: number, dur: number, vol: number) {
  if (!soundEnabled()) return;
  const a = ac();
  if (!a) return;
  const play = (a: AudioContext) => {
    const t = a.currentTime;
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const band = a.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(gain).connect(a.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  };
  // like blip(): play now, or wait briefly for a context the browser is still holding back
  if (a.state === "running") {
    play(a);
    return;
  }
  waiting.push({ at: performance.now(), play });
  if (waiting.length > 8) waiting.shift();
}

/** Coverflow: a photo passing the centre, a short detent click with a soft
    body under it. `rate` nudges the pitch so a run of steps doesn't drone. */
export function flowTick(rate = 1) {
  blip(1300 * rate, 0.028, 0.026, "triangle", 950 * rate);
  blip(190, 0.045, 0.018, "sine", 130);
}

/** Coverflow: the centre photo turning over. A rising swish when it turns to
    its back, a falling one when it turns to the front, and a soft landing. */
export function flipSound(toBack = true) {
  swish(toBack ? 700 : 2600, toBack ? 2600 : 700, 0.3, 0.05);
  setTimeout(() => blip(toBack ? 560 : 440, 0.09, 0.03, "sine", toBack ? 760 : 320), 240);
}

/** A click spreading a photo layer outward from the click point (the hero
    photo and the footer tiles). `toDither` true is the dither or halftone
    spreading: three quick square-wave notes, for pixels. False is the clear
    photo spreading: one soft rising sine note. `size` under 1 quiets it, for
    the small tiles. */
export function spreadSound(toDither: boolean, size = 1) {
  const v = 0.6 + 0.4 * size;
  if (toDither) {
    [784, 988, 1175].forEach((f, i) => setTimeout(() => blip(f, 0.05, 0.009 * v, "square"), i * 55));
  } else {
    blip(523, 0.22, 0.026 * v, "sine", 784);
  }
}

/** One tone, for sounds tuned outside this file (the /projects loader).
    Follows the sound switch like the rest. */
export function tone(freq: number, dur: number, vol: number, type: OscillatorType = "sine", glideTo?: number) {
  blip(freq, dur, vol, type, glideTo);
}

/** Experience timeline entrance: air sweeping up across the years for `ms`,
    under the notes that mark each role's start (traceNote). */
export function sweepSound(ms = 1100) {
  swish(420, 2400, ms / 1000, 0.035);
}

/** Experience timeline entrance: the playhead reaching a role's start, a
    pentatonic step up per role (`i`), a little louder than stepSound. */
export function traceNote(i = 0) {
  const f = 660 * 2 ** (STEPS[Math.min(i, STEPS.length - 1)] / 12);
  blip(f, 0.12, 0.024, "sine");
}

/** Experience timeline entrance: the playhead landing on today, a soft low
    settle under a faint high note. */
export function traceLand() {
  blip(330, 0.16, 0.03, "sine", 247);
  setTimeout(() => blip(1320, 0.18, 0.012, "sine"), 40);
}
