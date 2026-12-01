/**
 * Interactive embeds a post can drop between paragraphs. The editor's "/"
 * menu lists every entry here, the editor renders it live inside the draft,
 * and the post page renders the same component. A post stores only
 * `{ kind, props }`, so an embed's code can change without touching posts.
 *
 * This file holds settings only, no components, so the server can read it.
 * Each component loads in its own chunk from `Embed.tsx`, and a post page
 * downloads only the embeds it uses.
 *
 * To add one: write a client component taking `{ props }` in this folder,
 * add its kind to EMBED_KINDS, register it below with its defaults and any
 * settings fields, then add its import to COMPONENTS in `Embed.tsx`.
 */

export const EMBED_KINDS = ["determinant", "grader-playground", "gradient-descent", "threshold-explorer", "context-packer", "entity-matcher", "sampling-temperature", "chart", "diagram"] as const;
export type EmbedKind = (typeof EMBED_KINDS)[number];

export type EmbedProps = { props: Record<string, string> };

/** A setting in the embed's bar: a preset menu, or a JSON spec edited in a text box under the bar. */
export type EmbedField =
  | { key: string; label: string; type?: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; type: "json" };

export type EmbedDef = {
  kind: EmbedKind;
  label: string;
  /** Two or three characters for the "/" menu tile. */
  icon: string;
  description: string;
  defaults: Record<string, string>;
  fields: EmbedField[];
  /** "Interactive" embeds take a full-width row; "Figures" sit in the reading column like an image. */
  group: "Interactive" | "Figures";
};

export const EMBEDS: EmbedDef[] = [
  {
    kind: "determinant",
    label: "Determinant Explorer",
    icon: "det",
    description: "A 2×2 matrix acting on the plane, with draggable basis vectors",
    group: "Interactive",
    defaults: { preset: "shear" },
    fields: [
      {
        key: "preset",
        label: "Starts On",
        options: [
          { value: "shear", label: "Shear" },
          { value: "stretch", label: "Stretch" },
          { value: "flip", label: "Flip" },
          { value: "collapse", label: "Collapse" },
        ],
      },
    ],
  },
  {
    kind: "grader-playground",
    label: "Grader Playground",
    icon: "evl",
    description: "Eight test cases graded live four ways, with reviewer agreement and the Promptfoo assertion",
    group: "Interactive",
    defaults: { grader: "equals" },
    fields: [
      {
        key: "grader",
        label: "Starts On",
        options: [
          { value: "equals", label: "Exact Match" },
          { value: "icontains", label: "Contains" },
          { value: "levenshtein", label: "Edit Distance" },
          { value: "python", label: "Python Check" },
        ],
      },
    ],
  },
  {
    kind: "gradient-descent",
    label: "Gradient Descent",
    icon: "gd",
    description: "Gradient descent on a 1D loss curve, with a learning rate slider and step or play controls",
    group: "Interactive",
    defaults: { preset: "smooth" },
    fields: [
      {
        key: "preset",
        label: "Starts On",
        options: [
          { value: "smooth", label: "Converges" },
          { value: "oscillate", label: "Oscillates" },
          { value: "diverge", label: "Diverges" },
          { value: "small", label: "Too Small" },
        ],
      },
    ],
  },
  {
    kind: "threshold-explorer",
    label: "Threshold Explorer",
    icon: "thr",
    description: "Drag an LLM judge's pass threshold and watch precision, recall, and the confusion counts trade off",
    group: "Interactive",
    defaults: { preset: "strict" },
    fields: [
      {
        key: "preset",
        label: "Starts On",
        options: [
          { value: "strict", label: "Strict" },
          { value: "lenient", label: "Lenient" },
          { value: "best-f1", label: "Best F1" },
        ],
      },
    ],
  },
  {
    kind: "context-packer",
    label: "Context Window Packer",
    icon: "ctx",
    description: "Fixed prompt pieces and an output reserve take their share of the window, and retrieved chunks get what is left",
    group: "Interactive",
    defaults: { preset: "32k" },
    fields: [
      {
        key: "preset",
        label: "Starts On",
        options: [
          { value: "8k", label: "8K" },
          { value: "32k", label: "32K" },
          { value: "128k", label: "128K" },
        ],
      },
    ],
  },
  {
    kind: "entity-matcher",
    label: "Entity Matcher",
    icon: "er",
    description: "Ten name pairs merged by a similarity measure and threshold, with false merges and missed matches counted",
    group: "Interactive",
    defaults: { measure: "jaro-winkler", threshold: "0.90" },
    fields: [
      {
        key: "measure",
        label: "Starts On",
        options: [
          { value: "exact", label: "Exact Match" },
          { value: "jaro-winkler", label: "Jaro-Winkler" },
          { value: "token-set", label: "Token Set Ratio" },
        ],
      },
      {
        key: "threshold",
        label: "Threshold",
        options: [
          { value: "0.80", label: "0.80" },
          { value: "0.85", label: "0.85" },
          { value: "0.90", label: "0.90" },
          { value: "0.95", label: "0.95" },
        ],
      },
    ],
  },
  {
    kind: "sampling-temperature",
    label: "Sampling Temperature",
    icon: "tmp",
    description: "Eight next-token candidates whose probabilities a temperature slider sharpens or flattens and a top-p cutoff trims, with a sampler that tallies draws",
    group: "Interactive",
    defaults: { preset: "default" },
    fields: [
      {
        key: "preset",
        label: "Starts On",
        options: [
          { value: "greedy", label: "Greedy" },
          { value: "default", label: "Default" },
          { value: "creative", label: "Creative" },
          { value: "top-p", label: "Top-p 0.9" },
        ],
      },
    ],
  },
  {
    kind: "chart",
    label: "Chart",
    icon: "bar",
    description: "Bars or columns from a JSON spec, in the KYLLM chart style",
    group: "Figures",
    defaults: { spec: JSON.stringify({"kind": "bars", "title": "Exact match passes the fewest answers", "unit": "test cases", "rows": [{"label": "Contains", "value": 7}, {"label": "Python check", "value": 6}, {"label": "Edit distance", "value": 5}, {"label": "Exact match", "value": 3, "detail": "Fails \"hardware\" and \"Software.\" though the reviewer marks them correct"}], "highlight": "Exact match", "source": "From the Grader Playground in this post, default settings"}, null, 2) },
    fields: [{ key: "spec", label: "Data", type: "json" }],
  },
  {
    kind: "diagram",
    label: "Diagram",
    icon: "dgm",
    description: "An architecture diagram from a JSON spec, in the KYLLM diagram style",
    group: "Figures",
    defaults: { spec: JSON.stringify({"title": "A post goes live through a merged PR", "parts": [{"id": "editor", "label": "Editor", "detail": "Runs in next dev", "kind": "app"}, {"id": "post", "label": "Post JSON", "detail": "content/blog", "kind": "storage"}, {"id": "github", "label": "GitHub", "detail": "Pull request", "kind": "external"}, {"id": "vercel", "label": "Vercel", "detail": "Builds the site", "kind": "cloud"}], "links": [{"from": "editor", "to": "post", "label": "Saves"}, {"from": "post", "to": "github", "label": "Commit"}, {"from": "github", "to": "vercel", "label": "Deploys"}], "subject": "post", "source": "From this post"}, null, 2) },
    fields: [{ key: "spec", label: "Data", type: "json" }],
  },
];

export function getEmbed(kind: string): EmbedDef | undefined {
  return EMBEDS.find((e) => e.kind === kind);
}
