import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BrandRoot, Frame, Row, SectionHead } from "../../_brand/kit";
import { Certifications } from "../../_brand/sections/Certifications";
import { boardCerts } from "../../_brand/certBoard/data";
import { IssuerShelves, PinBoard, PlaqueWall, StickerSheet } from "./Boards";
import { BadgeClusters, DisplayCase } from "../../_brand/certBoard/Clusters";
import { ChipFx } from "../../_brand/ChipFx";
import s from "./board.module.css";

/**
 * Board layouts for Certifications, each showing the official badge per credential
 * (public/badges, sources in data.ts), compared against the shipped by-issuer
 * cells. Nothing here
 * ships; the pick replaces the issuer variant in Certifications.tsx.
 */
export const metadata: Metadata = {
  title: "Certification Boards | Kyle Naranjo",
  robots: { index: false, follow: false },
};

const OPTIONS = [
  { id: "now", name: "Now", idea: "The shipped by-issuer cells: a logo and name, then the titles and dates as a list." },
  { id: "ruled", name: "1H, Ruled Board", idea: "1G in the site's own style: a flat grey board with a faint grain, a 1px hairline, and the page's + crosshair at each corner. No frame, no shadow." },
  { id: "bleed", name: "1I, Full-Bleed Board", idea: "The board fills the section from rule to rule, like a sunk cell of the page grid." },
  { id: "matte", name: "1J, Matte Board", idea: "A double hairline with 8px of paper between, like a mat board. No shadow." },
  { id: "named", name: "1G, Felt Board with Names", idea: "1D with the provider printed on the felt under each group. No pockets, no plates." },
  { id: "felt", name: "1D, Felt Shadow Box", idea: "1B with a felt backing, light from the top, and a faint glass reflection across the box. Hover for the details." },
  { id: "pinned", name: "1E, Hand-Pinned", idea: "1D with each badge pinned by hand: a few degrees of lean and a few px off the line." },
  { id: "case", name: "1F, Display Case", idea: "A collector's case: a felt insert with one pocket per badge, six across, the provider printed on the felt under its badges." },
  { id: "board", name: "1A, Display Board", idea: "The badges grouped by provider on one recessed panel lit from above. Nothing printed: hover a badge for its title, provider, and validity." },
  { id: "frame", name: "1B, Shadow Box", idea: "The same groups in a framed shadow box: a white frame around a recessed backing. Hover for the details." },
  { id: "open", name: "1C, Open Clusters", idea: "The same groups straight on the page background, no panel. Hover for the details." },
  { id: "pins", name: "1, Badge Wall", idea: "The twelve official badges in square hairline cells, two rows of six, the title and validity under each." },
  { id: "plaques", name: "2, Plaque Wall", idea: "One cell per credential, four across: the official badge large above the title, issuer, and dates." },
  { id: "shelves", name: "3, Issuer Shelves", idea: "The shipped issuer cells, each with its badges in a row. Hover or focus names one beneath." },
  { id: "stickers", name: "4, Sticker Sheet", idea: "The badges as die-cut stickers at slight angles. Hover straightens one and shows its title and date." },
] as const;

function Option({ id, children }: { id: string; children: ReactNode }) {
  const o = OPTIONS.find((v) => v.id === id)!;
  return (
    <section id={`opt-${id}`} className={s.option}>
      <p className={s.cap}><b>{o.name}</b>{o.idea}</p>
      <Frame>{children}</Frame>
    </section>
  );
}

export default function CertBoards() {
  const certs = boardCerts();
  const head = <SectionHead title="Certifications" />;
  return (
    <BrandRoot>
      <ChipFx />
      <div className={s.page} data-refined="" data-polish="">
        <header className={s.head}>
          <h1>Certification Boards</h1>
          <p>Four board layouts with the official badge for each credential, against the section today.</p>
        </header>
        <Option id="now"><Certifications animate={false} id="cert-now" /></Option>
        <Option id="ruled"><Row id="cert-ruled">{head}<BadgeClusters certs={certs} look="ruled" /></Row></Option>
        <Option id="bleed"><Row id="cert-bleed">{head}<BadgeClusters certs={certs} look="bleed" /></Row></Option>
        <Option id="matte"><Row id="cert-matte">{head}<BadgeClusters certs={certs} look="matte" /></Row></Option>
        <Option id="named"><Row id="cert-named">{head}<BadgeClusters certs={certs} look="named" /></Row></Option>
        <Option id="felt"><Row id="cert-felt">{head}<BadgeClusters certs={certs} look="felt" /></Row></Option>
        <Option id="pinned"><Row id="cert-pinned">{head}<BadgeClusters certs={certs} look="pinned" /></Row></Option>
        <Option id="case"><Row id="cert-case">{head}<DisplayCase certs={certs} /></Row></Option>
        <Option id="board"><Row id="cert-board">{head}<BadgeClusters certs={certs} look="board" /></Row></Option>
        <Option id="frame"><Row id="cert-frame">{head}<BadgeClusters certs={certs} look="frame" /></Row></Option>
        <Option id="open"><Row id="cert-open">{head}<BadgeClusters certs={certs} look="open" /></Row></Option>
        <Option id="pins"><Row id="cert-pins">{head}<PinBoard certs={certs} /></Row></Option>
        <Option id="plaques"><Row id="cert-plaques">{head}<PlaqueWall certs={certs} /></Row></Option>
        <Option id="shelves"><Row id="cert-shelves">{head}<IssuerShelves certs={certs} /></Row></Option>
        <Option id="stickers"><Row id="cert-stickers">{head}<StickerSheet certs={certs} /></Row></Option>
      </div>
    </BrandRoot>
  );
}
