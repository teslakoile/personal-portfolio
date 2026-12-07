"use client";

import { Tilt } from "./Tilt";
import { byIssuer, type BoardCert } from "./data";
import k from "./clusters.module.css";

/* eslint-disable @next/next/no-img-element */

/** Cluster order for two balanced rows: OpenAI and Google Cloud (7 badges),
    then Azure, Databricks, AWS, and Astronomer last (5 badges). */
const ORDER = ["OpenAI", "Google Cloud", "Microsoft Azure", "Databricks", "Amazon Web Services", "Astronomer"];

/** Order inside a provider: most senior on the left. OpenAI runs API
    Deployment, Technical, then Foundational. Google
    Cloud runs Professional, Leader, Digital Leader, and the AI/ML Pre-Sales
    partner badge last. Titles not listed keep their data order. */
const RANK = [
  "API Deployment Practitioner", "AI Technical Practitioner", "Foundational Knowledge",
  "Professional Machine Learning Engineer", "Generative AI Leader", "Cloud Digital Leader", "AI/ML Pre-Sales Technical Expert",
  "Azure AI Engineer Associate", "Azure Fundamentals",
];
const rank = (t: string) => (RANK.includes(t) ? RANK.indexOf(t) : RANK.length);

export type ClusterLook = "board" | "frame" | "open" | "felt" | "pinned" | "named" | "ruled" | "bleed" | "matte";

/** On-brand boards: square, hairline-framed, flat warm grey, no drop shadow. */
const BRAND: ClusterLook[] = ["ruled", "bleed", "matte"];

/**
 * The badges grouped by provider, with nothing printed on the board: no
 * titles, dates, or provider names. Groups read from spacing alone. Hovering
 * or focusing a badge opens the site tooltip (ChipFx, mounted by the page)
 * with the title, then the provider and validity. `board` mounts them on one
 * recessed panel, `frame` in a framed shadow box, `open` straight on the paper.
 */
/** Board finishes for the on-brand looks (/samples/cert-board/iterate). */
export type BoardTexture = "grain" | "paper" | "dots" | "grid" | "linen" | "stone" | "well"
  | "wDeep" | "wRouted" | "wLit" | "wFelt" | "wFeltLight" | "wFeltPale" | "wPlaster" | "wFiber" | "wBrushed";

/** Provider logos under each group: `color` as they are (85% opacity),
    `vivid` at full color with a pressed edge, `ink` pressed into
    the board in the label's grey, `tint` in muted color with the same light edge. */
export type BadgeLogos = "color" | "vivid" | "ink" | "tint";

/** How the provider label sits in the board: `hard` 1px light edge, `soft`
    blurred edge and a soft hairline round the logo, `inset` cut into the felt;
    `fine`, `clean`, and `faint` are thinner or fainter versions of `hard`. */
export type BadgePress = "hard" | "fine" | "clean" | "faint" | "soft" | "inset";

export function BadgeClusters({ certs, look, texture = "wFeltLight", logos = "vivid", press = "clean" }: { certs: BoardCert[]; look: ClusterLook; texture?: BoardTexture; logos?: BadgeLogos; press?: BadgePress }) {
  const groups = byIssuer(certs)
    .sort((a, b) => ORDER.indexOf(a.issuer) - ORDER.indexOf(b.issuer))
    .map((g) => ({ ...g, certs: [...g.certs].sort((a, b) => rank(a.title) - rank(b.title)) }));
  let n = 0;
  const brand = BRAND.includes(look);
  const named = look === "named" || brand;
  const baked = look === "felt" || look === "pinned" || named;
  return (
    <div className={look === "bleed" ? k.wrapBleed : k.wrap}>
      <div className={`${k.surface} ${k[look]} ${baked && !brand ? `${k.frame} ${k.textured} ${k.felt}` : ""} ${brand ? `${k.brand} ${k[`t_${texture}`] ?? ""} ${k[`logo_${logos}`] ?? ""} ${k[`press_${press}`] ?? ""}` : ""}`}>
        {look === "ruled" ? <>
          <span className={`${k.x} ${k.xtl}`} aria-hidden="true" /><span className={`${k.x} ${k.xtr}`} aria-hidden="true" />
          <span className={`${k.x} ${k.xbl}`} aria-hidden="true" /><span className={`${k.x} ${k.xbr}`} aria-hidden="true" />
        </> : null}
        {groups.map((g) => {
          const badges = (
          <div key={g.issuer} className={k.badges} role="group" aria-label={g.issuer}
            style={{ ["--cols" as string]: g.certs.length === 4 ? 2 : Math.min(g.certs.length, 3) }}>
            {g.certs.map((c) => (
              <Tilt key={c.title} style={look === "pinned" ? pinStyle(n++) : undefined} href={c.url} label={`${c.title}, ${c.issuer}, ${c.range}`} className={`${k.badge} ${c.gone ? k.gone : ""}`} max={8}
                attrs={{ "data-chip": c.title, "data-note": c.issuer, "data-chip-sub": c.dates, ...(brand ? { "data-chip-gap": "20", "data-chip-delay": "120" } : {}) }}>
                {brand
                  ? <span className={k.stack}>
                      <img src={c.layers.rest} alt="" className={k.shRest} />
                      <img src={c.layers.lift} alt="" className={k.shLift} />
                      <img src={c.layers.art} alt="" className={k.art} />
                    </span>
                  : baked
                  ? <img src={c.outlined} alt="" className={k.baked} />
                  : <img src={c.badge} alt="" className={c.badge.includes("presales") ? k.crop : undefined} />}
              </Tilt>
            ))}
          </div>
          );
          if (!named) return badges;
          return (
            <div key={g.issuer} className={k.group}>
              {badges}
              <span className={k.caseLabel} aria-hidden="true">
                <img src={`/logos/${g.logo}.svg`} alt="" />
                {brand && SHORT[g.issuer] ? <><span className={k.long}>{g.issuer}</span><span className={k.short}>{SHORT[g.issuer]}</span></> : g.issuer}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Hand-pinned: a small fixed lean and offset per badge, never random, so the
    board renders the same every time. */
const LEAN = [-4, 3, -2, 5, -3, 2, -5, 4, -1, 3, -4, 2];
const DROP = [4, -6, 2, -3, 6, -2, 3, -5, 1, 5, -4, 2];
function pinStyle(i: number) {
  return { ["--lean" as string]: `${LEAN[i % 12]}deg`, ["--drop" as string]: `${DROP[i % 12]}px` };
}

/** Display case: a felt insert with one pocket per badge, six across, each
    provider's badges side by side with its name on a strip under them. Row
    one is OpenAI, Databricks, and Azure; row two is Google Cloud, Astronomer,
    and AWS. Each provider is a subgrid, so its strip spans its own pockets. */
/** Names that do not fit one phone pocket. */
const SHORT: Record<string, string> = { "Amazon Web Services": "AWS", "Microsoft Azure": "Azure" };

const CASE_ORDER = ["OpenAI", "Databricks", "Microsoft Azure", "Google Cloud", "Astronomer", "Amazon Web Services"];

export function DisplayCase({ certs }: { certs: BoardCert[] }) {
  const groups = byIssuer(certs).sort((a, b) => CASE_ORDER.indexOf(a.issuer) - CASE_ORDER.indexOf(b.issuer));
  return (
    <div className={k.wrap}>
      <div className={`${k.frame} ${k.textured} ${k.caseGrid}`}>
        {groups.map((g) => (
          <div key={g.issuer} className={k.caseGroup} role="group" aria-label={g.issuer}
            style={{ ["--n" as string]: g.certs.length, ["--m" as string]: g.certs.length === 4 ? 2 : Math.min(g.certs.length, 3) }}>
            {g.certs.map((c) => (
              <span key={c.title} className={k.pocket}>
                <Tilt href={c.url} label={`${c.title}, ${c.issuer}, ${c.range}`} className={`${k.badge} ${c.gone ? k.gone : ""}`} max={8}
                  attrs={{ "data-chip": c.title, "data-note": c.issuer, "data-chip-sub": c.dates }}>
                  <img src={c.outlined} alt="" className={k.baked} />
                </Tilt>
              </span>
            ))}
            <span className={k.caseLabel} aria-hidden="true">
              <img src={`/logos/${g.logo}.svg`} alt="" />
              {SHORT[g.issuer] ? <><span className={k.long}>{g.issuer}</span><span className={k.short}>{SHORT[g.issuer]}</span></> : g.issuer}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
