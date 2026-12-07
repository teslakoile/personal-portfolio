import type { Diagram } from "./protocol";
import { G, HEAD, LABEL_LINE, outer, type Box, type Layout } from "./diagramLayout";

/**
 * Geometry rules a drawn diagram must meet, measured on the layout itself.
 * The placer treats any problem as a hard failure and tries the next
 * arrangement, and `npm run diagrams` runs it over the saved fixtures, so a
 * layout change that crowds a group's label band, overlaps two boxes, or runs
 * an arrow through a box fails before anyone sees it.
 */

const EPS = 0.5;
const overlaps = (a: Box, b: Box, gap = 0) =>
  a.x < b.x + b.w + gap - EPS && b.x < a.x + a.w + gap - EPS && a.y < b.y + b.h + gap - EPS && b.y < a.y + a.h + gap - EPS;
const inside = (inner: Box, outer: Box) =>
  inner.x >= outer.x - EPS && inner.y >= outer.y - EPS && inner.x + inner.w <= outer.x + outer.w + EPS && inner.y + inner.h <= outer.y + outer.h + EPS;
/** True when the segment passes through the box's interior, shrunk by 1px so an arrow that ends on an edge does not count. */
function crosses([x1, y1, x2, y2]: number[], b: Box): boolean {
  const l = b.x + 1, r = b.x + b.w - 1, t = b.y + 1, btm = b.y + b.h - 1;
  if (x1 === x2) return x1 > l && x1 < r && Math.max(y1, y2) > t && Math.min(y1, y2) < btm;
  if (y1 === y2) return y1 > t && y1 < btm && Math.max(x1, x2) > l && Math.min(x1, x2) < r;
  return false;
}

/** The paper chip a label draws behind its text, centred on the arrow. */
export function labelBox(l: { x: number; y: number; w: number; lines: string[] }): Box {
  const h = l.lines.length * LABEL_LINE + 3;
  return { x: l.x - l.w / 2 - 3, y: l.y - h / 2, w: l.w + 6, h };
}

export function geometryProblems(d: Diagram, L: Layout): string[] {
  const out: string[] = [];
  const label = (id: string) => d.parts.find((p) => p.id === id)?.label ?? d.groups?.find((g) => g.id === id)?.label ?? id;
  const groupOf = new Map(d.parts.filter((p) => p.group).map((p) => [p.id, p.group!]));
  const parts = [...L.parts.values()].map((b) => ({ ...outer(b), id: b.id })), groups = [...L.groups.values()];

  // boxes keep apart: chips in one cell by their 6px gap, anything else by at least that
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++)
    if (overlaps(parts[i], parts[j], G.chipGap - 1)) out.push(`${label(parts[i].id)} and ${label(parts[j].id)} are closer than ${G.chipGap}px`);

  // a group holds its parts below its band with the inset on every side, and nothing else
  for (const g of groups) {
    const inner = { x: g.x + G.inset, y: g.y + HEAD, w: g.w - 2 * G.inset, h: g.h - HEAD - G.inset };
    for (const p of parts) {
      const mine = groupOf.get(p.id) === g.id;
      if (mine && !inside(p, inner)) out.push(`${label(p.id)} does not sit inside ${label(g.id)} below its band with an ${G.inset}px inset`);
      if (!mine && overlaps(p, g)) out.push(`${label(p.id)} overlaps the group ${label(g.id)}`);
    }
  }
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++)
    if (overlaps(groups[i], groups[j], 4)) out.push(`the groups ${label(groups[i].id)} and ${label(groups[j].id)} touch`);

  // arrows run through no box and no group band, and their labels sit clear of every box
  const bands = groups.map((g) => ({ id: g.id, x: g.x, y: g.y, w: g.w, h: G.band }));
  for (const w of L.wires) {
    for (const seg of w.segs) {
      for (const p of parts) if (crosses(seg, p)) out.push(`an arrow runs through ${label(p.id)}`);
      for (const b of bands) if (crosses(seg, b)) out.push(`an arrow runs through the label band of ${label(b.id)}`);
    }
  }
  // labels sit on their arrows: each clears every box, every band, and every other label
  const boxes = L.wires.flatMap((w) => (w.label ? [{ text: w.label.text, ...labelBox(w.label) }] : []));
  for (const [i, lb] of boxes.entries()) {
    for (const p of parts) if (overlaps(lb, p)) out.push(`the arrow label "${lb.text}" overlaps ${label(p.id)}`);
    for (const b of bands) if (overlaps(lb, b)) out.push(`the arrow label "${lb.text}" overlaps the band of ${label(b.id)}`);
    for (const other of boxes.slice(i + 1)) if (overlaps(lb, other, 2)) out.push(`the arrow labels "${lb.text}" and "${other.text}" overlap`);
  }
  return [...new Set(out)];
}
