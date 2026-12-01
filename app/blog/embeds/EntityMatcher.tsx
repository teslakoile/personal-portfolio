"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import s from "./embeds.module.css";
import m from "./entityMatcher.module.css";
import type { EmbedProps } from "./registry";

/**
 * Entity matcher: ten pairs of company and person names, each labelled as the
 * same entity or two different ones. The reader picks a similarity measure
 * (exact match after normalizing, Jaro-Winkler, or token set ratio, all
 * computed here in plain TypeScript) and drags the match threshold across the
 * score column, or uses the slider. Every pair at or above the threshold
 * merges, and the bar counts the false merges and missed matches, so each
 * setting shows what it trades. The pairs are illustrative, written to show
 * each measure's failure modes; they are not from a real dataset.
 */

type Pair = { a: string; b: string; same: boolean };

const PAIRS: Pair[] = [
  { a: "Acme Corp.", b: "ACME Corporation", same: true },
  { a: "Jon Smith", b: "John Smith", same: true },
  { a: "Apple Inc", b: "Applebee's", same: false },
  { a: "Smith, John", b: "John Smith", same: true },
  { a: "John Smith", b: "Joan Smith", same: false },
  { a: "Microsoft Corp", b: "Microsft Corp", same: true },
  { a: "Delta Air Lines", b: "Delta Dental", same: false },
  { a: "Robert Brown", b: "Bob Brown", same: true },
  { a: "Acme Corp.", b: "Acme Holdings", same: false },
  { a: "International Business Machines", b: "IBM", same: true },
];

const SUFFIXES = new Set(["inc", "corp", "corporation", "co", "company", "ltd", "llc", "plc"]);

/** Lowercase, drop punctuation, and drop legal suffixes such as Inc and Corp. */
function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !SUFFIXES.has(t))
    .join(" ");
}

function jaro(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const window = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aHit = new Array<boolean>(a.length).fill(false);
  const bHit = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - window); j < Math.min(b.length, i + window + 1); j++) {
      if (!bHit[j] && a[i] === b[j]) {
        aHit[i] = bHit[j] = true;
        matches++;
        break;
      }
    }
  }
  if (!matches) return 0;
  let transposed = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aHit[i]) continue;
    while (!bHit[k]) k++;
    if (a[i] !== b[k]) transposed++;
    k++;
  }
  return (matches / a.length + matches / b.length + (matches - transposed / 2) / matches) / 3;
}

/** Jaro similarity, boosted by up to four shared leading characters. */
function jaroWinkler(a: string, b: string): number {
  const j = jaro(a, b);
  let prefix = 0;
  while (prefix < Math.min(4, a.length, b.length) && a[prefix] === b[prefix]) prefix++;
  return j + prefix * 0.1 * (1 - j);
}

function lcsLength(a: string, b: string): number {
  const row = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let diag = 0;
    for (let j = 1; j <= b.length; j++) {
      const up = row[j];
      row[j] = a[i - 1] === b[j - 1] ? diag + 1 : Math.max(row[j], row[j - 1]);
      diag = up;
    }
  }
  return row[b.length];
}

/** Indel similarity, as in RapidFuzz `fuzz.ratio`, on a 0 to 1 scale. */
function ratio(a: string, b: string): number {
  const total = a.length + b.length;
  return total ? (2 * lcsLength(a, b)) / total : 1;
}

/** RapidFuzz `token_set_ratio`: compare the shared words against each name's full word set. */
function tokenSetRatio(a: string, b: string): number {
  const ta = new Set(a.split(" ").filter(Boolean));
  const tb = new Set(b.split(" ").filter(Boolean));
  const shared = [...ta].filter((t) => tb.has(t)).sort().join(" ");
  const onlyA = [...ta].filter((t) => !tb.has(t)).sort().join(" ");
  const onlyB = [...tb].filter((t) => !ta.has(t)).sort().join(" ");
  const withA = [shared, onlyA].filter(Boolean).join(" ");
  const withB = [shared, onlyB].filter(Boolean).join(" ");
  return Math.max(shared ? ratio(shared, withA) : 0, shared ? ratio(shared, withB) : 0, ratio(withA, withB));
}

type MeasureId = "exact" | "jaro-winkler" | "token-set";

const MEASURES: { id: MeasureId; label: string; score: (a: string, b: string) => number; note: string }[] = [
  {
    id: "exact",
    label: "Exact Match",
    score: (a, b) => (a === b ? 1 : 0),
    note: "Exact match merges two records only when the normalized names are identical. It makes no false merges here, but it misses every typo, nickname, and reordered name. It scores only 0 or 1, so the threshold changes nothing until it reaches 0.",
  },
  {
    id: "jaro-winkler",
    label: "Jaro-Winkler",
    score: jaroWinkler,
    note: "Jaro-Winkler counts characters the names share in nearly the same position and rewards a shared start. It forgives the typo in Microsft, but the same start pulls Apple Inc toward Applebee's and Delta Air Lines toward Delta Dental.",
  },
  {
    id: "token-set",
    label: "Token Set Ratio",
    score: tokenSetRatio,
    note: "Token set ratio compares the words the names share and ignores their order, so Smith, John matches John Smith. When every word of one name is inside the other it scores 1, so Acme Holdings merges into Acme Corp. at any threshold.",
  },
];

const NORMALIZED = PAIRS.map((p) => [normalize(p.a), normalize(p.b)] as const);

/** Scores per measure, rounded to two places so the shown score and the merge decision agree. */
const SCORES: Record<MeasureId, number[]> = Object.fromEntries(
  MEASURES.map((ms) => [ms.id, NORMALIZED.map(([a, b]) => Math.round(ms.score(a, b) * 100) / 100)]),
) as Record<MeasureId, number[]>;

const STEPS = Array.from({ length: 101 }, (_, i) => i / 100);

function tally(scores: number[], t: number) {
  let falseMerges = 0;
  let missed = 0;
  let merged = 0;
  scores.forEach((sc, i) => {
    const merge = sc >= t;
    if (merge) merged++;
    if (merge && !PAIRS[i].same) falseMerges++;
    if (!merge && PAIRS[i].same) missed++;
  });
  return { falseMerges, missed, merged };
}

/** The lowest threshold with no false merges, and the highest with no missed matches, or null if none exists. */
const TARGETS: Record<MeasureId, { noFalse: number | null; noMissed: number | null }> = Object.fromEntries(
  MEASURES.map((ms) => {
    const sc = SCORES[ms.id];
    const noFalse = STEPS.find((t) => tally(sc, t).falseMerges === 0) ?? null;
    const noMissed = [...STEPS].reverse().find((t) => tally(sc, t).missed === 0) ?? null;
    return [ms.id, { noFalse, noMissed }];
  }),
) as Record<MeasureId, { noFalse: number | null; noMissed: number | null }>;

const fmt = (n: number) => n.toFixed(2);

/** Round to 0.01, and settle on a multiple of 0.05 when the pointer is close to one. */
function snap(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  const near = Math.round(c * 20) / 20;
  return Math.abs(c - near) < 0.012 ? near : Math.round(c * 100) / 100;
}

function list(nums: number[]): string {
  if (nums.length <= 1) return nums.join("");
  return `${nums.slice(0, -1).join(", ")} and ${nums[nums.length - 1]}`;
}

export function EntityMatcher({ props }: EmbedProps) {
  const start = MEASURES.find((ms) => ms.id === props.measure)?.id ?? "jaro-winkler";
  const parsed = Number.parseFloat(props.threshold ?? "");
  const [measure, setMeasure] = useState<MeasureId>(start);
  const [threshold, setThreshold] = useState(Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : 0.9);
  const [dragging, setDragging] = useState(false);
  const scaleRef = useRef<HTMLSpanElement>(null);

  const scores = SCORES[measure];
  const current = MEASURES.find((ms) => ms.id === measure)!;
  const targets = TARGETS[measure];

  const rows = useMemo(
    () =>
      PAIRS.map((p, i) => {
        const score = scores[i];
        const merged = score >= threshold;
        const error = merged && !p.same ? "False merge" : !merged && p.same ? "Missed match" : null;
        return { ...p, n: i + 1, score, merged, error };
      }),
    [scores, threshold],
  );
  const { falseMerges, missed, merged } = tally(scores, threshold);
  const falseRows = rows.filter((r) => r.error === "False merge").map((r) => r.n);
  const missedRows = rows.filter((r) => r.error === "Missed match").map((r) => r.n);

  const state =
    !falseMerges && !missed
      ? `At ${fmt(threshold)} every pair is decided correctly.`
      : [
          falseMerges ? `${falseMerges === 1 ? "Pair" : "Pairs"} ${list(falseRows)} ${falseMerges === 1 ? "merges" : "merge"} two different entities.` : "",
          missed ? `${missed === 1 ? "Pair" : "Pairs"} ${list(missedRows)} ${missed === 1 ? "stays" : "stay"} apart though ${missed === 1 ? "it is" : "each is"} one entity.` : "",
        ]
          .filter(Boolean)
          .join(" ");

  function setFromPointer(e: ReactPointerEvent<HTMLDivElement>) {
    const box = scaleRef.current?.getBoundingClientRect();
    if (!box || !box.width) return;
    setThreshold(snap((e.clientX - box.left) / box.width));
  }

  const pct = `${threshold * 100}%`;

  return (
    <div className={s.shell}>
      <div className={s.bar}>
        <div className={s.pills} role="group" aria-label="Similarity measure">
          {MEASURES.map((ms) => (
            <button key={ms.id} type="button" className={s.pill} data-active={measure === ms.id || undefined} onClick={() => setMeasure(ms.id)}>
              {ms.label}
            </button>
          ))}
        </div>
        <output className={m.readouts} aria-live="polite">
          <span className={s.readout}>
            <span className={s.label}>False merges</span>
            <span className={s.figure}>{falseMerges}</span>
          </span>
          <span className={s.readout}>
            <span className={s.label}>Missed matches</span>
            <span className={s.figure}>{missed}</span>
          </span>
        </output>
      </div>

      <div className={s.cells}>
        <div className={m.main}>
          <div
            className={m.grid}
            role="table"
            aria-label={`${PAIRS.length} name pairs scored by ${current.label} at threshold ${fmt(threshold)}: ${merged} merge, ${falseMerges} false merges, ${missed} missed matches`}
            style={{ ["--t" as string]: pct }}
          >
            <div className={m.row} role="row">
              <span className={m.head} role="columnheader">Records</span>
              <span className={`${m.head} ${m.truthCol}`} role="columnheader">Truth</span>
              <span className={`${m.head} ${m.scaleHead}`} aria-hidden />
              <span className={`${m.head} ${m.scoreHead} ${m.scoreCol}`} role="columnheader">Score</span>
              <span className={m.head} role="columnheader">Result</span>
            </div>

            {rows.map((r) => (
              <div key={r.n} className={m.row} role="row" data-error={r.error ? "" : undefined}>
                <span className={m.records} role="cell">
                  <span className={m.num}>{r.n}</span>
                  <span className={m.names}>
                    <span>{r.a}</span>
                    <span>{r.b}</span>
                  </span>
                </span>
                <span className={`${m.truth} ${m.truthCol}`} role="cell">
                  {r.same ? "Same" : "Different"}
                </span>
                <span className={m.track} aria-hidden>
                  <span className={m.inner}>
                    <i className={m.dot} data-same={r.same || undefined} style={{ left: `${r.score * 100}%` }} />
                  </span>
                </span>
                <span className={`${m.score} ${m.scoreCol}`} role="cell">
                  {fmt(r.score)}
                </span>
                <span className={m.result} role="cell">
                  <span>{r.merged ? "Merged" : "Kept apart"}</span>
                  {r.error ? <span className={m.error}>{r.error}</span> : null}
                  <span className={m.mobileScore} aria-hidden>
                    Score {fmt(r.score)}
                  </span>
                </span>
              </div>
            ))}

            <div className={m.row} aria-hidden>
              <span />
              <span className={m.truthCol} />
              <span className={m.ticks}>
                <span className={m.inner}>
                  {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                    <span key={v} className={m.tick} data-minor={v === 0.25 || v === 0.75 || undefined} style={{ left: `${v * 100}%` }}>
                      {v}
                    </span>
                  ))}
                </span>
              </span>
              <span className={m.scoreCol} />
              <span />
            </div>

            {/* the merge zone, the threshold line, and the drag surface, all over the score column */}
            <span className={m.zone} aria-hidden>
              <span className={m.inner}>
                <span className={m.zoneFill} />
                <span className={m.line} />
              </span>
            </span>
            <div
              className={m.drag}
              data-dragging={dragging || undefined}
              aria-hidden
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
                setFromPointer(e);
              }}
              onPointerMove={(e) => {
                if (dragging) setFromPointer(e);
              }}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
            >
              <span className={m.inner}>
                <span ref={scaleRef} className={m.scaleBox} />
                <span className={m.knob} />
                <span className={m.knobValue}>{fmt(threshold)}</span>
              </span>
            </div>
          </div>

          <div className={m.foot}>
            <div className={s.legend}>
              <span><i className={m.keySame} />Same entity</span>
              <span><i className={m.keyDiff} />Different entities</span>
              <span><i className={m.keyZone} />Merges, at or above the threshold</span>
            </div>
            <p className={s.caption}>
              Every measure compares the names after lowercasing, removing punctuation, and dropping suffixes such as Inc and Corp. The pairs are examples written to show each failure mode.
            </p>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Match threshold</span>
                <span className={s.value}>{fmt(threshold)}</span>
              </span>
              <input type="range" min={0} max={1} step={0.01} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
            </label>
            <div className={`${s.chipRow} ${m.chips}`}>
              <button
                type="button"
                className={s.chip}
                disabled={targets.noFalse === null}
                data-active={(targets.noFalse !== null && threshold === targets.noFalse) || undefined}
                onClick={() => targets.noFalse !== null && setThreshold(targets.noFalse)}
              >
                No False Merges
              </button>
              <button
                type="button"
                className={s.chip}
                disabled={targets.noMissed === null}
                data-active={(targets.noMissed !== null && threshold === targets.noMissed) || undefined}
                onClick={() => targets.noMissed !== null && setThreshold(targets.noMissed)}
              >
                No Missed Matches
              </button>
            </div>
            {targets.noFalse === null ? (
              <p className={s.caption} style={{ marginTop: 8 }}>No threshold avoids every false merge with {current.label.toLowerCase()}.</p>
            ) : null}
          </div>
          <dl className={s.kvs}>
            <div>
              <dt className={s.label}>Merged</dt>
              <dd>{merged}</dd>
            </div>
            <div>
              <dt className={s.label}>Kept apart</dt>
              <dd>{PAIRS.length - merged}</dd>
            </div>
            <div>
              <dt className={s.label}>Correct</dt>
              <dd>{PAIRS.length - falseMerges - missed} of {PAIRS.length}</dd>
            </div>
          </dl>
          <div className={s.sideBlock}>
            <p className={s.note} style={{ margin: 0 }}>{current.note}</p>
            <p className={m.state}>{state}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
