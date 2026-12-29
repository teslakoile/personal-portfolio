import { RECS, type Rec } from "./data";
import { Face, Quote, Source, Who } from "./parts";
import v from "./round3.module.css";

/** Third round: every quote is whole and visible, with its person beside it.
    Only a real photo is ever drawn large; a default portrait stays small. */
function Person({ r, face = true }: { r: Rec; face?: boolean }) {
  return (
    <figcaption className={v.person}>
      {face ? <Face r={r} size={48} /> : null}
      <span className={v.id}><Who r={r} /><small>{r.title}</small></span>
      <Source r={r} />
    </figcaption>
  );
}

const Item = ({ r }: { r: Rec }) => <figure className={v.item}><Person r={r} /><Quote r={r} /></figure>;

/** I: one recommendation leads with a photo, and the others run down the
    second column, on the same half and half split as Community. With no photo
    to lead with, the last quote moves under the first so the columns stay
    about even. */
export function LeadAndList({ recs = RECS }: { recs?: Rec[] }) {
  const photo = recs.find((r) => r.face.kind === "photo");
  const lead = photo ?? recs[0];
  const rest = recs.filter((r) => r !== lead);
  const under = photo ? [] : rest.splice(2);
  return (
    <div className={v.split}>
      <div className={v.first}>
        <figure className={v.lead}>
          {photo ? <Face r={lead} size={540} className={v.wide} /> : null}
          <div className={v.leadText}>
            {photo ? null : <Person r={lead} />}
            <Quote r={lead} className={v.large} />
            {photo ? <Person r={lead} face={false} /> : null}
          </div>
        </figure>
        {under.map((r) => <Item key={r.id} r={r} />)}
      </div>
      <div className={v.list}>{rest.map((r) => <Item key={r.id} r={r} />)}</div>
    </div>
  );
}

/** The sample as it looks before anyone agrees to a photo. */
export const NO_PHOTOS: Rec[] = RECS.map((r) =>
  r.face.kind === "photo" ? { ...r, name: "Recommender One", title: "Job Title, Company", face: { kind: "avatar", as: "bun" } } : r);

/** K: one ruled row per person on Experience's columns: who, what they
    wrote, and how they know Kyle. */
export function Rows() {
  return (
    <div>
      {RECS.map((r) => (
        <figure key={r.id} className={v.row}>
          <figcaption className={v.rowWho}><Face r={r} size={72} className={v.rowFace} /><span><Who r={r} /><small>{r.title}</small></span></figcaption>
          <Quote r={r} className={v.medium} />
          <div className={v.rowMeta}><small>{r.relation}</small><Source r={r} /></div>
        </figure>
      ))}
    </div>
  );
}
