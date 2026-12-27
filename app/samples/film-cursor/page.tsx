import type { Metadata } from "next";

export const metadata: Metadata = { title: "Film Cursors | Kyle Naranjo" };

const OPTIONS = [
  { file: "canopy-now", name: "Now", note: "One black arrow. Every move is a single even glide with the same bend." },
  { file: "canopy-ghost", name: "A: ghost-cursor", note: "The library's own curves, one per move." },
  { file: "canopy-hand", name: "B: Hand Motion, System Cursors", note: "A fast move, a small miss, a correction. Arrow, hand, and text beam." },
  { file: "canopy-tint", name: "C: Hand Motion, Product Cursors", note: "The same motion as B, in the product's colour, leaning into each move." },
];

/** /samples/film-cursor: pointer options for the cover films
    (scripts/covers/scenes/hand.js), on Canopy. Kyle picked option C on
    2026-12-27; every film with a pointer uses it. */
export default function FilmCursor() {
  const v = (file: string) => (
    <video src={`/projects/covers/cursor/${file}.mp4`} autoPlay muted loop playsInline style={{ width: "100%", aspectRatio: "16 / 10", display: "block" }} />
  );
  const h2 = { margin: 0, fontSize: 17, fontWeight: 600 } as const;
  return (
    <main style={{ display: "grid", gap: 48, padding: 40, background: "#f7f5f2", minHeight: "100vh", fontFamily: "var(--font-geist-sans), sans-serif" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 480px), 1fr))", gap: 32 }}>
        {OPTIONS.map((o) => (
          <section key={o.file} style={{ display: "grid", gap: 10, alignContent: "start" }}>
            <h2 style={h2}>{o.name}</h2>
            {v(o.file)}
            <p style={{ margin: 0, fontSize: 14, color: "#57534e" }}>{o.note}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
