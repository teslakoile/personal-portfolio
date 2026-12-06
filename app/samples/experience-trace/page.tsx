import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BrandRoot, Frame, Row, SectionHead } from "../../_brand/kit";
import { Cursor } from "../../_brand/Cursor";
import { MotionRoot } from "../../_brand/MotionRoot";
import { Experience } from "../../_brand/sections/Experience";
import { ExperienceRoles } from "../../_brand/sections/ExperienceRoles";
import { ExperienceTrace } from "../../_brand/sections/ExperienceTrace";
import { buildRoles, today as now } from "../../_brand/sections/experienceData";

/**
 * Experience timeline options drawn like KYLLM's step trace, beside the
 * live Experience section. ?only=a|b|b1|b1c|b1p|b2|current renders one option alone.
 */
export const metadata: Metadata = {
  title: "Experience Trace | Kyle Naranjo",
  robots: { index: false, follow: false },
};

function Option({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  return (
    <section id={id} style={{ marginBottom: 56 }}>
      <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--ink-2)" }}>{name}</p>
      <Frame>{children}</Frame>
    </section>
  );
}

export default async function ExperienceTraceSample({ searchParams }: { searchParams: Promise<{ only?: string }> }) {
  const { only } = await searchParams;
  const today = now();
  const roles = buildRoles(today);
  const trace = (axis: "strip" | "years", play: "none" | "sweep" | "grow" = "none", idle: "sheen" | "cascade" | "pulse" = "pulse") => (
    <Row id={`experience-${axis}-${play}-${idle}`}>
      <SectionHead title="Experience" />
      <ExperienceTrace roles={roles} today={today} axis={axis} play={play} idle={idle} />
      <ExperienceRoles roles={roles} initial="none" control={play === "sweep" ? "link" : "bar"} />
    </Row>
  );
  const show = (k: string) => !only || only === k;
  return (
    <BrandRoot>
      <MotionRoot>
        <Cursor />
        {/* the landing page's design-audit passes (SitePage `polish`) and its
            `content` container, so the roles list matches the live site */}
        <div data-refined="" data-polish="" style={{ padding: "40px 24px 80px", container: "content / inline-size" }}>
          {show("current") ? <Option id="current" name="Live: Experience Section"><Experience initial="none" /></Option> : null}
          {show("a") ? <Option id="a" name="A: Trace With Run Strip">{trace("strip")}</Option> : null}
          {show("b") ? <Option id="b" name="B: Trace With Year Rules">{trace("years")}</Option> : null}
          {show("b1") ? <Option id="b1" name="B1: Playhead Sweep, Flat Sheen">{trace("years", "sweep", "sheen")}</Option> : null}
          {show("b1c") ? <Option id="b1c" name="B1c: Playhead Sweep, Cascading Sheen">{trace("years", "sweep", "cascade")}</Option> : null}
          {show("b1p") ? <Option id="b1p" name="B1p: Playhead Sweep, Span Pulse">{trace("years", "sweep", "pulse")}</Option> : null}
          {show("b2") ? <Option id="b2" name="B2: Year Rules, Staggered Grow">{trace("years", "grow")}</Option> : null}
        </div>
      </MotionRoot>
    </BrandRoot>
  );
}
