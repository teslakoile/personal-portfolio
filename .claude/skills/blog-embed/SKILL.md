---
name: blog-embed
description: Build an interactive React embed for a blog post on kylenaranjo.cv (an explorable, a playground, a simulator, a live demo of a concept) in the site's style. Use when drafting a post that needs something the reader can drag, toggle, step through, or play with, or when asked to add, change, or review an embed in app/blog/embeds/. For a static chart or architecture diagram, use the blog-figure skill instead.
---

# Blog embeds

An embed is a client React component that a post places between paragraphs. The editor's `/` menu inserts it, the editor runs it live, and the post page renders the same component in a full-width row. A post stores only `{ kind, props, caption }`, so the component can change without touching posts.

Read the two existing embeds before you write one. They are the reference for every rule below:

- `app/blog/embeds/Determinant.tsx`: a plot cell with drag handles, preset pills, a slider, and a side cell with readouts.
- `app/blog/embeds/GraderPlayground.tsx`: a table cell with live verdicts, a gate slider, and a YAML readout.

## Decide first

1. Name the one idea the reader should get by playing. If you can't say it in one sentence, the embed isn't ready to build.
2. Pick an embed only if interaction teaches the idea. If the reader would only look, use a figure (blog-figure skill) or an image.
3. Choose 2 to 5 presets. A preset is a named starting state that shows one case of the idea (Determinant: Shear, Stretch, Flip, Collapse) or a value of the main control (8K, 32K, 128K). A preset computed from the data, such as the threshold with the best F1, is fine. Presets are how the author points the reader at a case from the prose.
4. Pick the one number the idea turns on. It goes in the head row. When the idea is a trade between two numbers, either put a number that combines them (F1 for precision and recall) in the head row and the two numbers in the side cell, or put both in the head row as two readouts when nothing combines them (false merges and missed matches).
5. The pills in the head row are either presets or a mode the reader switches, such as the grader in GraderPlayground or the similarity measure in an entity matcher. Use one kind per embed.

## Files

1. `app/blog/embeds/<Name>.tsx`: starts with `"use client"`, imports `import type { EmbedProps } from "./registry"`, exports `function <Name>({ props }: EmbedProps)`, and has a top comment saying what the embed shows and how the reader drives it.
2. Styles: import the shared classes as `import s from "./embeds.module.css"`. Put the embed's own classes in `app/blog/embeds/<name>.module.css`, named in camelCase like the component (`gradientDescent.module.css`). Your classes sit inside `s.shell`, so they inherit its `--e-*` tokens; use those tokens, never raw hex. Two CSS modules have no guaranteed load order, so to override a shared rule, raise specificity with an element or a second class (`div.plotCell`, `.legend i.keyNew`), never `!important`.
3. `app/blog/embeds/registry.ts`: add the kind (kebab-case) to `EMBED_KINDS` and an entry to `EMBEDS` with `group: "Interactive"`, a label in Title Case, a 2 to 3 letter Latin `icon` ("det", "ctx"), a one-line `description` in sentence case, `defaults`, and `fields`.
4. `app/blog/embeds/Embed.tsx`: add one line to `COMPONENTS`: `kind: dynamic(() => import("./<Name>").then((m) => m.<Name>))`. TypeScript fails the build if a kind in `EMBED_KINDS` has no line here.

Import the component only from `Embed.tsx` and from a preview route (see the checks). `Embed.tsx` loads each embed in its own chunk, so a post downloads only the embeds it uses.

## Props and state

- Every prop is a string, because a post stores props as JSON strings. Read `props.preset` and fall back to the first preset when it is missing or unknown. Parse numbers inside the component and fall back to the default when parsing fails.
- Each setting the author picks per post is a `fields` entry with a short list of options, such as the starting preset or a starting threshold ("0.80" to "0.95"). Name the field in Title Case ("Starts On").
- Keep reader state (slider positions, drag positions, the step count) in React state. Never write it back to props.
- `defaults` starts on the first preset unless the post needs a different case. A preset pill sets every control the preset defines and leaves the others alone. A pill shows as active only while the state equals that preset; round slider values to the slider's step before you store them, so the comparison can match. Add a separate "Free Drag" pill only when dragging is its own mode, as in Determinant.
- Derive state instead of setting it in an effect. `npm run lint` fails on `setState` inside `useEffect` (`react-hooks/set-state-in-effect`). For a play loop, keep `playing` and the step in state, and derive `running = playing && !done`; the effect only schedules the next step while `running`.

## Layout

Build on the shared classes in `embeds.module.css`:

- `s.shell` wraps the whole embed. It sets the tokens, Geist at 15px, and tabular numerals.
- `s.bar` is the head row: preset `s.pills` (each `s.pill`, with `data-active` on the current one) on the left, and one `s.readout` on the right with a small `s.label`, a large `s.figure` number, and an optional unit as a second `s.label` after it. The readout label may change with the state ("Loss after 12 steps").
- `s.cells` is the body: the main cell on the left and a 300px side cell (`s.side`, split into `s.sideBlock`s by dashed rules). Side blocks hold sliders (`s.slider`), small readouts (`s.kvs`), transport buttons, and one paragraph (`s.note`) that explains the current state in words.
- Transport and action controls (Step, Play, Reset, Sample) are `s.pill` buttons in a side block. Disabled pills use the shared `.pill:disabled` style.
- Plots go in `s.plotCell` > `s.plot`. Give every plot a `s.legend` that names its marks. Legend keys are `<i>` blocks by default; add `s.keyLine`, `s.keyDash`, `s.keyDot`, or `s.keyRing` for other mark shapes.
- A plot with a fixed shape (a curve, a plane) is an `svg` with a fixed `viewBox` and `width: 100%`. A plot that stretches (a horizontal bar, a strip of blocks) is HTML, or an `svg` with `preserveAspectRatio="none"`, `vector-effect="non-scaling-stroke"` on its lines, and no text inside it.
- Give every `<defs>` id (clipPath, marker, gradient) a `useId()` suffix, so two copies of the embed on one page don't share ids.

At 760px and below, the cells stack and the plot renders about 350px wide. SVG text and strokes shrink with the plot, so size viewBox text for that width, or enlarge it in a `@media (max-width: 760px)` rule as Determinant does for `.vecLabel`. Check that nothing overflows at 390px.

## Color and type

- Text and numbers: Geist only, with tabular numerals. Geist Mono only for code identifiers, such as a function name or a config key.
- Coral (`--e-coral`, `#F5482D`) marks only what the reader can press or drag: the active pill, slider fills, drag handles. A current-state marker the reader can't drag is ink. Never use coral for data or large fills.
- Data marks use `--e-b1` to `--e-b4`, at most 3 in one plot. Neutrals (ink, ink-2, ink-3, line, and `--e-raw` for before or baseline marks) don't count toward the 3. To show more states, vary fill (solid or hollow) and stroke (solid or dashed) before adding a color, and name each variant in the legend.
- `--e-b1` is close to coral. Don't use it for data near a coral handle, where it reads as something to press.
- Surfaces are the warm off-whites in the tokens. No dark panels, gradients, shadows, or glow.
- Title Case: pills, field names, slider labels, side block headings, and table headers ("Free Drag", "Output Reserve"). Sentence case: readout labels, units, notes, legend entries, captions, and table cells ("Pass rate", "human pass"). No eyebrow labels, no all-caps, no em dashes in any visible text.
- Format numbers with a fixed formatter, as Determinant's `fmt` does, never `toLocaleString`, which can differ between the server and the browser and break hydration. Show negative readouts with a true minus sign (U+2212).
- Label made-up data as illustrative in the caption or a note ("Illustrative scores, made up for this example").

## Motion

- Use Motion (`motion/react`) only when movement shows the idea, such as a point moving along a path. A timer that steps through states needs only React state and `setTimeout`.
- For reduced motion, use `useReducedMotion` from `./useReducedMotion`, which reads the media query without loading Motion. Under reduced motion, a play loop jumps to its final state and Motion animations show their end state.
- CSS transitions of 0.12 to 0.2s for hover, press, and state changes are fine. Turn them off under `@media (prefers-reduced-motion: reduce)`.

## Interaction and accessibility

- Every drag has a slider or keyboard equivalent.
- A point handle is a `<g>` with a larger transparent hit area (`s.handleHit`). A line handle, such as a threshold, takes pointer capture on the whole `svg`, so the reader can press anywhere on the plot to move it. Set `touch-action: none` on the plot.
- Snap dragged values to round numbers near them, as `snap()` in Determinant does, so readouts stay legible.
- Put only the head row readout in an `<output aria-live="polite">`, so dragging doesn't read out several numbers at once. Pills sit in a `role="group"` with an `aria-label`.
- The plot (`svg`, or the plot `div` for an HTML plot) has `role="img"` and an `aria-label` that states the current values.
- The shared `.plot` sets `touch-action: none` for drags. A plot the reader doesn't drag overrides it (`div.plot { touch-action: auto; }`), so the page still scrolls under a finger on mobile.
- Randomness (a Sample button) runs only in event handlers, never during render, so the server and the browser render the same thing.

## Performance

- No `window`, `document`, or `localStorage` at module load or during render. Read them in effects or through `useSyncExternalStore`, so server rendering works.
- Precompute static geometry and data at module scope, and memoize per-state geometry with `useMemo`.
- A library over about 20 KB gzipped needs a reason in the top comment. Prefer hand-written SVG and HTML for plots.
- A thrown error shows the fallback from `Embed.tsx` in place of the embed, and the rest of the post keeps working. Never wrap the whole embed in try/catch to hide errors.

## Check before you finish

1. `npx tsc --noEmit` reports no errors, and `npx eslint <your files>` is clean.
2. Preview the embed in a draft post named `zz-<name>-preview` in `content/blog/`. Copy an existing post's fields with `"status": "draft"`, `"cover": null`, and your own title, and add the embed as a node in `doc.content`: `{ "type": "embed", "attrs": { "kind": "<kind>", "props": { "preset": "<id>" }, "caption": "" } }`. Open it at `/blog/zz-<name>-preview` and `/blog/zz-<name>-preview/edit`. Reuse a dev server that is already running, or start `npm run dev -- -p <port>` off ports 3000 and 3001. A new post can 404 in dev until you run `touch "app/blog/[slug]/page.tsx"`. Only when you were told that other agents are editing the registry at the same time, skip Files steps 3 and 4, preview through a route `app/samples/blog-embed-evals/<kind>/page.tsx` that wraps the component in `BrandRoot` from `app/_brand/kit.tsx` (it supplies `--sans` and `--gutter`) and a full-width row, and report the registry entry and the `Embed.tsx` line instead.
3. Run `npm run shot -- <route> --base http://localhost:<port> --tiles --viewport desktop`, then with `--viewport mobile`. Then click every preset and move every control with a short Playwright script (`require("./node_modules/playwright")`), waiting about 300ms after each action so transitions finish, and screenshot each state. Open the PNGs and check the layout, the legend, the readouts, and that no text overflows or shrinks below about 10px.
4. Grep the component for `—` in strings and JSX text.
5. Delete the preview post. Never commit a `zz-` post.
