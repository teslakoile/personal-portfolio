import type { Metadata } from "next";
import { Row } from "../../../_brand/kit";
import { Closing, PageHead, PROJECTS, Shell } from "../../../projects/parts";
import { Explorer } from "./Explorer";

export const metadata: Metadata = { title: "Projects, Option B: Index and Preview | Kyle Naranjo" };

/** Option B, index and preview: a ruled list of every project on the left
    and a sticky panel on the right with the cover and the engineering. */
export default function OptionB() {
  return (
    <Shell label={`${PROJECTS.length} projects`}>
      <PageHead />
      <Row><Explorer /></Row>
      <Closing />
    </Shell>
  );
}
