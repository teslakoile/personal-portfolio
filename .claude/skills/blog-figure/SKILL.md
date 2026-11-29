---
name: blog-figure
description: Add a chart or an architecture diagram to a blog post on kylenaranjo.cv in the site's KYLLM block style, by writing a JSON spec into the post's chart or diagram embed. Use when drafting a post that compares numbers across 2 to 8 items, shows a trend over a short ordered scale, or explains how 3 to 8 parts of a system connect. For something the reader drags or plays with, use the blog-embed skill instead.
---

# Blog figures

A figure is a `chart` or `diagram` embed whose only prop is `spec`, a JSON string. KYLLM's renderers draw it (`app/samples/kyllm-ui/AnswerChart.tsx` and `AnswerDiagram.tsx`), so a figure in a post looks the same as one in a KYLLM answer. `app/blog/lib/figures.ts` checks every spec. The editor shows the check's errors in place of the figure, and `npm run figures` checks every post.

You write the spec. You never write SVG, CSS, or a new component for a figure.

## Pick the figure

- Chart: 2 to 8 numbers from a source you can name, that compare items or follow an ordered scale. With 1 number, write it in a sentence. With more than 8, keep the top 7 and say what you left out in the caption. With no source for the numbers, draw no chart and say so to whoever asked.
- Diagram: 3 to 8 parts of a system and how one acts on another. Parts inside groups count toward the 8. With fewer parts, write a sentence. With more, draw two diagrams, such as one for the request path and one for the data path.
- Neither: a table of values to look up, a process in time order (use a numbered list), or anything the reader should play with (blog-embed skill).

## Where the spec goes

Add an embed node to the post's `doc.content` in `content/blog/<slug>.json`, or insert Chart or Diagram from the editor's `/` menu and paste the spec through Edit Data:

```json
{ "type": "embed", "attrs": { "kind": "chart", "props": { "spec": "<the spec as a JSON string>" }, "caption": "" } }
```

The `spec` value is a string: serialize the spec object with `JSON.stringify(spec, null, 2)`, for example from a short Node or Python script that rewrites the post file. The caption is optional and renders under the figure in sentence case. Use it to qualify the data, such as what a count leaves out. Leave it empty when the title and source already say everything.

Charts render at the full width of the reading column. A diagram renders at up to 1.4 times KYLLM's chat scale and centred, cropped to the grid columns it uses.

## Chart spec

```json
{
  "kind": "bars",
  "title": "Exact match passes the fewest answers",
  "unit": "test cases",
  "rows": [
    { "label": "Contains", "value": 7 },
    { "label": "Python check", "value": 6 },
    { "label": "Edit distance", "value": 5 },
    { "label": "Exact match", "value": 3, "detail": "Fails \"hardware\" and \"Software.\"" }
  ],
  "highlight": "Exact match",
  "source": "From the Grader Playground in this post, default settings"
}
```

- `kind`: `"columns"` for an ordered scale such as years or versions (2 to 6 rows, labels up to 9 characters). `"bars"` for categories (2 to 8 rows, labels up to 22 characters, ordered largest first).
- `title`: the finding, in sentence case, under 50 characters (the check stops at 60). Write what the reader should see ("Most runs finish in under a second"), never what the chart is ("Run times by model").
- `unit`: what one unit is, plural and lowercase ("test cases", "ms", "tokens"). The tooltip turns it singular for a value of 1. If the unit doesn't say what was counted, the source line must: "From the tools lists in this site's skills groups".
- `rows[].label`: sentence case, unless it names a product, a UI control, or a code identifier (`checkDiagramSpec`), which keep their own casing.
- `rows[].detail`: an optional hover note under 100 characters, such as the items a count covers. Mark a partial period here and in the prose ("January to August only"), because a column can't show it.
- `highlight`: the one row the finding is about, drawn in orange. Every other row is grey. Highlight one row or none. The orange is `#F26A4B`, KYLLM's data highlight, which is a little lighter than the site's coral `#F5482D` on purpose: coral marks what the reader can press, and orange marks data. Don't change it to coral.
- `source`: starts with "From" and names where the numbers come from ("From the Promptfoo docs, v0.120", "From this post's eval run"). Every number must come from that source. Compute counts with a script over the source when you can. Never estimate, round up, or invent a value to fill a chart.
- The axis runs from 0 to a round number at or above the largest value, so the longest bar may stop short of the last gridline.

Bars get a logo beside the label when the label matches one of three lookups exactly: `toolLogo` or `orgLogo` in `app/_brand/logos.ts` ("PostgreSQL", "Google Cloud"), or a certification issuer as `app/samples/sampleContent.ts` writes it ("Microsoft Azure", "Amazon Web Services"). Columns never show logos.

## Diagram spec

```json
{
  "title": "A post goes live through a merged PR",
  "parts": [
    { "id": "editor", "label": "Editor", "detail": "Runs in next dev", "kind": "app" },
    { "id": "post", "label": "Post JSON", "detail": "content/blog", "kind": "storage" },
    { "id": "github", "label": "GitHub", "detail": "Pull request", "kind": "external" },
    { "id": "vercel", "label": "Vercel", "detail": "Builds the site", "kind": "cloud" }
  ],
  "links": [
    { "from": "editor", "to": "post", "label": "Saves" },
    { "from": "post", "to": "github", "label": "Commit" },
    { "from": "github", "to": "vercel", "label": "Deploys" }
  ],
  "subject": "post",
  "source": "From this post"
}
```

- You name parts and links. The renderer places them on a two-column grid, so never give positions.
- `parts[].kind` sets the icon and tint: `person`, `assistant` (an outside AI such as Claude), `model`, `app`, `service`, `pipeline`, `database`, `storage`, `extension`, `browser`, `external` (a third-party API), `cloud`, `container`, `loadbalancer`, `dns`, `cache`, `registry`, `monitor`. A label that names a cloud service ("Amazon S3", "Cloud Run") gets the vendor's official icon from `public/icons/services/`.
- The placer prefers `person`, `assistant`, `extension`, and `browser` parts in the left column and everything else in the right, but it moves parts to keep arrows clear, so it is a preference, not a rule. Start a flow with one of those kinds when the system has a user or a caller. A flow that stacks in one column is cropped to that column.
- `label`: the part's name, up to about 13 characters (11 inside a group). Names render in Geist Mono, so use the real name ("FastAPI", "pgvector"). When the real name is too long ("promptfooconfig.yaml"), use the shortest form a reader would recognise and give the full name in the prose or the detail.
- `detail`: optional, a few words, up to about 15 characters (about 12 inside a group). The check measures pixels, so wide letters fail sooner. The renderer prints the detail as written: start it with a capital unless it is a code identifier or a path.
- `groups`: up to 3 boxes, each holding 1 to 4 parts that belong together, such as the services inside one VPC. Parts with no detail in a group draw as small chips in one cell. A link can't touch a chip: link the group, or give the parts details so they draw as full boxes.
- `links`: 1 to 10 arrows, each with a one-word verb label ("Reads") or none. A straight arrow between rows has the most room. An arrow across the gutter has less, and an elbow arrow (between parts in different columns and rows) has about 28px, which fits almost no word: leave it unlabelled. A link can start or end at a group.
- A return arrow, such as a response or "sends errors back", lies on the same line as the forward arrow and fails layout. Draw the forward direction only, and put the return in a detail ("Returns errors") or in the prose.
- `subject`: the part or group the paragraph is about, drawn in light blue. Use it when the prose focuses on one part.
- `stack`: up to 8 tools listed under the drawing as code chips, for tools that matter but aren't parts.
- `source`: starts with "From", the same as a chart.

Every part must have a link, alone or through its group. The check measures every name and detail against its box and rejects a spec whose text doesn't fit.

If the check says no arrangement keeps every arrow clear, try these in order: drop a link the prose already explains, turn a group's parts into chips by removing their details, then drop a part. A part with 4 or more links beside a group of 3 is the usual cause.

If the check says link labels don't fit beside their arrows, the arrow is usually an elbow or runs across the gutter. Remove that label, or shorten it to one short word, before you try other wording.

## Words

- Title and details in sentence case. Labels keep the product's own casing.
- Name the specific technology ("pgvector", "Promptfoo"), never the category ("a vector store", "an eval tool").
- No em dashes or angle brackets anywhere in a spec.

## Check before you finish

1. `npm run figures -- <slug>` reports every figure as passing. The check runs in three stages: text and structure, then placement on the grid, then link labels. Each stage lists all of its problems at once, but a later stage only runs once the earlier ones pass.
2. Look at each figure at desktop and mobile width: reuse a dev server that is already running, or start `npm run dev -- -p <port>` off ports 3000 and 3001. Run `npm run shot -- /blog/<slug> --base http://localhost:<port> --tiles --viewport desktop`, then again with `--viewport mobile`. The title states the finding, the orange row or blue part is the one the prose discusses, and no label or bar is cut off. A new post can 404 in dev until you run `touch "app/blog/[slug]/page.tsx"`.
3. Read the paragraph before the figure. It should state the same finding as the title, so the post still reads correctly if the figure fails to load. When you draft a post, write that sentence. When you edit an existing post, add only that sentence and leave the rest of the copy alone.
