"use client";

import { useId, useState, type ComponentType, type CSSProperties } from "react";
import {
  Activity, AppWindow, Bot, Cloud, Container, Database, Globe, HardDrive, Monitor, Package, Plug, Puzzle,
  Server, Sparkles, Split, User, Workflow, Zap, type LucideProps,
} from "lucide-react";
import type { Diagram, PartKind } from "../../_kyllm/protocol";
import { G, LABEL_LINE, STACK, layout } from "../../_kyllm/diagramLayout";
import { labelBox } from "../../_kyllm/diagramGeometry";
import { serviceIcon } from "../../_brand/serviceIcons";
import { orgLogo, toolLogo } from "../../_brand/logos";
import s from "./answerDiagram.module.css";

/**
 * A KYLLM answer's architecture diagram, drawn from the spec the route
 * checked (app/_kyllm/diagram.ts) with the layout both share
 * (app/_kyllm/diagramLayout.ts). The brand look, picked 2026-12-07: a square
 * card ruled into title, drawing, and footer cells; square parts on a
 * two-column grid, each with an icon tile in the data-block colors for its
 * kind, or the official logo when the label names a known tool or cloud
 * service; the subject in light orange with an orange border; groups with a
 * grey label band; the source and stack in the footer; the site tooltip on
 * hover.
 */

type Cat = "client" | "compute" | "data" | "ai" | "external";
const KIND: Record<PartKind, [ComponentType<LucideProps>, Cat, string]> = {
  person: [User, "client", "Person"], assistant: [Bot, "ai", "AI assistant"], model: [Sparkles, "ai", "Model"],
  app: [AppWindow, "compute", "App"], service: [Server, "compute", "Service"], pipeline: [Workflow, "compute", "Pipeline"],
  database: [Database, "data", "Database"], storage: [HardDrive, "data", "File storage"], extension: [Puzzle, "client", "Extension"],
  browser: [Monitor, "client", "Browser"], external: [Plug, "external", "Outside API"], cloud: [Cloud, "external", "Cloud"],
  container: [Container, "compute", "Containers"], loadbalancer: [Split, "client", "Load balancer"], dns: [Globe, "client", "DNS"],
  cache: [Zap, "data", "Cache"], registry: [Package, "data", "Registry"], monitor: [Activity, "external", "Monitoring"],
};
/** Icon tiles in the brand's data-block colors (app/_brand/brand.module.css): tile fill, icon ink. */
const TILE: Record<Cat, [string, string]> = {
  client: ["#e4dfd8", "#57534e"], compute: ["#86a9c8", "#fff"], data: ["#7fb99a", "#fff"], ai: ["#e9b65c", "#fff"], external: ["#e4dfd8", "#57534e"],
};
/** The subject: a light orange box with an orange border, in KYLLM's data highlight (the chart's orange, not the site's coral). */
const SUBJECT = { fill: "#fff7f4", stroke: "#f26a4b", tile: "#f26a4b" };
const LINE = "#e2ddd6", WIRE = "#b4aca4", BAND = "#f3f1ed";

/**
 * The part's official mark: a cloud vendor's service icon, drawn at the tile's
 * size because the vendors ship it as a tile, else a tool or organization
 * logo from /public/logos, drawn at 72% because those are bare glyphs.
 */
function partLogo(label: string): { src: string; scale: number } | null {
  const svc = serviceIcon(label)?.src;
  if (svc) return { src: svc, scale: 1 };
  const src = toolLogo(label) ?? orgLogo(label);
  return src ? { src, scale: 0.72 } : null;
}

type Tip = { x: number; y: number; title: string; text: string } | null;

/**
 * `fit` crops the drawing to the columns it uses and caps it at 1.4x the
 * chat's scale, so a diagram that uses one column sits centred in a wide
 * card instead of leaving the other column empty. The blog sets it; the
 * chat keeps the full grid.
 */
export function AnswerDiagram({ diagram, fit = false }: { diagram: Diagram; fit?: boolean }) {
  const { layout: L } = layout(diagram);
  let x0 = 0, x1 = G.W;
  if (fit) {
    const spans: [number, number][] = [
      ...[...L.parts.values()].map((b) => [b.x, b.x + b.w + (b.count ? STACK + 8 : 0)] as [number, number]),
      ...[...L.groups.values()].map((b) => [b.x, b.x + b.w] as [number, number]),
      ...L.wires.flatMap((w) => (w.label ? [[labelBox(w.label).x, labelBox(w.label).x + labelBox(w.label).w] as [number, number]] : [])),
    ];
    x0 = Math.max(0, Math.min(...spans.map((sp) => sp[0])) - 2);
    x1 = Math.min(G.W, Math.max(...spans.map((sp) => sp[1])) + 2);
  }
  const vw = x1 - x0;
  const [tip, setTip] = useState<Tip>(null);
  const arrow = `ah${useId().replace(/:/g, "")}`;
  const byId = new Map(diagram.parts.map((p) => [p.id, p]));
  const summary = `${diagram.title}. ${diagram.links.map((l) => {
    const name = (id: string) => byId.get(id)?.label ?? diagram.groups?.find((g) => g.id === id)?.label ?? id;
    return `${name(l.from)} to ${name(l.to)}${l.label ? `: ${l.label}` : ""}`;
  }).join("; ")}.`;

  return (
    <figure className={s.block} aria-label={summary}>
      <figcaption className={s.title}>{diagram.title}</figcaption>
      <div className={s.canvas}>
        <div className={s.stage} style={fit ? { maxWidth: vw * 1.4, marginInline: "auto", width: "100%" } : undefined}>
          <svg viewBox={`${x0} -1 ${vw} ${L.height + 2}`} className={s.svg} aria-hidden="true" style={{ "--min-w": `${Math.min(330, Math.round(vw * 0.95))}px` } as CSSProperties}>
            <defs>
              <marker id={arrow} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M0 0L8 4L0 8z" fill={WIRE} />
              </marker>
            </defs>
            {(diagram.groups ?? []).map((g) => {
              const b = L.groups.get(g.id)!, subj = diagram.subject === g.id;
              return (
                <g key={g.id}>
                  <rect x={b.x + 0.5} y={b.y + 0.5} width={b.w - 1} height={b.h - 1} fill={subj ? SUBJECT.fill : "#fff"} stroke={subj ? SUBJECT.stroke : LINE} />
                  <rect x={b.x + 1} y={b.y + 1} width={b.w - 2} height={G.band - 1} fill={subj ? "#ffe9e2" : BAND} />
                  <line x1={b.x + 1} x2={b.x + b.w - 1} y1={b.y + G.band + 0.5} y2={b.y + G.band + 0.5} stroke={subj ? SUBJECT.stroke : LINE} />
                  <text x={b.x + G.pad} y={b.y + 15} className={s.group}>{g.label}</text>
                </g>
              );
            })}
            {L.wires.map((w, i) => (
              <g key={i}>
                <path d={w.d} fill="none" stroke={WIRE} strokeWidth={1} markerEnd={`url(#${arrow})`} />
                {w.label ? (() => {
                  // a paper chip on the arrow, filled like whatever sits behind it, so the line stops at the words
                  const lb = labelBox(w.label), inG = [...L.groups.entries()].find(([, g]) => w.label!.x > g.x && w.label!.x < g.x + g.w && w.label!.y > g.y && w.label!.y < g.y + g.h);
                  const bg = inG ? (diagram.subject === inG[0] ? SUBJECT.fill : "#fff") : "#faf9f7";
                  return (
                    <>
                      <rect x={lb.x} y={lb.y} width={lb.w} height={lb.h} fill={bg} />
                      {w.label.lines.map((t, k) => (
                        <text key={k} x={w.label!.x} y={lb.y + 11 + k * LABEL_LINE} textAnchor="middle" className={s.link}>{t}</text>
                      ))}
                    </>
                  );
                })() : null}
              </g>
            ))}
            {diagram.parts.map((p) => {
              const b = L.parts.get(p.id)!, subj = diagram.subject === p.id;
              const [Icon, cat, kindName] = KIND[p.kind], [tint, ink] = subj ? [SUBJECT.tile, "#fff"] : TILE[cat];
              const logo = partLogo(p.label), m = b.mark, icon = m.size > 20 ? 14 : 11;
              const kindText = p.count ? `${p.count} × ${kindName}` : kindName;
              const show = () => setTip({ x: b.x + b.w / 2, y: b.y, title: p.label, text: p.detail ? `${kindText} · ${p.detail}` : kindText });
              return (
                <g key={p.id} className={s.part} onMouseEnter={show} onMouseLeave={() => setTip(null)}>
                  {b.count ? <rect x={b.x + STACK + 0.5} y={b.y + STACK + 0.5} width={b.w - 1} height={b.h - 1} fill={subj ? SUBJECT.fill : "#fff"} stroke={subj ? SUBJECT.stroke : LINE} /> : null}
                  <rect x={b.x + 0.5} y={b.y + 0.5} width={b.w - 1} height={b.h - 1} fill={subj ? SUBJECT.fill : "#fff"} stroke={subj ? SUBJECT.stroke : LINE} />
                  {logo ? (
                    // the official mark as shipped, never cropped or recoloured
                    <image href={logo.src} x={m.x + (m.size * (1 - logo.scale)) / 2} y={m.y + (m.size * (1 - logo.scale)) / 2}
                      width={m.size * logo.scale} height={m.size * logo.scale} preserveAspectRatio="xMidYMid meet" />
                  ) : (
                    <>
                      <rect x={m.x} y={m.y} width={m.size} height={m.size} fill={tint} />
                      <Icon x={m.x + (m.size - icon) / 2} y={m.y + (m.size - icon) / 2} width={icon} height={icon} color={ink} strokeWidth={1.25} absoluteStrokeWidth />
                    </>
                  )}
                  <text x={b.text.x} y={p.detail ? b.y + 19 : b.y + b.h / 2 + 4} className={s.name}>{p.label}</text>
                  {p.detail ? <text x={b.text.x} y={b.y + 33} className={s.detail}>{p.detail}</text> : null}
                  {b.count ? (
                    // how many there are: an ink tab on the box's top-right corner
                    <g>
                      <rect x={b.x + b.w - 26} y={b.y - 7} width={26} height={14} fill="#1c1917" />
                      <text x={b.x + b.w - 13} y={b.y + 3.5} textAnchor="middle" className={s.count}>×{b.count}</text>
                    </g>
                  ) : null}
                </g>
              );
            })}
          </svg>
          {tip ? (
            <div className={s.tip} role="tooltip" style={{ left: `${((tip.x - x0) / vw) * 100}%`, top: `${(tip.y / (L.height + 2)) * 100}%` }}>
              <b>{tip.title}</b>
              <span>{tip.text}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div className={s.foot}>
        <p className={s.source}>{diagram.source}</p>
        {diagram.stack?.length ? (
          <div className={s.stack}>Built with {diagram.stack.map((t) => {
            const logo = toolLogo(t);
            // eslint-disable-next-line @next/next/no-img-element
            return <code key={t}>{logo ? <img src={logo} alt="" aria-hidden="true" width={11} height={11} /> : null}{t}</code>;
          })}</div>
        ) : null}
      </div>
    </figure>
  );
}
