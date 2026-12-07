import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BrandRoot, Frame, Row, SectionHead } from "../../../_brand/kit";
import { boardCerts } from "../../../_brand/certBoard/data";
import { BadgeClusters, type BadgeLogos, type BadgePress, type BoardTexture } from "../../../_brand/certBoard/Clusters";
import { ChipFx } from "../../../_brand/ChipFx";
import s from "../board.module.css";

/**
 * Finishes for the shipped ruled board (1H). The tooltip is the site's
 * text-only one: the title, the provider, then the dates as a range.
 */
export const metadata: Metadata = {
  title: "Certification Board Finishes | Kyle Naranjo",
  robots: { index: false, follow: false },
};

const FINISHES: { id: BoardTexture; name: string; idea: string }[] = [
  { id: "grain", name: "F1, Grain (Live)", idea: "The live board: the sunk grey with a faint grain." },
  { id: "paper", name: "F2, Paper", idea: "No tint and no grain: the page's own paper inside the hairline and crosshairs." },
  { id: "dots", name: "F3, Dot Grid", idea: "A 1px warm dot every 16px on the sunk grey, like dotted graph paper." },
  { id: "grid", name: "F4, Hairline Grid", idea: "The page's hairline grid at 24px on paper, fading out toward the edges." },
  { id: "linen", name: "F5, Linen", idea: "A fine woven thread over the grain on a slightly warmer grey, like bookcloth." },
  { id: "stone", name: "F6, Stone", idea: "A deeper warm grey with the grain, so the white rims around the badges stand out more." },
  { id: "well", name: "F7, Pressed Well", idea: "The live board pressed into the page: a soft inner shade along the top edge." },
];

/** W4 lighter, then with the provider logos pressed in like their names. */
const FELT: { id: string; texture: BoardTexture; logos: BadgeLogos; press?: BadgePress; name: string; idea: string }[] = [
  { id: "pressFine", texture: "wFeltLight", logos: "vivid", press: "fine", name: "H1, Fine Press", idea: "D1 with the light edge 0.5px below instead of 1px: one device pixel on a 2x screen." },
  { id: "pressClean", texture: "wFeltLight", logos: "vivid", press: "clean", name: "H2, Fine Press, No Outline", idea: "H1 without the faint dark edge above each logo, and the names a touch darker." },
  { id: "pressFaint", texture: "wFeltLight", logos: "vivid", press: "faint", name: "H3, Faint Press", idea: "D1's 1px offset with the light edge at about half strength." },
  { id: "pressSoft", texture: "wFeltLight", logos: "vivid", press: "soft", name: "D2, Soft Press", idea: "W4a with vivid logos. The light edge under each name and logo is blurred by 1px, and each logo has a soft hairline around it, so nothing doubles up when zoomed." },
  { id: "pressInset", texture: "wFeltLight", logos: "vivid", press: "inset", name: "D3, Cut In", idea: "The names look cut into the felt: each letter is darker along its top and lighter along its bottom, with a soft light lip under it." },
  { id: "feltLight", texture: "wFeltLight", logos: "color", name: "W4a, Light Felt Tray", idea: "W4's felt, shading, and lip on a lighter grey." },
  { id: "feltPale", texture: "wFeltPale", logos: "color", name: "W4b, Pale Felt Tray", idea: "Lighter again, close to the page's sunk grey." },
  { id: "feltVivid", texture: "wFeltLight", logos: "vivid", name: "D1, Hard Press (W4a, Vivid Pressed Logos)", idea: "Each logo at its full original color and opacity, with a 1px light edge under it and a faint dark edge above, like its name." },
  { id: "feltInk", texture: "wFeltLight", logos: "ink", name: "W4a, Pressed Logos in Grey", idea: "Each logo pressed into the felt in the same grey as its name, with the same light edge under it." },
  { id: "feltTint", texture: "wFeltLight", logos: "tint", name: "W4a, Pressed Logos in Color", idea: "Each logo keeps its colors, a little muted, with the same light edge under it as its name." },
];

/** Studies on F7: each is cut into the page, with light catching the lower lip. */
const WELLS: { id: BoardTexture; name: string; idea: string }[] = [
  { id: "wDeep", name: "W1, Deep Well", idea: "A darker grey cut deeper: a longer shade from the top and a faint shade down both sides." },
  { id: "wRouted", name: "W2, Routed Channel", idea: "A clean cut with a 2px dark step along the top edge, like a groove routed into the page." },
  { id: "wLit", name: "W3, Gallery Light", idea: "A light from above the middle of the board, falling off toward the corners." },
  { id: "wFelt", name: "W4, Felt Tray", idea: "The well lined with felt, like a jeweller's tray. Warmer and darker." },
  { id: "wPlaster", name: "W5, Plaster", idea: "Soft troweled mottling under the grain." },
  { id: "wFiber", name: "W6, Rag Paper", idea: "Short pale and dark fibers, like cotton rag paper." },
  { id: "wBrushed", name: "W7, Brushed Mat", idea: "Fine horizontal streaks, like suede mat board." },
];

function Option({ id, name, idea, children }: { id: string; name: string; idea: string; children: ReactNode }) {
  return (
    <section id={`opt-${id}`} className={s.option}>
      <p className={s.cap}><b>{name}</b>{idea}</p>
      <Frame>{children}</Frame>
    </section>
  );
}

export default function CertBoardIterate() {
  const certs = boardCerts();
  const head = <SectionHead title="Certifications" />;
  return (
    <BrandRoot>
      <ChipFx />
      <div className={s.page} data-refined="" data-polish="">
        <header className={s.head}>
          <h1>Certification Board Finishes</h1>
          <p>Finishes for the board. Hover a badge for its tooltip: the title, the provider, then the dates.</p>
        </header>
        {FELT.map((f) => (
          <Option key={f.id} id={f.id} name={f.name} idea={f.idea}>
            <Row id={`cert-${f.id}`}>{head}<BadgeClusters certs={certs} look="ruled" texture={f.texture} logos={f.logos} press={f.press} /></Row>
          </Option>
        ))}
        {[...WELLS, ...FINISHES].map((f) => (
          <Option key={f.id} id={`finish-${f.id}`} name={f.name} idea={f.idea}>
            <Row id={`cert-finish-${f.id}`}>{head}<BadgeClusters certs={certs} look="ruled" texture={f.id} /></Row>
          </Option>
        ))}
      </div>
    </BrandRoot>
  );
}
