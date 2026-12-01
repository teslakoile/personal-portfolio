"use client";

import { useEffect, useId, useMemo, useState } from "react";
import type { EmbedProps } from "./registry";
import s from "./embeds.module.css";
import g from "./gradientDescent.module.css";

/**
 * Gradient descent on the loss L(w) = w². Each step moves w against the
 * slope, w ← w − η · 2w, so every step multiplies w by (1 − 2η). The reader
 * sets the learning rate η with a slider, then steps or plays the descent and
 * watches the path: below η = 0.5 it slides into the minimum, between 0.5 and
 * 1 it bounces across it, above 1 it climbs out of the bowl, and a tiny η
 * barely moves. Presets set η to one case each. The loss per step strip in
 * the side cell shows the same run over time.
 */

type Preset = { id: string; label: string; lr: number };

const PRESETS: Preset[] = [
  { id: "smooth", label: "Converges", lr: 0.15 },
  { id: "oscillate", label: "Oscillates", lr: 0.85 },
  { id: "diverge", label: "Diverges", lr: 1.03 },
  { id: "small", label: "Too Small", lr: 0.004 },
];

const W0 = 2.4;
const MAX_STEPS = 40;
const LR_MIN = 0;
const LR_MAX = 1.1;
const LR_STEP = 0.001;
const TICK_MS = 320;

const loss = (w: number) => w * w;
const grad = (w: number) => 2 * w;

// view: w in [-3.5, 3.5], L in [0, 12.25]
const W = 520;
const H = 340;
const PAD_X = 28;
const TOP = 18;
const BOTTOM = 306;
const W_MAX = 3.5;
const L_MAX = W_MAX * W_MAX;
const xOf = (w: number) => PAD_X + ((w + W_MAX) / (2 * W_MAX)) * (W - 2 * PAD_X);
const yOf = (l: number) => BOTTOM - (l / L_MAX) * (BOTTOM - TOP);

const CURVE = (() => {
  const parts: string[] = [];
  for (let i = 0; i <= 140; i++) {
    const w = -W_MAX + (i / 140) * 2 * W_MAX;
    parts.push(`${i ? "L" : "M"}${xOf(w).toFixed(1)} ${yOf(loss(w)).toFixed(1)}`);
  }
  return parts.join("");
})();

const W_TICKS = [-3, -2, -1, 0, 1, 2, 3];

const fmt = (n: number, d = 2) => {
  const r = Math.round(n * 10 ** d) / 10 ** d;
  return (Object.is(r, -0) ? 0 : r).toFixed(d);
};

/** Loss with enough digits to see change near zero and no wall of digits when it blows up. */
const fmtLoss = (l: number) => (l >= 100 ? l.toFixed(0) : l >= 1 ? l.toFixed(2) : l >= 0.001 ? l.toFixed(3) : "< 0.001");

function regime(lr: number) {
  if (lr <= 0) return { name: "Frozen", note: "With a learning rate of 0, every step has length 0 and w never moves." };
  if (lr < 0.02)
    return {
      name: "Crawling",
      note: "Each step shrinks w by less than 4 percent, so after 40 steps w is still far from the minimum. A rate of 0.15 gets there in about 15 steps.",
    };
  if (lr < 0.5)
    return {
      name: "Converging",
      note: "Each step keeps w on the same side of the minimum and shrinks it by a fixed fraction, so the loss falls smoothly toward 0.",
    };
  if (lr === 0.5) return { name: "One Step", note: "At η = 0.5 the first step lands exactly on the minimum. That only happens because this curve is a perfect parabola." };
  if (lr < 1)
    return {
      name: "Oscillating",
      note: "Each step overshoots the minimum and lands on the other side. The jumps still shrink, so w zigzags in, but slower the closer η gets to 1.",
    };
  if (lr === 1) return { name: "Bouncing", note: "At η = 1 every step jumps from w to exactly −w. The loss never changes, so descent goes nowhere." };
  return {
    name: "Diverging",
    note: "Each step overshoots by more than the distance to the minimum, so every jump lands higher up the other wall. The loss grows without bound.",
  };
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** The run from W0 with this learning rate, up to MAX_STEPS or until w leaves the view. */
function runFrom(lr: number) {
  const ws = [W0];
  while (ws.length <= MAX_STEPS) {
    const w = ws[ws.length - 1];
    if (Math.abs(w) > W_MAX) break;
    ws.push(w - lr * grad(w));
  }
  return ws;
}

export function GradientDescent({ props }: EmbedProps) {
  const start = PRESETS.find((p) => p.id === props.preset) ?? PRESETS[0];
  const [lr, setLr] = useState(start.lr);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const clipId = `gd-clip-${useId().replace(/:/g, "")}`;

  const run = useMemo(() => runFrom(lr), [lr]);
  const last = run.length - 1;
  const done = step >= last;
  const w = run[step];
  const l = loss(w);
  const left = Math.abs(w) > W_MAX;

  // playing stays true at the last step; running is what the controls show
  const running = playing && !done;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((n) => n + 1), TICK_MS);
    return () => window.clearTimeout(id);
  }, [running, step]);

  const setRate = (next: number) => {
    setLr(next);
    setStep(0);
    setPlaying(false);
  };

  const play = () => {
    if (running) return setPlaying(false);
    const from = done ? 0 : step;
    if (reduced) {
      setStep(last);
      return;
    }
    setStep(from);
    setPlaying(true);
  };

  const activePreset = PRESETS.find((p) => Math.abs(p.lr - lr) < 1e-9)?.id ?? null;
  const r = regime(lr);

  const path = useMemo(() => {
    const pts = run.slice(0, step + 1).map((v) => `${xOf(v).toFixed(1)} ${yOf(loss(v)).toFixed(1)}`);
    return pts.length > 1 ? `M${pts.join("L")}` : "";
  }, [run, step]);

  // short tangent at the current point: the slope the next step reads
  const tangent = (() => {
    if (left) return null;
    const sx = (W - 2 * PAD_X) / (2 * W_MAX);
    const sy = (BOTTOM - TOP) / L_MAX;
    const dx = sx;
    const dy = -grad(w) * sy;
    const k = 64 / Math.hypot(dx, dy);
    const cx = xOf(w);
    const cy = yOf(l);
    return `M${(cx - dx * k).toFixed(1)} ${(cy - dy * k).toFixed(1)}L${(cx + dx * k).toFixed(1)} ${(cy + dy * k).toFixed(1)}`;
  })();

  // loss per step strip, log scale so tiny and huge losses both show
  const strip = useMemo(() => {
    const lo = Math.log10(1e-3);
    const hi = Math.log10(L_MAX * 1.2);
    return run.map((v) => {
      const lv = Math.log10(Math.max(loss(v), 1e-3));
      return Math.max(0.04, Math.min(1, (lv - lo) / (hi - lo)));
    });
  }, [run]);

  const status = left ? "Left the plot" : done ? "Done" : running ? "Running" : step === 0 ? "Ready" : "Paused";

  return (
    <div className={s.shell}>
      <div className={s.bar}>
        <div className={s.pills} role="group" aria-label="Learning rate preset">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={s.pill} data-active={activePreset === p.id || undefined} onClick={() => setRate(p.lr)}>
              {p.label}
            </button>
          ))}
        </div>
        <output className={s.readout} aria-live="polite">
          <span className={s.label}>Loss after {step} {step === 1 ? "step" : "steps"}</span>
          <span className={s.figure}>{fmtLoss(l)}</span>
        </output>
      </div>

      <div className={s.cells}>
        <div className={s.plotCell}>
          <figure className={s.plot}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className={s.svg}
              role="img"
              aria-label={`Loss curve w squared. Learning rate ${fmt(lr, 3)}, step ${step} of ${last}, w = ${fmt(w)}, loss ${fmtLoss(l)}. ${r.name}.`}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={0} width={W} height={H} />
                </clipPath>
              </defs>
              {W_TICKS.map((t) => (
                <g key={t}>
                  <line x1={xOf(t)} x2={xOf(t)} y1={TOP} y2={BOTTOM} className={g.gridLine} />
                  <text x={xOf(t)} y={BOTTOM + 20} className={g.tick}>{t}</text>
                </g>
              ))}
              <line x1={PAD_X} x2={W - PAD_X} y1={BOTTOM} y2={BOTTOM} className={g.axis} />
              <text x={W - PAD_X} y={BOTTOM - 8} className={g.axisName} textAnchor="end">w</text>
              <g clipPath={`url(#${clipId})`}>
                <path d={CURVE} className={g.curve} />
                {path ? <path d={path} className={g.path} /> : null}
                {run.slice(0, step).map((v, i) => (
                  <circle key={i} cx={xOf(v)} cy={yOf(loss(v))} r={3} className={g.visited} />
                ))}
                {tangent ? <path d={tangent} className={g.tangent} /> : null}
                {left ? null : <circle cx={xOf(w)} cy={yOf(l)} r={6.5} className={g.current} />}
              </g>
              {left ? (
                <text x={W / 2} y={BOTTOM - 90} className={g.flag} textAnchor="middle">
                  Left the plot at w = {fmt(w).replace("-", "−")}
                </text>
              ) : null}
            </svg>
          </figure>
          <div className={s.legend}>
            <span><i className={g.keyCurve} />loss L(w) = w²</span>
            <span><i className={g.keyPath} />steps taken</span>
            <span><i className={g.keyCurrent} />current w</span>
            <span><i className={g.keyTangent} />slope at w</span>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Learning Rate η</span>
                <span className={s.value}>{fmt(lr, 3)}</span>
              </span>
              <input type="range" min={LR_MIN} max={LR_MAX} step={LR_STEP} value={lr} onChange={(e) => setRate(Number(e.target.value))} />
            </label>
            <div className={g.scale} aria-hidden="true">
              <span style={{ left: `${(0.5 / LR_MAX) * 100}%` }}>0.5</span>
              <span style={{ left: `${(1 / LR_MAX) * 100}%` }}>1</span>
            </div>
          </div>

          <div className={`${s.sideBlock} ${g.controls}`} role="group" aria-label="Descent controls">
            <button type="button" className={s.pill} onClick={() => setStep((n) => Math.min(n + 1, last))} disabled={done || running}>
              Step
            </button>
            <button type="button" className={s.pill} data-active={running || undefined} onClick={play}>
              {running ? "Pause" : done ? "Replay" : "Play"}
            </button>
            <button type="button" className={s.pill} onClick={() => { setPlaying(false); setStep(0); }} disabled={step === 0}>
              Reset
            </button>
          </div>

          <p className={`${s.sideBlock} ${s.note}`}>{r.note}</p>

          <dl className={s.kvs}>
            <div><dt className={s.label}>Behavior</dt><dd>{r.name}</dd></div>
            <div><dt className={s.label}>w</dt><dd>{fmt(w).replace("-", "−")}</dd></div>
            <div><dt className={s.label}>Per Step</dt><dd>×{fmt(1 - 2 * lr).replace("-", "−")}</dd></div>
          </dl>

          <div className={s.sideBlock}>
            <p className={`${s.label} ${g.stripHead}`}>
              <span>Loss per Step</span>
              <span>{status}</span>
            </p>
            <div className={g.strip} aria-hidden="true">
              {strip.map((h, i) => (
                <i key={i} style={{ height: `${h * 100}%` }} data-on={i <= step || undefined} />
              ))}
            </div>
            <p className={g.stripNote}>Log scale, one bar per step</p>
          </div>
        </div>
      </div>
    </div>
  );
}
