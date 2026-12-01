import type { Metadata } from "next";
import { Row, SectionHead } from "../../../_brand/kit";
import b from "../../../_brand/brand.module.css";
import { sample } from "../../sampleContent";
import { classes } from "../classes";
import { Closing, CoverTile, Links, PageHead, PROJECTS, Shell, slug } from "../../../projects/parts";

const p = classes;

export const metadata: Metadata = { title: "Projects, Option D: Products and Client Work | Kyle Naranjo" };

/** Option D, products and client work: the six products as compact cover
    cards, then the anonymized client engagements from sampleContent.ts (what
    /projects shows today) as a text-only ledger with their exact figures. */
export default function OptionD() {
  return (
    <Shell label={`${PROJECTS.length} products · ${sample.projects.length} client projects`}>
      <PageHead note="Products I build and run, then the client systems behind my experience. Clients are anonymized and the numbers are exact." />
      <Row>
        <SectionHead title="Products" />
        <div className={p.trio}>
          {PROJECTS.map((proj) => (
            <article key={proj.name} id={slug(proj.name)}>
              <CoverTile p={proj} />
              <h3 className={b.h3}>{proj.name}</h3>
              <div style={{ marginTop: 4 }}><Links p={proj} /></div>
              <div className={p.prose}><p>{proj.about}</p></div>
            </article>
          ))}
        </div>
      </Row>
      <Row>
        <SectionHead title="Client Work" />
        <ol className={p.ledger}>
          {sample.projects.map((x) => (
            <li key={x.slug} id={x.slug} className={p.ledgerRow}>
              <div className={p.ledgerWhen}><b>{x.period}</b>{x.status}</div>
              <div className={p.ledgerMain}>
                <h3>{x.title}</h3>
                <p className={p.ledgerClient}>{x.client}</p>
                <p>{x.oneLiner}</p>
              </div>
              {x.metrics.length ? (
                <dl className={p.metrics}>
                  {x.metrics.slice(0, 3).map((m) => (
                    <div key={m.label}><dd>{m.value}</dd><dt>{m.label}</dt></div>
                  ))}
                </dl>
              ) : <span />}
            </li>
          ))}
        </ol>
      </Row>
      <Closing />
    </Shell>
  );
}
