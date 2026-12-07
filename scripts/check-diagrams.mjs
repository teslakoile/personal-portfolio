/**
 * Places every diagram fixture in app/samples/diagram-brand/fixtures.json
 * with the check its source uses (the blog's spec check, or KYLLM's placer), then measures the drawn layout
 * against the geometry rules (app/_kyllm/diagramGeometry.ts): no box crowds
 * another or a group's label band, every part sits inside its group with the
 * inset, no arrow runs through a box, and no arrow label overlaps a box.
 * Exits 1 on any problem. Add a fixture whenever a diagram looks wrong.
 *
 *   npm run diagrams
 */
import { register } from "node:module";
import { readFileSync } from "node:fs";

register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(spec, ctx, next) {
        try { return await next(spec, ctx); }
        catch (e) { if (spec.startsWith(".") && !/\\.[cm]?[jt]sx?$/.test(spec)) return next(spec + ".ts", ctx); throw e; }
      }`),
);

const { checkDiagramSpec } = await import("../app/blog/lib/figures.ts");
const { place } = await import("../app/_kyllm/diagramPlace.ts");
const { layout, G, HEAD } = await import("../app/_kyllm/diagramLayout.ts");
const { geometryProblems } = await import("../app/_kyllm/diagramGeometry.ts");

const fixtures = JSON.parse(readFileSync("app/samples/diagram-brand/fixtures.json", "utf8"));
let failed = 0;
for (const f of fixtures) {
  // KYLLM answers go through its own placer, which keeps a link whose label failed its check; blog specs must label every link
  const c = f.name.startsWith("KYLLM:")
    ? ((r) => ("problems" in r ? { errors: r.problems } : { ok: r.diagram }))(place(f.spec))
    : checkDiagramSpec(f.spec);
  if ("errors" in c) { failed++; console.log(`✗ ${f.name}\n    ${c.errors.join("\n    ")}`); continue; }
  const { layout: L } = layout(c.ok);
  const problems = geometryProblems(c.ok, L);
  if (problems.length) { failed++; console.log(`✗ ${f.name}\n    ${problems.join("\n    ")}`); continue; }
  console.log(`✓ ${f.name}`);
}
console.log(`\n${fixtures.length} diagrams, ${failed} failing (band ${G.band}px + ${HEAD - G.band}px gap, row gap ${G.rowGap}px, member gap ${G.memberGap}px)`);
process.exit(failed ? 1 : 0);
