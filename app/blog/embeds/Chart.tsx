"use client";

import { AnswerChart } from "../../samples/kyllm-ui/AnswerChart";
import { checkChartSpec, parseSpec } from "../lib/figures";
import type { EmbedProps } from "./registry";
import { FigureErrors } from "./FigureErrors";

/** A bar or column chart from the JSON spec in `props.spec`, drawn with KYLLM's chart renderer. */
export function Chart({ props }: EmbedProps) {
  const parsed = parseSpec(props.spec);
  const checked = "ok" in parsed ? checkChartSpec(parsed.ok) : parsed;
  if ("errors" in checked) return <FigureErrors what="chart" errors={checked.errors} />;
  return <AnswerChart chart={checked.ok} />;
}
