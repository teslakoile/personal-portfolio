import type { ReactNode } from "react";
import { Row, SectionHead } from "../../_brand/kit";
import { SpeakerIndex } from "./SpeakerIndex";
import { PortraitCells, QuoteCells } from "./Cells";
import { LetterStack } from "./LetterStack";
import { Feature } from "./Feature";
import { PortraitRow } from "./PortraitRow";
import { KeyLines } from "./KeyLines";
import { PortraitCards } from "./PortraitCards";
import { LeadAndList, NO_PHOTOS, Rows } from "./round3";

/** Every option the round tried and kept, the picked one (B) first. There is no J: it was dropped. */
export const OPTIONS: { id: string; label: string; round: 1 | 2 | 3; name: string; idea: string; node: ReactNode }[] = [
  { id: "b", label: "B", round: 1, name: "Quote Cells", idea: "Three quotes across. The arrows and the autoscroll match Projects.", node: <QuoteCells /> },
  { id: "i", label: "I", round: 3, name: "Lead and List", idea: "One recommendation leads with a photo. The others run down the second column.", node: <LeadAndList /> },
  { id: "n", label: "I2", round: 3, name: "Lead and List, No Photos", idea: "The same layout when nobody has agreed to a photo.", node: <LeadAndList recs={NO_PHOTOS} /> },
  { id: "k", label: "K", round: 3, name: "Rows", idea: "One row per person: who they are, what they wrote, and how they know Kyle.", node: <Rows /> },
  { id: "e", label: "E", round: 2, name: "Feature", idea: "The key sentence as a headline beside a large portrait, with the people in a row below.", node: <Feature /> },
  { id: "f", label: "F", round: 2, name: "Portrait Row", idea: "A full-width band of portraits. The open one widens to show its recommendation.", node: <PortraitRow /> },
  { id: "g", label: "G", round: 2, name: "Key Lines", idea: "One row per person, led by the key sentence. A row opens like a role in Experience.", node: <KeyLines /> },
  { id: "h", label: "H", round: 2, name: "Portrait Cards", idea: "The Projects scroller, with a wide portrait as each card's cover.", node: <PortraitCards /> },
  { id: "a", label: "A", round: 1, name: "Speaker Index", idea: "One quote at reading size, and a ruled list of people that switches it.", node: <SpeakerIndex /> },
  { id: "c", label: "C", round: 1, name: "Portrait Cells", idea: "Two by two, each portrait beside its quote.", node: <PortraitCells /> },
  { id: "d", label: "D", round: 1, name: "Letter Stack", idea: "Each recommendation is a sheet. The arrows move the top sheet under the stack.", node: <LetterStack /> },
];

export const optionOf = (id?: string) => OPTIONS.find((x) => x.id === id) ?? OPTIONS[0];

export function RecSection({ id, anchor = "recommendations" }: { id: string; anchor?: string }) {
  const o = optionOf(id);
  return <Row id={anchor}><SectionHead title="Recommendations" />{o.node}</Row>;
}
