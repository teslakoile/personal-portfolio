"use client";

import { AnswerDiagram } from "../../samples/kyllm-ui/AnswerDiagram";
import { checkDiagramSpec, parseSpec } from "../lib/figures";
import type { EmbedProps } from "./registry";
import { FigureErrors } from "./FigureErrors";

/** An architecture diagram from the JSON spec in `props.spec`, placed and drawn with KYLLM's diagram renderer. */
export function Diagram({ props }: EmbedProps) {
  const parsed = parseSpec(props.spec);
  const checked = "ok" in parsed ? checkDiagramSpec(parsed.ok) : parsed;
  if ("errors" in checked) return <FigureErrors what="diagram" errors={checked.errors} />;
  return (
    <div data-figure="diagram">
      <AnswerDiagram diagram={checked.ok} fit />
    </div>
  );
}
