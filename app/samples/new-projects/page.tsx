import type { Metadata } from "next";
import { Row, SectionHead } from "../../_brand/kit";
import { CoverTile, Links, PageHead, PROJECTS, Shell, Stack, Tags } from "../../projects/parts";
import b from "../../_brand/brand.module.css";
import g from "../../projects/projects.module.css";
import { EARLIER_PROJECTS, NEW_PROJECTS } from "./data";
import n from "./page.module.css";

export const metadata: Metadata = { title: "New Project Cards | Kyle Naranjo" };

/** /samples/new-projects: every project card in the site's order, built from
    the same pieces as the /projects gallery, then the covers alone, the seven
    added on 2026-12-31 first. Covers follow
    .claude/skills/project-cover/SKILL.md. Three across is the landing page's
    narrow tile; two across is the /projects gallery's wide tile. */
export default function NewProjects() {
  const all = [...NEW_PROJECTS, ...EARLIER_PROJECTS];
  return (
    <Shell label={`${PROJECTS.length} project cards`}>
      <PageHead />
      <Row>
        <div className={g.gallery}>
          {PROJECTS.map((p, i) => (
            <article key={p.name} className={g.card} data-col={i % 2 ? "r" : "l"} data-draft={p.name} aria-label={p.name}>
              <div className={g.wipe}><CoverTile p={p} film /></div>
              <div className={g.cardTop}>
                <div className={g.nameText}>
                  <h2 className={b.h3} style={{ fontSize: 22 }}>{p.name}</h2>
                  <Links p={p} />
                </div>
              </div>
              <Tags p={p} />
              <div className={g.prose}><p className={g.lead}>{p.about}</p><p>{p.tech}</p></div>
              <div style={{ marginTop: 16 }}><Stack p={p} /></div>
            </article>
          ))}
        </div>
      </Row>
      <Row>
        <div className={n.head}><SectionHead title="New Project Covers" note="The new covers first, then the earlier six." /></div>
      </Row>
      <Row>
        <h2 className={n.h2}>Three Across</h2>
        <div className={n.three}>
          {all.map((p) => (
            <figure key={p.name} className={n.fig} data-new={NEW_PROJECTS.includes(p) ? "" : undefined}>
              <CoverTile p={p} />
              <figcaption>{p.name}</figcaption>
            </figure>
          ))}
        </div>
      </Row>
      <Row>
        <h2 className={n.h2}>Two Across</h2>
        <div className={n.two}>
          {all.map((p) => (
            <figure key={p.name} className={n.fig}>
              <CoverTile p={p} />
              <figcaption>{p.name}</figcaption>
            </figure>
          ))}
        </div>
      </Row>
    </Shell>
  );
}
