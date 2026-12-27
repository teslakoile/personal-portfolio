import type { ReactNode } from "react";
import { Download, Mail, Send } from "lucide-react";
import { sample } from "../../samples/sampleContent";
import { CONTACT_KIND } from "../../samples/quiet/helpers";
import { BrandIcon } from "../icons";
import { Button, Metric, Row, run } from "../kit";
import b from "../brand.module.css";
import s from "./sections.module.css";

/**
 * Hero, from the "Portfolio Redesign" canvas: headline with one coral phrase,
 * two actions, contact links, the photo bleeding off the right edge, then a
 * strip of the bank pipeline's real metrics and the tools band. The KYLLM chat
 * hero (design-explorations 17-kyllm-hero-final.png) belongs to another
 * session, so this stays the canvas version until that ships.
 */

const TOOLS = ["databricks", "snowflake", "bigquery", "airflow", "kubernetes", "terraform"] as const;
const TOOL_NAME: Record<(typeof TOOLS)[number], string> = {
  databricks: "Databricks", snowflake: "Snowflake", bigquery: "BigQuery",
  airflow: "Airflow", kubernetes: "Kubernetes", terraform: "Terraform",
};

/**
 * `portrait` replaces the photo in the right cell. `aligned` lays the
 * hero on the strip's columns (200px, then halves of the rest), so the
 * photo's left rule lands on the rule the metrics strip and the tools band
 * share. `extra` goes under the contact links; `strip` replaces the Single
 * Customer View metrics row; `tools` replaces the tools band.
 */
export function Hero({ portrait, aligned, extra, strip, tools }: { portrait?: ReactNode; aligned?: boolean; extra?: ReactNode; strip?: ReactNode; tools?: ReactNode } = {}) {
  return (
    <>
      <Row>
        <div className={aligned ? `${s.hero} ${s.heroAligned}` : s.hero}>
          <div className={s.heroCopy}>
            <div className={s.heroTitleBox}>
              <h1 className={`${b.h1} ${s.heroTitle}`}>
                I engineer <br /><span className={b.accent}>data + AI</span> platforms <br />and applications
              </h1>
            </div>
            <p className={`${b.sub} ${s.heroSub}`}>{sample.hero.subhead}</p>
            <div className={s.heroCta}>
              <Button href={sample.hero.primaryCta.href} contact><Send size={16} strokeWidth={2} aria-hidden="true" />Get in Touch</Button>
              <Button variant="secondary" href={sample.cvUrl} download><Download size={16} strokeWidth={2} aria-hidden="true" />Download CV</Button>
            </div>
            <div className={`${b.contact} ${s.heroLinks}`}>
              {sample.contacts.map((c) => {
                const kind = CONTACT_KIND[c.label] ?? "email";
                return (
                <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" data-kind={kind}>
                  {kind === "email" ? <Mail size={15} strokeWidth={1.7} aria-hidden="true" /> : <BrandIcon kind={kind} />}
                  {c.label === "Email" ? c.value : c.label}
                </a>
                );
              })}
            </div>
            {extra}
          </div>
          <div className={s.heroPortrait}>
            {portrait ?? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src="/hero/portrait-hero-clear.webp" alt="Kyle Naranjo at the Golden Gate Bridge" width={1500} height={1772} />
            )}
          </div>
        </div>
      </Row>
      <Row>
        {strip ?? (
          <div className={s.strip}>
            <div className={s.stripLabel}>
              <span className={b.label}>Single Customer View</span>
              <b>Major Philippine bank, daily pipeline</b>
            </div>
            <Metric value={<>15M<i>→</i>7M</>} blocks={[run(15, "raw"), run(7, "b2")]} caption="records consolidated to unique customer keys" />
            <Metric value="748,000" caption="candidate duplicate pairs that exact matching missed, found with Splink" />
            <Metric
              value=">99.9%"
              blocks={[[{ c: "b1" }, { c: "b2" }, { c: "b3" }, { c: "b4" }, { c: "raw" }]]}
              caption="accuracy across five confidence tiers"
            />
            <Metric value={<>4h<i>→</i>&lt;1h</>} blocks={[run(17, "raw", 0.45), run(4, "b1", 0.4)]} caption="pipeline runtime, one block per 15 minutes" />
          </div>
        )}
      </Row>
      <Row>
        {tools ?? (
          <div className={s.tools}>
            <div>Tools I Work With</div>
            {TOOLS.map((t) => (
              <div key={t}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/logos/${t}.svg`} alt="" />
                {TOOL_NAME[t]}
              </div>
            ))}
          </div>
        )}
      </Row>
    </>
  );
}
