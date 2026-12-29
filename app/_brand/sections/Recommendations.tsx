import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { faceOf, linkOf, type Rec } from "../../recommendations/types";
import { Row, SectionHead } from "../kit";
import { ProjectScroller } from "./ProjectScroller";
import b from "../brand.module.css";
import g from "./sections.module.css";
import s from "./recommendations.module.css";

/**
 * Recommendations and testimonials (option B at /samples/recommendations,
 * picked 2026-12-29): the quote on top and the person on one shared line at
 * the foot, three across in the Projects section's scroller, with its side
 * arrows and its 5 s step. The mouse anywhere on a card pauses it, since the
 * whole card is text to read. The entries are in content/recommendations.json,
 * edited at /recommendations/edit under `next dev`.
 */
export function RecCard({ r }: { r: Rec }) {
  const at = r.key ? r.quote.indexOf(r.key) : -1;
  const href = linkOf(r.href);
  return (
    <figure className={s.card}>
      <blockquote className={s.quote}>
        <p>{at < 0 ? r.quote : <>{r.quote.slice(0, at)}<b>{r.key}</b>{r.quote.slice(at + r.key.length)}</>}</p>
      </blockquote>
      <figcaption className={s.by}>
        <span className={s.face} aria-hidden="true"><Image src={faceOf(r)} alt="" fill sizes="96px" draggable={false} /></span>
        <span className={s.who}>
          {href ? (
            <a className={`${b.orgLink} ${s.name}`} href={href} target="_blank" rel="noreferrer">
              {r.name}{"\u00A0"}<span className={b.orgOut} aria-hidden="true">↗</span>
            </a>
          ) : <span className={s.name}>{r.name}</span>}
          <small>{r.title}{r.status === "draft" ? <em>Draft</em> : null}</small>
        </span>
      </figcaption>
    </figure>
  );
}

export function RecCarousel({ recs }: { recs: Rec[] }) {
  // the scroller repeats its cards, so one or two would sit beside their own copies
  if (recs.length < 3) {
    return <div className={g.grid} style={{ "--cols": recs.length } as CSSProperties}>{recs.map((r) => <div key={r.id} className={s.cell}><RecCard r={r} /></div>)}</div>;
  }
  return (
    <div className={s.scroller}>
      <ProjectScroller edges rotate={5000} pauseOn="card" label="Recommendations" noun="recommendation">
        {recs.map((r) => <RecCard key={r.id} r={r} />)}
      </ProjectScroller>
    </div>
  );
}

export function Recommendations({ recs, note }: { recs: Rec[]; note?: ReactNode }) {
  return (
    <Row id="recommendations">
      <SectionHead title="Recommendations" note={note} />
      {recs.length ? <RecCarousel recs={recs} /> : null}
    </Row>
  );
}
