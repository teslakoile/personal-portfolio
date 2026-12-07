import { PART_KINDS, type Chart, type Diagram, type PartKind } from "../../_kyllm/protocol";
import { G, textWidth } from "../../_kyllm/diagramLayout";
import { chipGroup, place, type Plan } from "../../_kyllm/diagramPlace";

/**
 * Checks the chart and diagram specs a post stores in its "chart" and
 * "diagram" embeds. The rules are KYLLM's block standards
 * (app/_kyllm/chart.ts and diagram.ts) without the knowledge-base check: a
 * post names its own source on the source line instead. The editor shows
 * these errors under the block, and `npm run figures` checks every post.
 *
 * A check returns every problem at once, so one edit can fix them all.
 */

export type Checked<T> = { ok: T } | { errors: string[] };

const CHART_LIMITS = { columns: { rows: 6, label: 9 }, bars: { rows: 8, label: 22 } } as const;
const ID = /^[a-z0-9][a-z0-9_-]{0,23}$/;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const BANNED = /[—<>]/;

/** Parses the JSON a spec prop holds. */
export function parseSpec(raw: string | undefined): Checked<unknown> {
  if (!raw?.trim()) return { errors: ["The block has no data yet. Edit Data and paste a spec."] };
  try {
    return { ok: JSON.parse(raw) };
  } catch (e) {
    return { errors: [`The data is not valid JSON: ${(e as Error).message}`] };
  }
}

export function checkChartSpec(input: unknown): Checked<Chart> {
  const a = obj(input);
  const errs: string[] = [];
  const kind = a.kind === "bars" || a.kind === "columns" ? a.kind : null;
  if (!kind) return { errors: ['kind must be "columns" (an ordered scale such as years) or "bars" (categories).'] };
  const lim = CHART_LIMITS[kind];

  const title = str(a.title), unit = str(a.unit).toLowerCase(), source = str(a.source);
  if (!title || title.length > 60) errs.push("Give a title under 50 characters that states the finding, such as \"Half came in 2025\".");
  if (!unit || unit.length > 24) errs.push('Give a short plural unit in lowercase, such as "certifications".');
  if (!/^From \S/.test(source) || source.length > 80) errs.push('Give a source line that names where the numbers come from: "From the Promptfoo docs".');
  if (BANNED.test(title + unit + source)) errs.push("No em dashes or angle brackets in the title, unit, or source.");

  const raw = Array.isArray(a.rows) ? a.rows : [];
  if (raw.length < 2 || raw.length > lim.rows) errs.push(`A ${kind} chart takes 2 to ${lim.rows} rows.`);
  const rows: Chart["rows"] = [];
  for (const r of raw) {
    const o = obj(r);
    const label = str(o.label), value = o.value, detail = str(o.detail);
    if (!label || label.length > lim.label) { errs.push(`Each ${kind} label needs 1 to ${lim.label} characters; "${label}" has ${label.length}.`); continue; }
    if (rows.some((x) => x.label.toLowerCase() === label.toLowerCase())) { errs.push(`"${label}" appears twice.`); continue; }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) { errs.push(`"${label}" needs a number of 0 or more.`); continue; }
    if (detail.length > 100) errs.push(`The hover note for "${label}" runs ${detail.length} characters; keep it under 100.`);
    if (BANNED.test(label + detail)) errs.push(`No em dashes or angle brackets in "${label}".`);
    rows.push(detail ? { label, value, detail } : { label, value });
  }
  if (kind === "bars" && rows.some((r, i) => i && r.value > rows[i - 1].value))
    errs.push("Order bars from largest to smallest.");

  const hl = str(a.highlight);
  const highlight = rows.find((x) => x.label.toLowerCase() === hl.toLowerCase())?.label;
  if (hl && !highlight) errs.push(`highlight "${hl}" is not one of the row labels.`);

  if (errs.length) return { errors: errs };
  return { ok: { kind, title, unit, rows, ...(highlight ? { highlight } : {}), source } };
}

export function checkDiagramSpec(input: unknown): Checked<Diagram> {
  const a = obj(input);
  const errs: string[] = [];

  const title = str(a.title), source = str(a.source);
  if (!title || title.length > 60) errs.push("Give a title under 50 characters that states the finding.");
  if (!/^From \S/.test(source) || source.length > 80) errs.push('Give a source line: "From the KYLLM route" or "From this post".');

  const ids = new Set<string>();
  const groups: NonNullable<Diagram["groups"]> = [];
  const rawGroups = Array.isArray(a.groups) ? a.groups : [];
  if (rawGroups.length > 3) errs.push("Use at most 3 groups.");
  for (const g of rawGroups) {
    const o = obj(g), id = str(o.id), label = str(o.label);
    if (!ID.test(id) || ids.has(id)) { errs.push(`Group id "${id}" must be short, lowercase, and unique.`); continue; }
    if (!label || textWidth(label, "group") > G.colW) errs.push(`Group label "${label}" must be 1 to about 20 characters.`);
    ids.add(id);
    groups.push({ id, label });
  }

  const rawParts = Array.isArray(a.parts) ? a.parts : [];
  if (rawParts.length < 3 || rawParts.length > 8) errs.push("A diagram takes 3 to 8 parts. With fewer, write a sentence; with more, split it into two diagrams.");
  const parts: Plan["parts"] = [];
  for (const p of rawParts) {
    const o = obj(p);
    const id = str(o.id), label = str(o.label), detail = str(o.detail), group = str(o.group);
    const kind = o.kind as PartKind;
    if (!ID.test(id) || ids.has(id)) { errs.push(`Part id "${id}" must be short, lowercase, and unique across parts and groups.`); continue; }
    if (!PART_KINDS.includes(kind)) { errs.push(`"${label || id}" needs a kind from: ${PART_KINDS.join(", ")}.`); continue; }
    if (!label) { errs.push(`Part "${id}" needs a label.`); continue; }
    if (group && !groups.some((g) => g.id === group)) { errs.push(`"${label}" names group "${group}", which is not in groups.`); continue; }
    ids.add(id);
    const count = o.count === undefined ? undefined : Number(o.count);
    if (count !== undefined && (!Number.isInteger(count) || count < 2 || count > 99)) errs.push(`"${label}" has count ${String(o.count)}; a count is a whole number from 2 to 99.`);
    parts.push({ id, label, ...(detail ? { detail } : {}), kind, ...(count && count >= 2 && count <= 99 ? { count } : {}), ...(group ? { group } : {}) });
  }
  for (const g of groups) {
    const n = parts.filter((p) => p.group === g.id).length;
    if (!n) errs.push(`Group "${g.label}" has no parts.`);
    if (n > 4) errs.push(`Group "${g.label}" has ${n} parts; a group holds at most 4.`);
  }
  // a name or detail has 90px beside a box's icon and 104px beside a chip's, 16px less inside a group
  const plan0 = { parts } as Plan;
  for (const p of parts) if (p.count && p.group && chipGroup(plan0, p.group)) errs.push(`"${p.label}" is a chip, which can't show a count. Give it a detail so it draws as a box.`);
  for (const p of parts) {
    const room = (p.group && chipGroup(plan0, p.group) ? 104 : 90) - (p.group ? 2 * G.inset : 0);
    for (const [t, font, what] of [[p.label, "label", "name"], [p.detail ?? "", "detail", "detail"]] as const)
      if (t && textWidth(t, font) > room) errs.push(`The ${what} "${t}" needs ${Math.ceil(textWidth(t, font))}px but has ${room}px. Shorten it${what === "name" ? " (about 13 characters fit, 11 inside a group)" : ""}.`);
  }

  const rawLinks = Array.isArray(a.links) ? a.links : [];
  if (rawLinks.length < 1 || rawLinks.length > 10) errs.push("A diagram takes 1 to 10 links.");
  const links: Diagram["links"] = [];
  const groupOf = (id: string) => parts.find((p) => p.id === id)?.group;
  for (const l of rawLinks) {
    const o = obj(l), from = str(o.from), to = str(o.to), label = str(o.label);
    if (!ids.has(from) || !ids.has(to)) { errs.push(`A link from "${from}" to "${to}" names an id that is not a part or group.`); continue; }
    if (from === to) { errs.push(`A link from "${from}" goes to itself.`); continue; }
    if (links.some((x) => x.from === from && x.to === to)) { errs.push(`The link from "${from}" to "${to}" appears twice.`); continue; }
    if (groupOf(to) === from || groupOf(from) === to) { errs.push(`A group cannot link to its own part ("${from}" to "${to}").`); continue; }
    const g = groupOf(from);
    if (g && g === groupOf(to) && chipGroup(plan0, g)) { errs.push(`"${from}" and "${to}" are chips in one group, so no arrow fits between them. Give one a detail or link the group instead.`); continue; }
    // the renderer draws a chip's arrow from its group's edge, which reads as every chip making the link
    const chip = [from, to].find((id) => { const cg = groupOf(id); return cg && chipGroup(plan0, cg); });
    if (chip) { errs.push(`"${chip}" is a chip, and an arrow to or from a chip is drawn from its whole group. Link the group "${groupOf(chip)}", or give "${chip}" a detail so its group draws full boxes.`); continue; }
    if (!label) errs.push(`The link from "${from}" to "${to}" has no label. Say what moves along it in 1 to 3 words: "Sends bookings", "Reads rows".`);
    else if (label.length > 24 || label.split(/\s+/).length > 3) errs.push(`Link labels take 1 to 3 words and 24 characters; "${label}" is too long.`);
    links.push({ from, to, ...(label ? { label } : {}) });
  }
  for (const p of parts) if (!links.some((l) => [l.from, l.to].includes(p.id) || (p.group && [l.from, l.to].includes(p.group))))
    errs.push(`"${p.label}" has no link. Link it, put it in a group that has one, or leave it out.`);

  const subject = str(a.subject);
  if (subject && !ids.has(subject)) errs.push(`subject "${subject}" is not a part or group id.`);
  const stack = (Array.isArray(a.stack) ? a.stack : []).map(str).filter(Boolean);
  if (stack.length > 8) errs.push("List at most 8 tools in stack.");
  const text = [title, source, ...groups.map((g) => g.label), ...parts.flatMap((p) => [p.label, p.detail ?? ""]), ...links.map((l) => l.label ?? ""), ...stack].join(" ");
  if (BANNED.test(text)) errs.push("No em dashes or angle brackets in any text.");
  if (errs.length) return { errors: errs };

  const placed = place({ title, parts, ...(groups.length ? { groups } : {}), links, ...(subject ? { subject } : {}), ...(stack.length ? { stack } : {}), source });
  if ("problems" in placed)
    return { errors: [`No arrangement on the grid keeps every arrow clear. The closest one: ${placed.problems.join("; ")}. Drop a link or a part, or group parts that act together.`] };
  if (placed.dropped.length)
    return { errors: [`The link labels ${placed.dropped.map((t) => `"${t}"`).join(", ")} do not fit on their arrows. A label across the two columns gets two lines of about 10 characters; shorten it.`] };
  return { ok: placed.diagram };
}
