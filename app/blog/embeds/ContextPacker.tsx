"use client";

import { useState } from "react";
import type { EmbedProps } from "./registry";
import s from "./embeds.module.css";
import c from "./contextPacker.module.css";

/**
 * Context window packer for a RAG prompt. The bar is the whole context
 * window, to scale: the fixed pieces (system prompt, tool definitions,
 * conversation history) take the left end, the output reserve takes the
 * right end, and retrieved chunks are packed into the gap in rank order. The
 * first chunk that doesn't fit, and every chunk ranked after it, is dropped,
 * so a lower-ranked chunk never takes the place of a higher one. The reader
 * picks the window size from the pills and sets the number of retrieved
 * chunks and the output reserve with sliders. Every token count is an
 * illustrative, hard-coded value, not a measurement.
 */

type Fixed = { id: string; label: string; tokens: number };

const FIXED: Fixed[] = [
  { id: "system", label: "System prompt", tokens: 1150 },
  { id: "tools", label: "Tool definitions", tokens: 2300 },
  { id: "history", label: "Conversation history", tokens: 1900 },
];
const FIXED_TOTAL = FIXED.reduce((n, f) => n + f.tokens, 0);

// token size of each retrieved chunk, in rank order
const CHUNKS = [
  980, 1240, 760, 1410, 890, 1120, 640, 1300, 1050, 820,
  1460, 700, 1180, 930, 1020, 560, 1350, 870, 1090, 1230,
  680, 990, 1400, 790, 1110, 610, 1270, 940, 860, 1190,
  1330, 720, 1060, 900, 1480, 650, 1010, 1150, 830, 1250,
];

type Preset = { id: string; label: string; window: number; chunks: number; reserve: number };

const PRESETS: Preset[] = [
  { id: "8k", label: "8K", window: 8192, chunks: 30, reserve: 1024 },
  { id: "32k", label: "32K", window: 32768, chunks: 30, reserve: 4096 },
  { id: "128k", label: "128K", window: 131072, chunks: 30, reserve: 4096 },
];

const RESERVE_STEP = 256;
const RESERVE_MIN = 256;
const RESERVE_CAP = 16384;
const maxReserve = (size: number) =>
  Math.min(RESERVE_CAP, Math.floor((size - FIXED_TOTAL) / RESERVE_STEP) * RESERVE_STEP);

// hand-rolled grouping so server and client render the same string
const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// bar geometry, in viewBox units; the svg stretches to the cell width
const W = 1000;
const H = 48;

type Packed = { packed: number; budget: number; used: number };

function pack(n: number, budget: number): Packed {
  let used = 0;
  let packed = 0;
  for (; packed < n; packed++) {
    if (used + CHUNKS[packed] > budget) break;
    used += CHUNKS[packed];
  }
  return { packed, budget, used };
}

export function ContextPacker({ props }: EmbedProps) {
  const start = PRESETS.find((p) => p.id === props.preset) ?? PRESETS[1];
  const [presetId, setPresetId] = useState(start.id);
  const [chunks, setChunks] = useState(start.chunks);
  const [reserveWanted, setReserve] = useState(start.reserve);

  const preset = PRESETS.find((p) => p.id === presetId) ?? start;
  const size = preset.window;
  const reserveMax = maxReserve(size);
  const reserve = Math.min(reserveWanted, reserveMax);
  const budget = size - FIXED_TOTAL - reserve;
  const { packed, used } = pack(chunks, budget);
  const dropped = chunks - packed;
  const unused = budget - used;
  const next = dropped > 0 ? CHUNKS[packed] : 0;

  const choosePreset = (p: Preset) => {
    setPresetId(p.id);
    setReserve(Math.min(p.reserve, maxReserve(p.window)));
  };

  // segments left to right: fixed pieces, packed chunks, free space, reserve
  const k = W / size;
  const fixedRects: { x: number; w: number; id: string }[] = [];
  let x = 0;
  for (const f of FIXED) {
    fixedRects.push({ x, w: f.tokens * k, id: f.id });
    x += f.tokens * k;
  }
  const chunkStart = x;
  const chunkRects: { x: number; w: number }[] = [];
  for (let i = 0; i < packed; i++) {
    chunkRects.push({ x, w: CHUNKS[i] * k });
    x += CHUNKS[i] * k;
  }
  const freeX = x;
  const reserveX = W - reserve * k;

  const note =
    dropped === 0
      ? `All ${chunks} chunks fit, with ${num(unused)} tokens to spare. At this size the window is not the limit; which chunks the retriever ranks first is.`
      : packed === 0
        ? `The fixed pieces and the output reserve leave ${num(budget)} tokens, less than the top chunk's ${num(next)}. None of the retrieved context reaches the model.`
        : `The fixed pieces and the output reserve leave ${num(budget)} tokens. ${packed === 1 ? "Only the top chunk fits." : `The top ${packed} chunks fit.`} Chunk ${packed + 1} needs ${num(next)} and only ${num(unused)} remain, so it and every chunk after it are dropped.`;

  return (
    <div className={s.shell}>
      <div className={s.bar}>
        <div className={s.pills} role="group" aria-label="Context window size">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={s.pill} data-active={presetId === p.id || undefined} onClick={() => choosePreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
        <output className={s.readout} aria-live="polite">
          <span className={s.label}>Left for retrieval</span>
          <span className={s.figure}>{num(budget)}</span>
          <span className={s.label}>tokens</span>
        </output>
      </div>

      <div className={s.cells}>
        <div className={`${s.plotCell} ${c.plotCell}`}>
          <div className={c.windowHead}>
            <span className={s.label}>Context window</span>
            <span className={s.value}>{num(size)} tokens</span>
          </div>
          <figure className={`${s.plot} ${c.plot}`}>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="none"
              className={c.barSvg}
              role="img"
              aria-label={`A ${num(size)} token window: ${num(FIXED_TOTAL)} fixed tokens, ${num(reserve)} reserved for output, ${packed} of ${chunks} chunks packed using ${num(used)} tokens, ${dropped} dropped`}
            >
              {fixedRects.map((r) => (
                <rect key={r.id} x={r.x} y={0} width={r.w} height={H} className={c.fixed} />
              ))}
              {chunkRects.map((r, i) => (
                <rect key={i} x={r.x} y={0} width={r.w} height={H} className={c.chunk} />
              ))}
              <rect x={freeX} y={0} width={Math.max(0, reserveX - freeX)} height={H} className={c.free} />
              {next ? (
                <rect x={freeX} y={4} width={Math.min(next * k, W - freeX)} height={H - 8} className={c.ghost} />
              ) : null}
              <rect x={reserveX} y={0} width={reserve * k} height={H} className={c.reserve} />
              {/* rules between pieces; non-scaling so they stay 1px */}
              <path
                d={[...fixedRects.slice(1).map((r) => r.x), ...chunkRects.map((r) => r.x), freeX, reserveX]
                  .map((v) => `M${v} 0V${H}`)
                  .join("")}
                className={c.rules}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </figure>
          <div className={c.span} aria-hidden="true">
            <span
              className={c.bracket}
              style={{ left: `${(chunkStart / W) * 100}%`, width: `${((reserveX - chunkStart) / W) * 100}%` }}
            />
          </div>

          <div className={c.rankHead}>
            <span className={s.label}>Retrieved chunks in rank order</span>
            <span className={s.value}>{packed} packed, {dropped} dropped</span>
          </div>
          <ol className={c.ranks} aria-label={`${chunks} retrieved chunks`}>
            {CHUNKS.slice(0, chunks).map((t, i) => (
              <li
                key={i}
                className={c.rank}
                data-state={i < packed ? "packed" : "dropped"}
                style={{ width: Math.round(t / 34) }}
                title={`Chunk ${i + 1}: ${num(t)} tokens, ${i < packed ? "packed" : "dropped"}`}
              >
                {i + 1}
              </li>
            ))}
          </ol>

          <div className={s.legend}>
            <span><i className={c.keyFixed} />fixed pieces</span>
            <span><i className={c.keyChunk} />packed chunk</span>
            <span><i className={c.keyGhost} />dropped chunk</span>
            <span><i className={c.keyFree} />unused</span>
            <span><i className={c.keyReserve} />output reserve</span>
            <span><i className={c.keyBracket} />left for retrieval</span>
          </div>
        </div>

        <div className={s.side}>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Retrieved Chunks</span>
                <span className={s.value}>{chunks}</span>
              </span>
              <input type="range" min={1} max={CHUNKS.length} step={1} value={chunks} onChange={(e) => setChunks(Number(e.target.value))} />
            </label>
          </div>
          <div className={s.sideBlock}>
            <label className={s.slider}>
              <span className={s.sliderHead}>
                <span className={s.label}>Output Reserve</span>
                <span className={s.value}>{num(reserve)}</span>
              </span>
              <input
                type="range"
                min={RESERVE_MIN}
                max={reserveMax}
                step={RESERVE_STEP}
                value={reserve}
                onChange={(e) => setReserve(Number(e.target.value))}
              />
            </label>
          </div>

          <p className={`${s.sideBlock} ${s.note}`}>{note}</p>

          <dl className={s.kvs}>
            <div><dt className={s.label}>Packed</dt><dd>{packed} of {chunks}</dd></div>
            <div><dt className={s.label}>Dropped</dt><dd>{dropped}</dd></div>
            <div><dt className={s.label}>Unused</dt><dd>{num(unused)}</dd></div>
          </dl>

          <dl className={`${s.sideBlock} ${c.ledger}`}>
            {FIXED.map((f) => (
              <div key={f.id}><dt>{f.label}</dt><dd>{num(f.tokens)}</dd></div>
            ))}
            <div><dt>Output reserve</dt><dd>{num(reserve)}</dd></div>
            <div className={c.ledgerTotal}><dt>Left for retrieval</dt><dd>{num(budget)}</dd></div>
            <div><dt>Packed chunks</dt><dd>{num(used)}</dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}
