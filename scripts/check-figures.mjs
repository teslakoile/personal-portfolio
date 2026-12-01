/**
 * Checks every chart and diagram spec in content/blog/*.json against the
 * rules the editor and the post page use (app/blog/lib/figures.ts), and
 * exits 1 if any fails. Pass post slugs to check only those posts.
 *
 *   npm run figures
 *   npm run figures -- writing-llm-evals-after-openai-evals
 */
import { register } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// the app's TypeScript imports leave off ".ts"; this hook adds it so Node can strip the types and run it
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(spec, ctx, next) {
        try { return await next(spec, ctx); }
        catch (e) { if (spec.startsWith(".") && !/\\.[cm]?[jt]sx?$/.test(spec)) return next(spec + ".ts", ctx); throw e; }
      }`),
);

const { parseSpec, checkChartSpec, checkDiagramSpec } = await import("../app/blog/lib/figures.ts");

const dir = "content/blog";
const only = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && (!only.length || only.includes(f.replace(/\.json$/, ""))));

let figures = 0, failed = 0;
for (const file of files) {
  const post = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const walk = (node) => {
    if (node.type === "embed" && (node.attrs?.kind === "chart" || node.attrs?.kind === "diagram")) {
      figures++;
      const parsed = parseSpec(node.attrs.props?.spec);
      const res = "ok" in parsed ? (node.attrs.kind === "chart" ? checkChartSpec : checkDiagramSpec)(parsed.ok) : parsed;
      const name = "ok" in parsed && parsed.ok?.title ? `"${parsed.ok.title}"` : "(untitled)";
      if ("errors" in res) {
        failed++;
        console.log(`✗ ${file}: ${node.attrs.kind} ${name}`);
        for (const e of res.errors) console.log(`    - ${e}`);
      } else console.log(`✓ ${file}: ${node.attrs.kind} ${name}`);
    }
    (node.content ?? []).forEach(walk);
  };
  walk(post.doc);
}
console.log(`\n${figures} figures in ${files.length} posts, ${failed} failing`);
process.exit(failed ? 1 : 0);
