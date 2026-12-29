import { ProjectScroller } from "../../_brand/sections/ProjectScroller";
import { RECS, restOf } from "./data";
import { Face, Source, Who } from "./parts";
import v from "./round2.module.css";

/** H: the Projects section's scroller, with a wide portrait where a project has
    its cover. It never moves on its own, so a visitor can finish reading. */
export function PortraitCards() {
  return (
    <div className={v.cards}>
      <ProjectScroller edges rotate={0} label="Recommendations" noun="recommendation">
        {RECS.map((r) => (
          <figure key={r.id} className={v.card}>
            <Face r={r} size={350} className={v.cover} />
            <figcaption><Who r={r} /><small>{r.title}</small></figcaption>
            <p className={v.cardKey}>{r.key}</p>
            <div><p className={v.cardBody}>{restOf(r)}</p><Source r={r} /></div>
          </figure>
        ))}
      </ProjectScroller>
    </div>
  );
}
