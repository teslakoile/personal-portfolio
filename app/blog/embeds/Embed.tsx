"use client";

import { Component, type ComponentType, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { EmbedKind, EmbedProps } from "./registry";
import s from "./embeds.module.css";

/**
 * Renders one embed by kind. Each component is a separate dynamic import, so
 * it lands in its own chunk and a page downloads only the embeds it renders.
 * The imports live in this client file because Next.js does not code split a
 * client component that a server component imports dynamically.
 */
const COMPONENTS: Record<EmbedKind, ComponentType<EmbedProps>> = {
  determinant: dynamic(() => import("./Determinant").then((m) => m.Determinant)),
  "grader-playground": dynamic(() => import("./GraderPlayground").then((m) => m.GraderPlayground)),
  "gradient-descent": dynamic(() => import("./GradientDescent").then((m) => m.GradientDescent)),
  "threshold-explorer": dynamic(() => import("./ThresholdExplorer").then((m) => m.ThresholdExplorer)),
  "context-packer": dynamic(() => import("./ContextPacker").then((m) => m.ContextPacker)),
  "entity-matcher": dynamic(() => import("./EntityMatcher").then((m) => m.EntityMatcher)),
  "sampling-temperature": dynamic(() => import("./SamplingTemperature").then((m) => m.SamplingTemperature)),
  chart: dynamic(() => import("./Chart").then((m) => m.Chart)),
  diagram: dynamic(() => import("./Diagram").then((m) => m.Diagram)),
};

/** Keeps one broken embed from taking down the rest of the post. */
class EmbedBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Embed failed to render", error);
  }

  render() {
    if (this.state.failed) {
      return <p className={s.failed}>This interactive block could not load. Refresh the page to try again.</p>;
    }
    return this.props.children;
  }
}

export function Embed({ kind, props }: { kind: string; props: Record<string, string> }) {
  const Comp = COMPONENTS[kind as EmbedKind];
  if (!Comp) return null;
  return (
    <EmbedBoundary>
      <Comp props={props} />
    </EmbedBoundary>
  );
}
