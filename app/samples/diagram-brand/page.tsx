"use client";

import { AnswerDiagram } from "../kyllm-ui/AnswerDiagram";
import { checkDiagramSpec } from "../../blog/lib/figures";
import { place, type Plan } from "../../_kyllm/diagramPlace";
import fixtures from "./fixtures.json";

/**
 * Every diagram fixture, placed by the check its source uses (KYLLM's
 * placer, which keeps a link whose label failed, or the blog's check) and drawn at the chat
 * size and the blog size. `npm run diagrams` measures the same fixtures, so
 * a diagram that looks wrong here belongs in fixtures.json.
 */
export default function DiagramFixtures() {
  return (
    <main style={{ padding: "32px 24px 64px", background: "#faf9f7", minHeight: "100vh", fontFamily: "var(--font-geist)", color: "#1c1917" }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 24px" }}>Diagram Fixtures</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 24 }}>
        {fixtures.map((f, i) => {
          const c = f.name.startsWith("KYLLM:")
            ? ((r) => ("problems" in r ? { errors: r.problems } : { ok: r.diagram }))(place(f.spec as Plan))
            : checkDiagramSpec(f.spec);
          return (
            <section key={i} id={`d${i + 1}`} style={{ display: "grid", gap: 8, alignContent: "start" }}>
              <p style={{ margin: 0, fontSize: 13, color: "#78716c" }}>{i + 1}. {f.name}</p>
              {"ok" in c ? (
                <>
                  <div data-size="chat"><AnswerDiagram diagram={c.ok} /></div>
                  <div data-size="blog" style={{ maxWidth: 680 }}><AnswerDiagram diagram={c.ok} fit /></div>
                </>
              ) : <pre style={{ color: "#b5301a", fontSize: 12, whiteSpace: "pre-wrap" }}>{c.errors.join("\n")}</pre>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
