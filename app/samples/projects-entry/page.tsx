import Link from "next/link";
import type { Metadata } from "next";
import { Row } from "../../_brand/kit";
import { classes } from "../projects-page/classes";
import { PageHead, Shell } from "../../projects/parts";
import { ENTRY_OPTIONS } from "./options";

const p = classes;

export const metadata: Metadata = { title: "Ways Into /projects | Kyle Naranjo" };

/** /samples/projects-entry: how the landing page's Projects section leads to
    /projects. Each option renders the whole landing page. */
export default function Options() {
  return (
    <Shell label={`${ENTRY_OPTIONS.length} options`}>
      <PageHead note="Ways from the landing page's Projects section to /projects. Each opens the full landing page at the section." />
      <Row>
        <ul className={p.optList}>
          {ENTRY_OPTIONS.map((o) => (
            <li key={o.k}>
              <Link className={p.opt} href={`/samples/projects-entry/${o.k}#projects`}>
                <span className={p.idx}>{o.k.toUpperCase()}</span>
                <div><b>{o.name}</b><p>{o.desc}</p></div>
                <span>Open →</span>
              </Link>
            </li>
          ))}
        </ul>
      </Row>
    </Shell>
  );
}
