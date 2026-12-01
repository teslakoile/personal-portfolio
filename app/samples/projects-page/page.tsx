import Link from "next/link";
import type { Metadata } from "next";
import { Row } from "../../_brand/kit";
import { classes } from "./classes";
import { PageHead, Shell } from "../../projects/parts";

const p = classes;

export const metadata: Metadata = { title: "Standalone Projects Page Options | Kyle Naranjo" };

const OPTIONS = [
  { k: "a", name: "Case Studies", desc: "One row per project: a large cover beside the full write-up, sides alternating. Reads like a portfolio of case studies." },
  { k: "b", name: "Index and Preview", desc: "A ruled list of all six on the left; hover or tap one and a sticky panel shows its cover, engineering, and stack." },
  { k: "c", name: "Filtered Gallery (Shipped)", desc: "The landing cards two across with the wide covers, under filters. Now the live /projects page." },
  { k: "d", name: "Products and Client Work", desc: "Compact product cards, then the anonymized client engagements from today's /projects as a text-only ledger with exact figures." },
];

/** /samples/projects-page: layout options for a standalone /projects page in
    the redesigned brand. Today's /projects is the earlier Blueprint Dossier. */
export default function Options() {
  return (
    <Shell label="4 options">
      <PageHead note="Layout options for a standalone /projects page in the current brand." />
      <Row>
        <ul className={p.optList}>
          {OPTIONS.map((o) => (
            <li key={o.k}>
              <Link className={p.opt} href={`/samples/projects-page/${o.k}`}>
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
