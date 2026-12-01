"use client";

import { Fragment, useState } from "react";
import b from "../../../_brand/brand.module.css";
import { classes } from "../classes";
import { CoverTile, Links, Mark, PROJECTS, Stack, Tags } from "../../../projects/parts";

const p = classes;

/** Option B's list and preview. Hover or focus picks a project on desktop;
    on a phone the panel is hidden and a tap opens the detail under the row. */
export function Explorer() {
  const [active, setActive] = useState(0);
  const cur = PROJECTS[active];
  const detail = (proj: typeof cur) => (
    <>
      <Tags p={proj} />
      <div className={p.prose}><p>{proj.tech}</p></div>
      <p className={p.label}>Built With</p>
      <Stack p={proj} />
      <div style={{ marginTop: 18 }}><Links p={proj} /></div>
    </>
  );
  return (
    <div className={p.split}>
      <ol className={p.list}>
        {PROJECTS.map((proj, i) => (
          <Fragment key={proj.name}>
            <li>
              <button type="button" className={p.item} aria-current={i === active} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
                <span className={p.idx}>{String(i + 1).padStart(2, "0")}</span>
                <Mark p={proj} size={40} />
                <span className={p.itemTitle}>{proj.name}</span>
                <p className={p.itemAbout}>{proj.about}</p>
              </button>
            </li>
            {i === active ? <li className={p.inlineDetail}><CoverTile p={proj} />{detail(proj)}</li> : null}
          </Fragment>
        ))}
      </ol>
      <aside className={p.panel} aria-live="polite">
        <CoverTile key={cur.name} p={cur} className={p.card} />
        <div className={p.panelBody}>
          <h2 className={b.h3}>{cur.name}</h2>
          {detail(cur)}
        </div>
      </aside>
    </div>
  );
}
