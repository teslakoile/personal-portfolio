import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cover Films | Kyle Naranjo" };

const FILMS = [
  { src: "/projects/covers/f-armada.mp4", name: "Armada" },
  { src: "/projects/covers/f-canopy.mp4", name: "Canopy" },
  { src: "/projects/covers/f-claude-code-mods.mp4", name: "Claude Code Mods" },
  { src: "/projects/covers/f-math-tutor.mp4", name: "Math Tutor" },
  { src: "/projects/covers/f-mise.mp4", name: "Mise" },
  { src: "/projects/covers/f-speedreader.mp4", name: "Speedreader" },
  { src: "/projects/covers/f-vocabulary.mp4", name: "Vocabulary" },
  { src: "/projects/covers/f-zervo-table.mp4", name: "Zervo" },
  { src: "/projects/covers/f-vsenses.mp4", name: "VSenses" },
  { src: "/projects/covers/f-wishlist.mp4", name: "Wishlist" },
  { src: "/projects/covers/f-leafmark.mp4", name: "Leafmark" },
  { src: "/projects/covers/f-flee.mp4", name: "Flee the Faculty" },
  { src: "/projects/covers/f-huly.mp4", name: "huly-cli" },
];

/** /samples/cover-film: project cover films (scripts/covers/scenes) side by
    side, each at the size the landing page shows it and at twice that. */
export default function CoverFilm() {
  const v = (src: string, w: number) => (
    <video src={src} autoPlay muted loop playsInline style={{ width: w, aspectRatio: "16 / 10", display: "block" }} />
  );
  return (
    <main style={{ display: "grid", gap: 48, padding: 40, background: "#f7f5f2", minHeight: "100vh", fontFamily: "var(--font-geist-sans), sans-serif" }}>
      {FILMS.map((f) => (
        <section key={f.src} style={{ display: "grid", gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{f.name}</h2>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 40 }}>
            {v(f.src, 303)}
            {v(f.src, 606)}
          </div>
        </section>
      ))}
    </main>
  );
}
