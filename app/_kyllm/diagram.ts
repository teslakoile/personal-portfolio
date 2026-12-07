import type Anthropic from "@anthropic-ai/sdk";
import type { Kb } from "./kb";
import { PART_KINDS, type Diagram, type PartKind } from "./protocol";
import { sourceLine, written } from "./chart";
import { G, textWidth } from "./diagramLayout";
import { chipGroup, place, type Plan } from "./diagramPlace";

/**
 * The show_diagram tool: the model sends the parts and links of a system, the
 * route checks them against a knowledge-base file read in the same answer,
 * and the chat draws them (app/samples/kyllm-ui/AnswerDiagram.tsx).
 *
 * The model names parts, groups, and links; the route places them on the
 * grid (app/_kyllm/diagramPlace.ts). Every part name, group label, and stack
 * item must appear in the source file; a part name may leave out a word or
 * two of the phrase it comes from. Every other word in a detail or link
 * label must appear in the file too, except a short list of plain words such
 * as "the" or "app" and, in a link label, a short list of generic
 * architecture verbs and nouns ("sends", "reads", "rows"); every number must
 * be written there. Every link needs a label, a verb phrase of 1 to 3 words
 * for what moves along the arrow. A detail or link label that breaks those
 * rules, or a detail too wide for its box, is left off and the diagram is
 * drawn without it, unless that would leave fewer than half the links
 * labelled. A part's count (a stacked box, "×4") must be a number the file
 * writes, in digits or words. A part name, group, or link that breaks a rule
 * sends the spec back to the model with every problem listed, and nothing is
 * drawn.
 */

export const SHOW_DIAGRAM: Anthropic.Beta.BetaTool = {
  name: "show_diagram",
  description: [
    "Draw one architecture diagram under your answer, from a knowledge-base file you have read in this answer (a role's file in experience/ counts once you have read his CV). Use it when the visitor asks how a project works or how it is built and the file names at least three parts: people, apps, services, models, data, or the tools in its stack line. Otherwise answer in text.",
    "Name 3 to 8 parts in all, counting each name in a list as a part, and the links between them; the chat places them on its grid. Every part name must be a phrase the file writes, in its order (name the people who use it as the file does, such as \"Friends\", or leave them out; never a generic \"People\" or \"Users\" the file doesn't write), e.g. \"Splink\" or \"Your rules\" from \"your own rules\"; you may leave out a word or two but never paraphrase. Every word of a detail must come from the file; a detail that doesn't is left off. Part names fit at most 13 characters (11 inside a group), so count before you call; when the file's name for a part is longer, drop words from it, such as \"Extension\" for \"Chrome extension\". Details fit about 16. Label every link with a short verb phrase of 1 to 3 words, at most 24 characters, for what moves or happens along the arrow (\"Sends bookings\", \"Reads rows\", \"Deploys\"); its words come from the file or are generic verbs and nouns such as sends, reads, writes, stores, returns, serves, rows, or data, and any name or number in it comes from the file. When the file says how many of a part there are (\"four enterprise systems\"), draw one part with count 4 and a plural name (\"Systems\") instead of putting the number in its detail. Link two parts in one direction only.",
    "Group parts that belong together, such as the parts that run inside one system. A list the file names, such as \"Claude, ChatGPT, or Codex\", is one part per name in a group (parts with no details in a group are drawn as small chips): give each of those parts group set to the group's id, and link from the group. Put the tools from the file's stack line in stack. A stack tool can also be a part when the file names no other part for that role, e.g. FastAPI as the API and PostgreSQL as its database; link those in the order a request reaches them, labelled with what the request does (\"Queries\", \"Stores rows\"). Build and deploy tools such as Terraform stay in stack only.",
  ].join(" "),
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "The finding, in sentence case, under 50 characters: \"Assistants write only after staff confirm\"" },
      source: { type: "string", description: "Path of the file the parts come from, e.g. \"projects/wishlist.md\"" },
      parts: {
        type: "array",
        description: "3 to 8 parts in all, counting each part inside a group",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "Short lowercase id, e.g. \"mcp\"" },
            label: { type: "string", description: "The part's name as the file writes it, at most 13 characters (11 inside a group), so \"Officers\" for \"Investment officers\"; in sentence case for a plain noun (\"People\", \"Coding agents\") and with its own casing for a product or code name (\"huly-cli\", \"pgvector\", \"GitHub\"). A product name such as \"GitHub\" or \"Cloud Run\" draws its official logo" },
            detail: { type: "string", description: "A few words from the file, about 16 characters, e.g. \"runs Gemma\"" },
            kind: { type: "string", enum: [...PART_KINDS], description: "person: someone who uses it; assistant: an outside AI that calls it (Claude, ChatGPT); model: a model or AI feature inside it; app, service, pipeline, database, storage, extension, browser, external (a third-party API), cloud, container, loadbalancer, dns, cache, registry, monitor" },
            group: { type: "string", description: "The id of the group the part sits in" },
            count: { type: "integer", minimum: 2, maximum: 99, description: "How many of this part the file says there are, e.g. 4 for \"four enterprise systems\"; the label then names one of them in the plural, \"Systems\". Leave it out for a single part. A part with a count needs a detail when it sits in a group" },
          },
          required: ["id", "label", "kind"],
        },
      },
      groups: {
        type: "array",
        description: "Boxes drawn around parts that belong together, e.g. the AI assistants, or the parts inside one system",
        items: { type: "object", properties: { id: { type: "string" }, label: { type: "string" } }, required: ["id", "label"] },
      },
      links: {
        type: "array",
        description: "Arrows between parts or groups, as the file describes them",
        items: {
          type: "object",
          properties: { from: { type: "string" }, to: { type: "string" }, label: { type: "string", description: "A short verb phrase of 1 to 3 words, at most 24 characters, for what moves or happens along the arrow, e.g. \"Sends bookings\", \"Reads rows\", \"Deploys\"" } },
          required: ["from", "to", "label"],
        },
      },
      subject: { type: "string", description: "The id of the part or group the answer is about, drawn in light orange" },
      stack: { type: "array", items: { type: "string" }, description: "Tools from the file's stack line, shown under the drawing" },
    },
    required: ["title", "source", "parts", "links"],
  },
};

// a word's stem, so "explain" matches "explaining" and "saves" matches "saved"
const stem = (w: string) => w.replace(/'s$/, "").replace(/(?<=\w{3})(ing|ed|es|e|s)$/, "");
// plain words a detail, group, or link label may use without the file writing them: function words and the part kinds' own nouns
const PLAIN = new Set(("a an the of in on at to for and or by with from into via its it his their each one all no not ai " +
  "app web api server service backend frontend database store storage file browser device user visitor person people " +
  "assistant agent client model pipeline job cloud extension container cache registry data").split(" ").map((w) => stem(w)));
// generic architecture verbs and nouns a link label may use without the file writing them; names, numbers, and product words still come from the file
const LINK_PLAIN = new Set(("send call read write query store save load return trigger deploy build serve stream sync match link file " +
  "score route request event row record job data result key fetch push pull post get put update create delete run use check " +
  "parse publish notify ask answer reply search index embed tag sort filter merge split extract transform clean upload download " +
  "import export install sign log alert schedule queue cache hand pass feed draw show render list view open approve review confirm " +
  "edit add remove manage chat message prompt response task item page token file text input output report update change " +
  "ingest consume produce emit collect receive process power provide map convert resolve dedupe join combine table metric tool command action question suggest draft propose fall miss if " +
  "queries replies built sent written made into to from for with as on back out up").split(" ").map((w) => stem(w)));
// how many: a count is grounded when the file writes it in digits or in words
const NUMBER_WORDS: Record<number, string[]> = { 2: ["two", "both", "pair"], 3: ["three"], 4: ["four"], 5: ["five"], 6: ["six"], 7: ["seven"], 8: ["eight"], 9: ["nine"], 10: ["ten"], 11: ["eleven"], 12: ["twelve", "dozen"] };
const ID = /^[a-z0-9][a-z0-9_-]{0,23}$/;
// the label of a group made from a list, by the parts' kind; every word is a plain word, so it passes the wording check
const KIND_PLURAL: Record<PartKind, string> = {
  person: "People", assistant: "AI assistants", model: "Models", app: "Apps", service: "Services", pipeline: "Pipelines",
  database: "Databases", storage: "Storage", extension: "Extensions", browser: "Browsers", external: "Services", cloud: "Cloud",
  container: "Containers", loadbalancer: "Services", dns: "Services", cache: "Caches", registry: "Registries", monitor: "Services",
};
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const low = (s: string) => s.toLowerCase();
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const words = (s: string) => low(s).split(/[^a-z0-9']+/).filter(Boolean);
// words a part name can't start or end on: "Your own" and "Rules of" name nothing
const EDGE = new Set("a an the your our my his her their its own of in on at to for and or by with from".split(" "));
const edgeWord = (s: string) => { const w = words(s); return w.length > 1 && (EDGE.has(w[0]) || EDGE.has(w[w.length - 1])) ? (EDGE.has(w[0]) ? w[0] : w[w.length - 1]) : null; };
/** Drops a leading article, so "A model" is drawn as "Model". */
const noArticle = (s: string) => s.replace(/^(a|an|the)\s+(?=\S)/i, "");
// tools whose own name is lowercase, which a part name keeps
const LOWERCASE_TOOLS = new Set("pgvector npm pnpm uv pip git curl jq dbt kubectl bash".split(" "));
/**
 * A part name in sentence case: a plain noun the file writes in lowercase ("people", "coding agents", "rules") gets a
 * capital first letter. Only letters and spaces qualify, so code names with hyphens, dots, or digits ("huly-cli",
 * "gpt-4o") keep their casing, as does a tool from the file's stack lines or the diagram's stack ("pgvector").
 */
const sentenceCase = (label: string, fileText: string, stack: string[]) => {
  if (!/^[a-z]+( [a-z]+)*$/.test(label)) return label;
  const first = label.split(" ")[0];
  const tools = [...stack, ...[...fileText.matchAll(/^\s*stack: (.*)$/gm)].flatMap((m) => m[1].split(","))].map((t) => low(t.trim()));
  if (LOWERCASE_TOOLS.has(first) || tools.includes(first) || tools.includes(label)) return label;
  return cap(label);
};
/** Shorter names for a name too wide for its box: runs of its own words that fit, longest first, the last word first on a tie, none with a number. */
const shorter = (label: string, room: number) => {
  const ws = label.split(/\s+/), out: string[] = [];
  for (let n = ws.length - 1; n > 0; n--) for (let i = ws.length - n; i >= 0; i--) out.push(ws.slice(i, i + n).join(" "));
  return out.filter((t) => !/\d/.test(t) && !edgeWord(t) && !EDGE.has(low(t)) && textWidth(t, "label") <= room).slice(0, 2);
};

export type DiagramResult = { diagram: Diagram; text: string } | { error: string };

/** Checks a show_diagram call. `read` holds the paths the model read in this answer. */
export function checkDiagram(kb: Kb, read: Set<string>, input: unknown): DiagramResult {
  const a = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const path = str(a.source).replace(/^\.?\/+/, "");
  const doc = kb.byPath.get(path);
  if (!doc) return { error: `No file "${path}". Use a path from the catalog.` };
  // a role's file repeats his CV, which read_cv returns, so the model has seen it either way; the checks below hold it to the file
  if (!read.has(path) && !path.startsWith("experience/")) return { error: `Read ${path} first: a diagram can only use a file you read in this answer.` };
  const text = low(doc.text);
  const vocab = new Set(words(doc.text).map(stem));
  const inFile = (s: string) => text.includes(low(s));
  // a part name: written in the file, or its words in the file's order within one clause, at most two words apart
  // ("Your rules" from "Your own rules run locally first"), so a name can drop a word but never combine distant ones
  const clauses = doc.text.split(/[\n;:!?]|\.(?:\s|$)/).map((c) => words(c).map(stem));
  const named = (s: string) => {
    if (inFile(s)) return true;
    const want = words(s).map(stem);
    return want.length > 1 && clauses.some((c) => c.some((_, start) => {
      let at = start - 1;
      for (const w of want) {
        const next = c.indexOf(w, at + 1);
        if (next < 0 || (at >= start && next - at > 3) || (at < start && next !== start)) return false;
        at = next;
      }
      return true;
    }));
  };
  // a detail or link label: each word from the file or the plain list, each number written in the file
  // (a link label may also use the generic verbs and nouns in LINK_PLAIN)
  const grounded = (s: string, link = false) => {
    for (const w of words(s)) {
      if (/^\d/.test(w)) { if (!written(doc.text, Number(w))) return w; }
      else if (!PLAIN.has(stem(w)) && !vocab.has(stem(w)) && !(link && LINK_PLAIN.has(stem(w)))) return w;
    }
    return null;
  };
  const writesCount = (n: number) => written(doc.text, n) || (NUMBER_WORDS[n] ?? []).some((w) => new RegExp(`\\b${w}\\b`).test(text));

  // every problem is reported at once, so one retry can fix them all
  const errs: string[] = [];
  // optional text that breaks a rule is left off rather than sent back; the model is told what went
  const dropped: string[] = [];
  const fail = (): DiagramResult => ({ error: `Nothing is drawn yet. Fix all of these, then call show_diagram again:\n${[...new Set(errs)].map((e) => `- ${e}`).join("\n")}` });

  const title = str(a.title);
  if (!title || title.length > 60) errs.push("Give a title under 50 characters that states the finding.");
  const all: string[] = [title];

  // a part named as a list the file writes ("Claude, ChatGPT, or Codex") becomes a group of chips, one per name, under the part's id
  const listGroups: { id: string; label: string }[] = [];
  const rawParts = (Array.isArray(a.parts) ? a.parts : []).flatMap((p) => {
    const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const names = str(o.label).split(/\s*,\s*(?:or\s+|and\s+)?|\s+(?:or|and)\s+/).map((x) => x.trim()).filter(Boolean);
    if (names.length < 2 || names.length > 4 || str(o.group) || !names.every(inFile) || !PART_KINDS.includes(o.kind as PartKind)) return [p];
    listGroups.push({ id: str(o.id), label: KIND_PLURAL[o.kind as PartKind] });
    return names.map((n, i) => ({ id: `${str(o.id)}-${i + 1}`, label: n, kind: o.kind, group: str(o.id) }));
  });
  if (rawParts.length < 3) errs.push(`A diagram takes 3 to 8 parts, and this one has ${rawParts.length}. With fewer than three, answer in text.`);
  if (rawParts.length > 8) errs.push(`A diagram takes 3 to 8 parts, and this one has ${rawParts.length}, counting each part in a group. Leave out the least important parts, or keep a list such as "Claude, ChatGPT, or Codex" to its first two names.`);
  const rawGroups = [...(Array.isArray(a.groups) ? a.groups : []), ...listGroups];
  if (rawGroups.length > 3) errs.push("Use at most 3 groups.");
  const ids = new Set<string>();
  const groups: NonNullable<Diagram["groups"]> = [];
  for (const g of rawGroups) {
    const o = (g && typeof g === "object" ? g : {}) as Record<string, unknown>;
    const id = str(o.id), label = cap(str(o.label));
    if (!ID.test(id) || ids.has(id)) { errs.push(`Group id "${id}" must be short, lowercase, and unique.`); continue; }
    if (!label || (!inFile(label) && grounded(label))) errs.push(`The group label "${label}" must use words from ${path}.`);
    ids.add(id); groups.push({ id, label }); all.push(label);
  }

  const stack = (Array.isArray(a.stack) ? a.stack : []).map(str).filter(Boolean);
  const parts: Plan["parts"] = [];
  for (const p of rawParts) {
    const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const id = str(o.id), label = sentenceCase(noArticle(str(o.label)), doc.text, stack), group = str(o.group);
    let detail = cap(str(o.detail));
    const kind = o.kind as PartKind;
    const count = o.count === undefined || o.count === null ? undefined : Number(o.count);
    if (!ID.test(id) || ids.has(id)) { errs.push(`Part id "${id}" must be short, lowercase, and unique across parts and groups.`); continue; }
    if (!PART_KINDS.includes(kind)) { errs.push(`"${label}" needs a kind from the list.`); continue; }
    if (!label || label.length > 24) { errs.push(`Part names need 1 to 24 characters; "${label}" does not fit.`); continue; }
    if (!named(label)) errs.push(`"${label}" does not appear in ${path}. Name each part with a phrase the file writes, in its order; you may leave out a word or two.`);
    else { const e = edgeWord(label); if (e) errs.push(`"${label}" ends or starts on "${e}", so it names nothing. Keep the noun: name the thing itself, e.g. "Rules" rather than "Your own".`); }
    if (detail) { const w = grounded(detail); if (w) { dropped.push(`the detail "${detail}" (${path} does not use "${w}")`); detail = ""; } }
    if (group && !groups.some((g) => g.id === group)) { errs.push(`"${label}" names group "${group}", which is not in groups.`); continue; }
    if (count !== undefined) {
      if (!Number.isInteger(count) || count < 2 || count > 99) errs.push(`The count on "${label}" must be a whole number from 2 to 99, or left out for a single part.`);
      else if (!writesCount(count)) errs.push(`The count ${count} on "${label}" is not written in ${path}. Use a count only when the file says how many there are, in digits or words.`);
    }
    ids.add(id);
    parts.push({ id, label, ...(detail ? { detail } : {}), kind, ...(group ? { group } : {}), ...(count !== undefined && Number.isInteger(count) && count >= 2 && count <= 99 ? { count } : {}) });
    all.push(label, detail);
  }
  for (const g of groups) {
    const n = parts.filter((p) => p.group === g.id).length;
    if (!n) errs.push(`Group "${g.label}" has no parts.`);
    if (n > 4) errs.push(`Group "${g.label}" has ${n} parts; a group holds at most 4.`);
  }
  // a name or detail has 90px beside a box's icon and 104px beside a chip's, 16px less inside a group.
  // A detail too wide is left off; a name too wide comes back, since a part needs its name
  // (a part with a detail is always a box, never a chip, so details are settled first)
  for (const p of parts) if (p.detail && textWidth(p.detail, "detail") > 90 - (p.group ? 2 * G.inset : 0)) { dropped.push(`the detail "${p.detail}" (too wide for its box)`); delete p.detail; }
  const plan0 = { parts } as Plan;
  for (const p of parts) if (p.count && p.group && chipGroup(plan0, p.group))
    errs.push(`"${p.label}" has a count but is drawn as a small chip in its group, which has no room for it. Give the part a detail from ${path} (about 16 characters), or take it out of the group.`);
  for (const p of parts) {
    const room = (p.group && chipGroup(plan0, p.group) ? 104 : 90) - (p.group ? 2 * G.inset : 0);
    if (textWidth(p.label, "label") > room) {
      const alt = shorter(p.label, room);
      errs.push(`The name "${p.label}" is ${p.label.length} characters; ${Math.floor(room / textWidth("x", "label"))} fit here. ${alt.length ? `Use ${alt.map((t) => `"${cap(t)}"`).join(" or ")}, and move the rest into the detail if it matters.` : "Use a shorter name the file writes."}`);
    }
  }

  const rawLinks = Array.isArray(a.links) ? a.links : [];
  if (rawLinks.length < 1 || rawLinks.length > 10) errs.push("A diagram takes 1 to 10 links.");
  const links: Diagram["links"] = [];
  let unlabelled = 0;
  const groupOf = (id: string) => parts.find((p) => p.id === id)?.group;
  for (const l of rawLinks) {
    const o = (l && typeof l === "object" ? l : {}) as Record<string, unknown>;
    const from = str(o.from), to = str(o.to), label = cap(str(o.label));
    if (!ids.has(from) || !ids.has(to)) { errs.push(`A link from "${from}" to "${to}" names an id that is not a part or group.`); continue; }
    if (from === to) { errs.push(`A link from "${from}" goes to itself.`); continue; }
    if (links.some((x) => x.from === from && x.to === to)) { errs.push(`The link from "${from}" to "${to}" appears twice.`); continue; }
    if (groupOf(to) === from || groupOf(from) === to) { errs.push(`A group cannot link to its own part ("${from}" to "${to}").`); continue; }
    const g = groupOf(from);
    if (g && g === groupOf(to) && chipGroup(plan0, g)) { errs.push(`"${from}" and "${to}" are chips in one group, so no arrow fits between them. Give one a detail or link the group instead.`); continue; }
    if (links.some((x) => x.from === to && x.to === from)) { errs.push(`"${from}" and "${to}" link both ways, which draws two arrows on one line. Keep the one direction the file describes.`); continue; }
    if (!label) { errs.push(`Give every link a label: a short verb phrase of 1 to 3 words for what moves or happens along the arrow from "${from}" to "${to}", e.g. "Sends bookings" or "Reads rows".`); links.push({ from, to }); continue; }
    let kept = label;
    const w = grounded(label, true);
    if (label.length > 24 || words(label).length > 3) { dropped.push(`the link label "${label}" (longer than three words or 24 characters)`); kept = ""; }
    else if (w) { dropped.push(`the link label "${label}" (${path} does not use "${w}")`); kept = ""; }
    if (!kept) unlabelled++;
    links.push({ from, to, ...(kept ? { label: kept } : {}) });
    all.push(kept);
  }
  // several ungrouped parts of one kind that all point at the same part read as a list: ask for a group
  const fans = new Map<string, string[]>(); // "kind>target" -> labels of ungrouped parts of that kind linking to that target
  for (const l of links) {
    const p = parts.find((x) => x.id === l.from);
    if (p && !p.group) fans.set(`${p.kind}>${l.to}`, [...(fans.get(`${p.kind}>${l.to}`) ?? []), p.label]);
  }
  for (const [k, labels] of fans) if (labels.length >= 3)
    errs.push(`${labels.map((t) => `"${t}"`).join(", ")} all link to "${k.split(">")[1]}". Put them in one group and link the group instead.`);
  if (links.length && unlabelled * 2 > links.length)
    errs.push(`Only ${links.length - unlabelled} of ${links.length} link labels pass. Give every link a label of 1 to 3 words, at most 24 characters, using words from ${path} or generic verbs and nouns such as sends, reads, writes, stores, returns, rows, or data, e.g. "Sends bookings". These failed: ${dropped.filter((d) => d.startsWith("the link label")).map((d) => d.slice(15)).join("; ")}.`);
  for (const p of parts) if (!links.some((l) => [l.from, l.to].includes(p.id) || (p.group && [l.from, l.to].includes(p.group))))
    errs.push(`"${p.label}" has no link. Link it, put it in a group that has one, or leave it out.`);

  const subject = str(a.subject);
  if (subject && !ids.has(subject)) errs.push(`subject "${subject}" is not a part or group id.`);
  if (stack.length > 8) errs.push("List at most 8 tools in stack.");
  for (const t of stack) if (!inFile(t)) errs.push(`"${t}" in stack does not appear in ${path}.`);
  if (/[—<>]/.test(all.join(" ") + stack.join(" "))) errs.push("No em dashes or angle brackets in any text.");
  if (errs.length) return fail();

  const placed = place({ title, parts, ...(groups.length ? { groups } : {}), links, ...(subject ? { subject } : {}), ...(stack.length ? { stack } : {}), source: sourceLine(doc) });
  if ("problems" in placed) {
    errs.push(`No arrangement on the grid keeps every arrow clear. The closest one: ${placed.problems.join("; ")}. Drop a link or a part, or group parts that act together.`);
    return fail();
  }
  const left = [...dropped, ...placed.dropped.map((t) => `the link label "${t}" (no room on the grid)`)];
  const note = left.length ? ` Left off: ${left.join("; ")}. Don't describe them as drawn.` : "";
  return { diagram: placed.diagram, text: `The diagram is shown under your answer.${note} Now write the answer text; it should still explain how the parts connect.` };
}
