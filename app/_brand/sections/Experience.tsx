import { Row, SectionHead } from "../kit";
import { ExperienceRoles } from "./ExperienceRoles";
import { ExperienceTrace } from "./ExperienceTrace";
import { buildRoles, today as now } from "./experienceData";

/**
 * Experience: the career timeline drawn like KYLLM's step trace
 * (ExperienceTrace: year labels, a playhead that draws the bars once it scrolls
 * into view, then one sheen across them), then a drawer per role
 * (ExperienceRoles). A bar opens its role's drawer. The current role starts open.
 * Roles and dates are read from sampleContent.ts through experienceData.ts. No
 * featured case study: the engagements under the current role are listed as
 * equal rows (Kyle's call on 2026-10-05), each with the one number that
 * defines it.
 */
export function Experience({ num, initial }: { num?: string; initial?: "first" | "all" | "none" }) {
  const today = now();
  const roles = buildRoles(today);
  return (
    <Row id="experience">
      <SectionHead num={num} title="Experience" />
      <ExperienceTrace roles={roles} today={today} axis="years" play="sweep" idle="sheen" />
      <ExperienceRoles roles={roles} initial={initial} control="link" />
    </Row>
  );
}
