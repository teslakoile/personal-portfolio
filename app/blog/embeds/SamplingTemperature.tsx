"use client";

import { useState } from "react";
import type { EmbedProps } from "./registry";
import s from "./embeds.module.css";
import c from "./samplingTemperature.module.css";

/**
 * Sampling temperature for next-token prediction. Eight candidate next tokens
 * for the prompt "The capital of France is" have fixed, made-up logits. The
 * reader sets the temperature (0 to 2) and a top-p cutoff with sliders, or
 * picks a preset. Each bar is the probability the sampler draws that token:
 * the softmax of logit / temperature, with the tail that top-p cuts shown as
 * a dashed outline and the kept tokens renormalized. Sample draws tokens from
 * that distribution and tallies them, so the share of draws can be compared
 * with the bars. Changing a control clears the tally.
 */

type Token = { text: string; logit: number };

// illustrative logits, sorted from most to least likely
const TOKENS: Token[] = [
  { text: "Paris", logit: 6.0 },
  { text: "a", logit: 4.4 },
  { text: "the", logit: 4.0 },
  { text: "located", logit: 3.6 },
  { text: "one", logit: 3.0 },
  { text: "known", logit: 2.6 },
  { text: "home", logit: 2.0 },
  { text: "Lyon", logit: 1.4 },
];
const N = TOKENS.length;
const ZEROS = TOKENS.map(() => 0);

type Preset = { id: string; label: string; temp: number; topP: number };

const PRESETS: Preset[] = [
  { id: "greedy", label: "Greedy", temp: 0, topP: 1 },
  { id: "default", label: "Default", temp: 1, topP: 1 },
  { id: "creative", label: "Creative", temp: 1.5, topP: 1 },
  { id: "top-p", label: "Top-p 0.9", temp: 1, topP: 0.9 },
];

const T_MIN = 0;
const T_MAX = 2;
const T_STEP = 0.05;
const P_MIN = 0.5;
const P_STEP = 0.05;

const round2 = (n: number) => Math.round(n * 100) / 100;
const fmt = (n: number) => round2(n).toFixed(2);
const pct = (p: number) => {
  if (p <= 0) return "0%";
  if (p >= 0.9995) return "100%";
  return p < 0.1 ? `${(p * 100).toFixed(1)}%` : `${Math.round(p * 100)}%`;
};

type Dist = { before: number[]; kept: boolean[]; probs: number[] };

/** Softmax at a temperature, then the top-p cut over the sorted tokens and a renormalize. */
function distribution(temp: number, topP: number): Dist {
  let before: number[];
  if (temp <= 0) {
    before = TOKENS.map((_, i) => (i === 0 ? 1 : 0));
  } else {
    const max = TOKENS[0].logit;
    const w = TOKENS.map((t) => Math.exp((t.logit - max) / temp));
    const sum = w.reduce((a, b) => a + b, 0);
    before = w.map((x) => x / sum);
  }
  let cum = 0;
  const kept = before.map((p) => {
    const keep = topP >= 1 || cum < topP - 1e-9;
    cum += p;
    return keep;
  });
  const keptMass = before.reduce((a, p, i) => a + (kept[i] ? p : 0), 0);
  const probs = before.map((p, i) => (kept[i] ? p / keptMass : 0));
  return { before, kept, probs };
}

function entropyBits(probs: number[]) {
  return probs.reduce((h, p) => (p > 0 ? h - p * Math.log2(p) : h), 0);
}

function draw(probs: number[]) {
  const r = Math.random();
  let cum = 0;
  for (let i = 0; i < N; i++) {
    cum += probs[i];
    if (r < cum) return i;
  }
  return probs.findLastIndex((p) => p > 0);
}

function noteFor(temp: number, topP: number, cut: number) {
  let t: string;
  if (temp <= 0) t = "At temperature 0 the sampler always takes the most likely token, so every draw is Paris.";
  else if (temp < 1) t = "Below 1, dividing the logits by the temperature widens the gaps between them, so Paris takes even more of the probability.";
  else if (temp === 1) t = "At 1 the bars are the model's own softmax over the logits.";
  else t = "Above 1, dividing by the temperature shrinks the gaps between logits, so the distribution flattens and tokens such as Lyon get drawn more often.";
  if (topP < 1 && cut > 0) {
    t += ` Top-p keeps the fewest top tokens whose probabilities add up to ${fmt(topP)}, cuts the other ${cut}, and rescales the rest to sum to 1.`;
  }
  return t;
}

export function SamplingTemperature({ props }: EmbedProps) {
  const start = PRESETS.find((p) => p.id === props.preset) ?? PRESETS[0];
  const [temp, setTemp] = useState(start.temp);
  const [topP, setTopP] = useState(start.topP);
  const [tally, setTally] = useState<number[]>(ZEROS);
  const [last, setLast] = useState<number | null>(null);

  const { before, kept, probs } = distribution(temp, topP);
  const draws = tally.reduce((a, b) => a + b, 0);
  const keptCount = kept.filter(Boolean).length;
  const cut = N - keptCount;
  const active = PRESETS.find((p) => p.temp === temp && p.topP === topP)?.id;

  const apply = (t: number, p: number) => {
    setTemp(t);
    setTopP(p);
    setTally(ZEROS);
    setLast(null);
  };

  const sample = (n: number) => {
    const next = [...tally];
    let i = 0;
    for (let k = 0; k < n; k++) {
      i = draw(probs);
      next[i]++;
    }
    setTally(next);
    setLast(i);
  };

  const label = TOKENS.map((t, i) => `${t.text} ${kept[i] ? pct(probs[i]) : "cut"}`).join(", ");

  return (
    <div className={s.shell}>
      <div className={s.bar}>
        <div className={s.pills} role="group" aria-label="Sampling preset">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={s.pill} data-active={active === p.id || undefined} onClick={() => apply(p.temp, p.topP)}>
              {p.label}
            </button>
          ))}
        </div>
        <output className={s.readout} aria-live="polite">
          <span className={s.label}>Chance of Paris</span>
          <span className={s.figure}>{pct(probs[0])}</span>
        </output>
      </div>

      <div className={s.cells}>
        <div className={s.plotCell}>
          <p className={c.prompt}>
            The capital of France is <span className={c.blank}>next token</span>
          </p>
          <div className={`${s.plot} ${c.plot}`} role="img" aria-label={`Temperature ${fmt(temp)}, top-p ${fmt(topP)}: ${label}`}>
            <div className={c.head} aria-hidden="true">
              <span>Token</span>
              <span>Probability</span>
              <span className={c.num}>Chance</span>
              <span className={c.num}>Draws</span>
            </div>
            {TOKENS.map((t, i) => {
              const share = draws ? tally[i] / draws : 0;
              return (
                <div key={t.text} className={c.row} data-cut={!kept[i] || undefined} data-last={last === i || undefined}>
                  <span className={c.token}>{t.text}</span>
                  <span className={c.track}>
                    {kept[i] ? (
                      <i className={c.fill} style={{ width: `${probs[i] * 100}%` }} />
                    ) : (
                      <i className={c.ghost} style={{ width: `${before[i] * 100}%` }} />
                    )}
                    <i className={c.share} style={{ width: `${share * 100}%` }} />
                  </span>
                  <span className={c.num}>{kept[i] ? pct(probs[i]) : "cut"}</span>
                  <span className={c.num}>{tally[i]}</span>
                </div>
              );
            })}
          </div>
          <div className={s.legend}>
            <span><i className={c.keyFill} />chance the sampler draws it</span>
            <span><i className={c.keyGhost} />cut by top-p, chance before the cut</span>
            <span><i className={`${s.keyLine} ${c.keyShare}`} />share of draws so far</span>
          </div>
          <p className={c.caption}>Illustrative logits, made up for this example.</p>
        </div>

        <div className={s.side}>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Temperature</span>
                <span className={s.value}>{fmt(temp)}</span>
              </span>
              <input type="range" min={T_MIN} max={T_MAX} step={T_STEP} value={temp} onChange={(e) => apply(round2(Number(e.target.value)), topP)} />
            </label>
          </div>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Top-p</span>
                <span className={s.value}>{topP >= 1 ? "Off" : fmt(topP)}</span>
              </span>
              <input type="range" min={P_MIN} max={1} step={P_STEP} value={topP} onChange={(e) => apply(temp, round2(Number(e.target.value)))} />
            </label>
          </div>

          <p className={`${s.sideBlock} ${s.note}`}>{noteFor(temp, topP, cut)}</p>

          <dl className={s.kvs}>
            <div><dt className={s.label}>Entropy</dt><dd>{fmt(entropyBits(probs))} bits</dd></div>
            <div><dt className={s.label}>Kept</dt><dd>{keptCount} of {N}</dd></div>
            <div><dt className={s.label}>Last Draw</dt><dd>{last === null ? "None" : TOKENS[last].text}</dd></div>
          </dl>

          <div className={s.sideBlock}>
            <div className={c.transport}>
              <button type="button" className={s.pill} onClick={() => sample(1)}>Sample</button>
              <button type="button" className={s.pill} onClick={() => sample(50)}>Sample 50</button>
              <button type="button" className={s.pill} disabled={draws === 0} onClick={() => { setTally(ZEROS); setLast(null); }}>Reset</button>
            </div>
            <p className={c.drawCount}>{draws === 0 ? "No draws yet" : `${draws} ${draws === 1 ? "draw" : "draws"} at these settings`}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
