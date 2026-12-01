"use client";

import { useMemo, useRef, useState } from "react";
import type { EmbedProps } from "./registry";
import s from "./embeds.module.css";
import t from "./threshold.module.css";

/**
 * Threshold explorer for an LLM-as-judge grader: twenty answers sit on a
 * judge score axis, split into two rows by a human label. The judge passes
 * every answer at or above the threshold. Drag the coral handle (or press
 * anywhere on the plot, or use the slider) and precision, recall, F1, and the
 * confusion counts update live. Presets jump to a strict threshold, a lenient
 * one, and the one that maximizes F1. The scores are made up to illustrate
 * the trade, they are not results from a model.
 */

type Example = { score: number; human: boolean };

// illustrative only: within a row, scores are at least 0.04 apart so dots never overlap
const EXAMPLES: Example[] = [
  ...[0.97, 0.92, 0.85, 0.81, 0.76, 0.71, 0.65, 0.59, 0.53, 0.22].map((score) => ({ score, human: true })),
  ...[0.87, 0.68, 0.56, 0.48, 0.38, 0.31, 0.24, 0.17, 0.11, 0.05].map((score) => ({ score, human: false })),
];
const HUMAN_PASSES = EXAMPLES.filter((e) => e.human).length;

type Stats = { tp: number; fp: number; fn: number; tn: number; precision: number | null; recall: number; f1: number };

function statsAt(th: number): Stats {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const e of EXAMPLES) {
    const judge = e.score >= th;
    if (judge && e.human) tp++;
    else if (judge) fp++;
    else if (e.human) fn++;
    else tn++;
  }
  const precision = tp + fp ? tp / (tp + fp) : null;
  const recall = tp / HUMAN_PASSES;
  const f1 = precision && recall ? (2 * precision * recall) / (precision + recall) : 0;
  return { tp, fp, fn, tn, precision, recall, f1 };
}

// best F1: try a threshold at each score, then sit halfway to the next lower score so no dot lies on the line
const BEST_F1 = (() => {
  const scores = [...new Set(EXAMPLES.map((e) => e.score))].sort((a, b) => b - a);
  let best = 0;
  let bestIdx = 0;
  scores.forEach((sc, i) => {
    const f = statsAt(sc).f1;
    if (f > best + 1e-9) {
      best = f;
      bestIdx = i;
    }
  });
  const lower = scores[bestIdx + 1] ?? 0;
  return Math.round(((scores[bestIdx] + lower) / 2) * 100) / 100;
})();

type PresetId = "strict" | "lenient" | "best-f1";

const fmt = (n: number) => n.toFixed(2);
const fmtP = (p: number | null) => (p === null ? "n/a" : fmt(p));
const answers = (n: number) => `${n} ${n === 1 ? "answer" : "answers"}`;

const PRESETS: { id: PresetId; label: string; value: number; note: (x: Stats) => string }[] = [
  {
    id: "strict",
    label: "Strict",
    value: 0.9,
    note: (x) =>
      `A strict threshold passes only the answers the judge is most sure of. Every pass is right, so precision is ${fmtP(x.precision)}, but ${answers(x.fn)} a human passed now fail, so recall is ${fmt(x.recall)}.`,
  },
  {
    id: "lenient",
    label: "Lenient",
    value: 0.2,
    note: (x) =>
      `A lenient threshold passes every answer a human passed, so recall is ${fmt(x.recall)}. It also passes ${answers(x.fp)} a human failed, and precision drops to ${fmtP(x.precision)}.`,
  },
  {
    id: "best-f1",
    label: "Best F1",
    value: BEST_F1,
    note: (x) =>
      `F1 balances precision and recall, and it peaks at ${fmt(BEST_F1)} here. The judge still misses ${answers(x.fn)} a human passed and passes ${answers(x.fp)} a human failed.`,
  },
];

const customNote = (th: number, x: Stats) =>
  `Moving the threshold right makes the judge stricter: precision tends to rise and recall falls. ` +
  (x.tp + x.fp === 0
    ? `At ${fmt(th)} the judge passes nothing, so precision has no value.`
    : `At ${fmt(th)} the judge passes ${answers(x.tp + x.fp)}, and a human failed ${x.fp} of them.`);

// plot geometry
const W = 560;
const H = 238;
const X0 = 26;
const X1 = W - 26;
const Y_TOP = 8;
const Y_PASS = 82;
const Y_FAIL = 146;
const Y_AXIS = 178;
const R = 6;
const sx = (v: number) => X0 + v * (X1 - X0);
const TICKS = [0, 0.25, 0.5, 0.75, 1];

function snap(v: number) {
  const q = Math.round(v * 20) / 20;
  const c = Math.min(1, Math.max(0, Math.abs(q - v) < 0.012 ? q : Math.round(v * 100) / 100));
  return c;
}

export function ThresholdExplorer({ props }: EmbedProps) {
  const start = PRESETS.find((p) => p.id === props.preset) ?? PRESETS[0];
  const [th, setTh] = useState(start.value);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const x = useMemo(() => statsAt(th), [th]);
  const preset = PRESETS.find((p) => Math.abs(p.value - th) < 1e-9) ?? null;
  const note = preset ? preset.note(x) : customNote(th, x);

  const toValue = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    return snap((px - X0) / (X1 - X0));
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setTh(toValue(e));
  };
  const onMove = (e: React.PointerEvent) => {
    if (dragging) setTh(toValue(e));
  };
  const stop = () => setDragging(false);

  const lx = sx(th);
  const labelsRight = lx - X0 < 140;

  return (
    <div className={s.shell}>
      <div className={s.bar}>
        <div className={s.pills} role="group" aria-label="Threshold preset">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={s.pill} data-active={preset?.id === p.id || undefined} onClick={() => setTh(p.value)}>
              {p.label}
            </button>
          ))}
        </div>
        <output className={s.readout} aria-live="polite">
          <span className={s.label}>F1</span>
          <span className={s.figure}>{fmt(x.f1)}</span>
        </output>
      </div>

      <div className={s.cells}>
        <div className={`${s.plotCell} ${t.plotCell}`}>
          <figure className={s.plot}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className={`${s.svg} ${t.svg}`}
              data-dragging={dragging || undefined}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={stop}
              onPointerCancel={stop}
              role="img"
              aria-label={`Threshold ${fmt(th)}: the judge passes ${x.tp + x.fp} of ${EXAMPLES.length} answers, precision ${fmtP(x.precision)}, recall ${fmt(x.recall)}`}
            >
              <rect x={lx} y={Y_TOP} width={Math.max(0, W - lx)} height={Y_AXIS - Y_TOP} className={t.passZone} />

              {lx - X0 > 130 ? <text x={lx - 12} y={Y_TOP + 22} textAnchor="end" className={t.zoneLabel}>Judge fails</text> : null}
              {X1 - lx > 130 ? <text x={lx + 12} y={Y_TOP + 22} className={t.zoneLabel}>Judge passes</text> : null}

              {/* row labels sit on whichever side the threshold line is not */}
              <text x={labelsRight ? X1 : X0} y={Y_PASS - 20} textAnchor={labelsRight ? "end" : "start"} className={t.rowLabel}>Human pass</text>
              <text x={labelsRight ? X1 : X0} y={Y_FAIL - 20} textAnchor={labelsRight ? "end" : "start"} className={t.rowLabel}>Human fail</text>
              <path d={`M${X0} ${Y_PASS}H${X1}M${X0} ${Y_FAIL}H${X1}`} className={t.rowRule} />

              <path d={`M${X0} ${Y_AXIS}H${X1}`} className={t.axis} />
              {TICKS.map((v) => (
                <g key={v}>
                  <path d={`M${sx(v)} ${Y_AXIS}v5`} className={t.axis} />
                  <text x={sx(v)} y={Y_AXIS + 24} textAnchor={v === 0 ? "start" : v === 1 ? "end" : "middle"} className={t.tick}>{fmt(v)}</text>
                </g>
              ))}
              <text x={W / 2} y={Y_AXIS + 48} textAnchor="middle" className={t.tick}>Judge score</text>

              {EXAMPLES.map((e) => {
                const judge = e.score >= th;
                const wrong = judge !== e.human;
                const cx = sx(e.score);
                const cy = e.human ? Y_PASS : Y_FAIL;
                return (
                  <g key={`${e.human}-${e.score}`}>
                    {wrong ? <circle cx={cx} cy={cy} r={R + 2.75} className={t.miss} /> : null}
                    <circle cx={cx} cy={cy} r={R} className={t.dot} data-human={e.human ? "pass" : "fail"} data-judge={judge ? "pass" : "fail"} />
                  </g>
                );
              })}

              <line x1={lx} y1={Y_TOP} x2={lx} y2={Y_AXIS} className={t.line} />
              <g className={t.handle}>
                <circle cx={lx} cy={(Y_PASS + Y_FAIL) / 2} r={18} className={s.handleHit} />
                <circle cx={lx} cy={(Y_PASS + Y_FAIL) / 2} r={6.5} className={s.handleDot} />
              </g>
            </svg>
          </figure>
          <div className={s.legend}>
            <span><i className={t.keyPass} />human pass</span>
            <span><i className={t.keyFail} />human fail</span>
            <span><i className={t.keyHollow} />hollow: the judge fails it</span>
            <span><i className={t.keyMiss} />dashed ring: judge and human disagree</span>
          </div>
          <p className={s.caption}>Illustrative scores, made up for this example. Not results from a real judge.</p>
        </div>

        <div className={s.side}>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Threshold</span>
                <span className={s.value}>{fmt(th)}</span>
              </span>
              <input type="range" min={0} max={1} step={0.01} value={th} onChange={(e) => setTh(Number(e.target.value))} />
            </label>
          </div>

          <output className={t.rates} aria-live="polite">
            <div>
              <span className={s.label}>Precision</span>
              <span className={t.rate}>{fmtP(x.precision)}</span>
              <span className={t.meter}><i style={{ width: `${(x.precision ?? 0) * 100}%` }} /></span>
              <span className={s.caption}>{x.tp} of {x.tp + x.fp} judge passes are right</span>
            </div>
            <div>
              <span className={s.label}>Recall</span>
              <span className={t.rate}>{fmt(x.recall)}</span>
              <span className={t.meter}><i style={{ width: `${x.recall * 100}%` }} /></span>
              <span className={s.caption}>{x.tp} of {HUMAN_PASSES} human passes found</span>
            </div>
          </output>

          <div className={s.sideBlock}>
            <table className={t.matrix}>
              <caption className={s.label}>Confusion Counts</caption>
              <thead>
                <tr>
                  <td />
                  <th scope="col">Judge Pass</th>
                  <th scope="col">Judge Fail</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Human Pass</th>
                  <td>{x.tp}<span>true pass</span></td>
                  <td data-wrong>{x.fn}<span>missed</span></td>
                </tr>
                <tr>
                  <th scope="row">Human Fail</th>
                  <td data-wrong>{x.fp}<span>false pass</span></td>
                  <td>{x.tn}<span>true fail</span></td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className={`${s.sideBlock} ${s.note}`}>{note}</p>
        </div>
      </div>
    </div>
  );
}
