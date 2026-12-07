import { Row, SectionHead } from "../kit";
import { BadgeClusters } from "../certBoard/Clusters";
import { boardCerts } from "../certBoard/data";

/**
 * Certifications on the landing page since 2026-12-07: the official badges on
 * one hairline-framed board, grouped by provider (option 1H, `ruled`, at
 * /samples/cert-board). Each badge links to its credential and shows the
 * title, provider, and validity in the site tooltip (ChipFx). The previous
 * by-issuer list is Certifications.tsx.
 */
export function CertificationsBoard() {
  return (
    <Row id="certifications">
      <SectionHead title="Certifications" />
      <BadgeClusters certs={boardCerts()} look="ruled" />
    </Row>
  );
}
