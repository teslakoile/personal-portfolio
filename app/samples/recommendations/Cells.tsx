import { RecCarousel } from "../../_brand/sections/Recommendations";
import { RECS } from "./data";
import { Face, Quote, Source, Who } from "./parts";
import g from "../../_brand/sections/sections.module.css";
import s from "./recs.module.css";

/** B, the pick: the shipped carousel (app/_brand/sections/Recommendations.tsx)
    on the samples' placeholder text. */
export function QuoteCells() {
  return (
    <RecCarousel
      recs={RECS.map((r) => ({
        id: r.id, status: "published" as const, quote: r.quote, key: r.key, name: r.name, title: r.title, href: r.href,
        avatar: r.face.kind === "avatar" ? r.face.as : "short",
        photo: r.face.kind === "photo" ? `/recs/${r.face.file}.webp` : null,
        photoAgreed: r.face.kind === "photo" ? r.face.agreed : null,
      }))}
    />
  );
}

/** C: two by two, each person's portrait beside their quote. */
export function PortraitCells() {
  return (
    <div className={`${g.grid} ${g.two} ${s.portraits}`}>
      {RECS.map((r) => (
        <figure key={r.id} className={s.portrait}>
          <Face r={r} size={124} />
          <div>
            <figcaption><Who r={r} /><small>{r.title}</small></figcaption>
            <Quote r={r} />
            <Source r={r} />
          </div>
        </figure>
      ))}
    </div>
  );
}
