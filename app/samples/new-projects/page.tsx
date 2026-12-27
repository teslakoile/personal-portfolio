import type { Metadata } from "next";
import { Row, SectionHead } from "../../_brand/kit";
import { CoverTile, PROJECTS, Shell } from "../../projects/parts";
import { NEW_PROJECTS } from "./data";
import n from "./page.module.css";

export const metadata: Metadata = { title: "New Project Covers | Kyle Naranjo" };

/** /samples/new-projects: covers for the projects not yet on the site
    (Kyle, 2026-12-15), drawn to .claude/skills/project-cover/SKILL.md and
    shown beside the six shipped ones. Three across is the landing page's
    narrow tile; two across is the /projects gallery's wide tile. */
export default function NewProjects() {
  const all = [...NEW_PROJECTS, ...PROJECTS];
  return (
    <Shell label={`${NEW_PROJECTS.length} new covers`}>
      <Row>
        <div className={n.head}><SectionHead as="h1" title="New Project Covers" note="The new covers first, then the six on the site now." /></div>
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
