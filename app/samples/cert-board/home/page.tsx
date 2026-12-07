import type { Metadata } from "next";
import { fontVars } from "../../../fonts";
import { featureEnabled } from "../../../flags";
import { SitePage } from "../../../_brand/SitePage";
import { Row, SectionHead } from "../../../_brand/kit";
import { BadgeClusters, type ClusterLook } from "../../../_brand/certBoard/Clusters";
import { boardCerts } from "../../../_brand/certBoard/data";

export const metadata: Metadata = {
  title: "Certification Board on the Home Page | Kyle Naranjo",
  robots: { index: false, follow: false },
};

/** Board looks to preview in place, picked with ?v=: the on-brand ruled,
    full-bleed, and matte boards, or `named` (1G, the felt shadow box). */
const LOOKS: ClusterLook[] = ["ruled", "bleed", "matte", "named"];

/** The landing page exactly as shipped (app/page.tsx), with a board from
    /samples/cert-board in place of the Certifications section. */
export default async function CertBoardHome({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  const look = LOOKS.find((l) => l === v) ?? "ruled";
  return (
    <div className={`${fontVars} min-h-screen w-full`}>
      <SitePage
        kyllm={featureEnabled("kyllm")}
        polish
        options={["covers"]}
        projectsEntry={{ at: "end", coral: true, scroll: true, arrows: "edges", rotate: 5000, motion: "loop" }}
        certifications={
          <Row id="certifications">
            <SectionHead title="Certifications" />
            <BadgeClusters certs={boardCerts()} look={look} />
          </Row>
        }
      />
    </div>
  );
}
