"use client";

import { useState } from "react";
import { LiveSteps, type StepRow } from "../kyllm-ui/LiveSteps";
import c from "../kyllm-loader/compare.module.css";

/**
 * Four labels for the think step that opens every round after a tool round,
 * on the step timings of a localhost answer that read Wishlist and drew a diagram.
 */

const row = (id: number, kind: StepRow["kind"], label: string, start: number, end: number): StepRow => ({ id, kind, label, detail: "", start, end, state: "done" });
const head = [row(1, "think", "", 0, 1210), row(2, "tool", "Looking Up Wishlist", 1210, 1800)];
const tail = (from: number) => [row(5, "write", "", 5660, 9670), row(6, "check", "", 9670, 9672)].map((x, i) => (i === 0 ? { ...x, id: from } : { ...x, id: from + 1 }));

const OPTIONS: { name: string; note: string; steps: StepRow[] }[] = [
  {
    name: "Now: Reading What It Found",
    note: "The live label for every step after a tool round.",
    steps: [...head, row(3, "think", "Reading What It Found", 1800, 2780), row(4, "tool", "Drawing a Diagram", 2780, 5660), ...tail(5)],
  },
  {
    name: "A. Name the Next Step",
    note: "The step reads Thinking while it runs, then takes its name from the call it leads to: Planning the Diagram, Choosing What to Read, or Choosing a Chart.",
    steps: [...head, row(3, "think", "Planning the Diagram", 1800, 2780), row(4, "tool", "Drawing a Diagram", 2780, 5660), ...tail(5)],
  },
  {
    name: "B. Fold Into the Next Step",
    note: "No separate row. The tool step starts when the round starts, so Drawing a Diagram covers deciding on it and writing it. A round that ends in the answer already folds into Writing the Answer this way.",
    steps: [...head, row(3, "tool", "Drawing a Diagram", 1800, 5660), ...tail(4)],
  },
  {
    name: "C. Name What It Read",
    note: "The step names the result it is working from: Reading Wishlist after a file, Reading the Search Results after a search.",
    steps: [...head, row(3, "think", "Reading Wishlist", 1800, 2780), row(4, "tool", "Drawing a Diagram", 2780, 5660), ...tail(5)],
  },
  {
    name: "D. One Plain Label",
    note: "The same label after every tool round.",
    steps: [...head, row(3, "think", "Thinking It Over", 1800, 2780), row(4, "tool", "Drawing a Diagram", 2780, 5660), ...tail(5)],
  },
];

export function Options() {
  const [t0] = useState(0);
  return (
    <div className={c.grid}>
      {OPTIONS.map((o) => (
        <section key={o.name} className={c.col}>
          <h2 className={c.name}>{o.name}</h2>
          <p className={c.note}>{o.note}</p>
          <div className={c.chat} style={{ minHeight: 0 }}>
            <LiveSteps run={{ t0, steps: o.steps, end: 9672, outcome: "ok" }} startOpen />
          </div>
        </section>
      ))}
    </div>
  );
}
