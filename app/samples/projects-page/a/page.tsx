import type { Metadata } from "next";
import { Row } from "../../../_brand/kit";
import b from "../../../_brand/brand.module.css";
import { classes } from "../classes";
import { Closing, CoverTile, Links, Mark, PageHead, PROJECTS, Shell, Stack, Tags, slug } from "../../../projects/parts";

const p = classes;

export const metadata: Metadata = { title: "Projects, Option A: Case Studies | Kyle Naranjo" };

/** Option A, case studies: one ruled row per project, a large cover beside
    the full write-up, sides alternating down the page. */
export default function OptionA() {
  return (
    <Shell label={`${PROJECTS.length} projects`}>
      <PageHead />
      {PROJECTS.map((proj, i) => (
        <Row key={proj.name} id={slug(proj.name)}>
          <div className={p.caseRow} data-flip={i % 2 ? "" : undefined}>
            <div className={p.caseCover}><CoverTile p={proj} ratio="4 / 3" /></div>
            <div className={p.caseBody}>
              <span className={p.idx}>{String(i + 1).padStart(2, "0")}</span>
              <div className={p.name}>
                <Mark p={proj} />
                <div className={p.nameText}>
                  <h2 className={b.h3} style={{ fontSize: 26 }}>{proj.name}</h2>
                  <Links p={proj} />
                </div>
              </div>
              <Tags p={proj} />
              <div className={p.prose}>
                <p className={p.lead}>{proj.about}</p>
                <p>{proj.tech}</p>
              </div>
              <p className={p.label}>Built With</p>
              <Stack p={proj} />
            </div>
          </div>
        </Row>
      ))}
      <Closing />
    </Shell>
  );
}
