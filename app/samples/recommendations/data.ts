/**
 * Placeholder recommendations for comparing layouts. No quote here praises
 * Kyle and no person is named: the real entries are ported verbatim from
 * LinkedIn. The lengths follow a typical LinkedIn recommendation (20 to 110
 * words), so a layout that only works with a short quote shows it here.
 *
 *   key     the sentence set in ink, copied exactly from `quote`
 *   face    what stands for the person: their photo, or one of the default portraits
 */
import type { Person } from "./avatars";

/** A photo needs the date its subject agreed to have it on the site, so an
    entry without consent does not type-check with a photo and takes one of
    the faceless portraits in avatars.ts. Photos are in /public/recs, 1200 x 800 .webp with the head
    centred and no filter. */
export type FaceOf = { kind: "photo"; file: string; agreed: string } | { kind: "avatar"; as: Person };

export type Rec = {
  id: string;
  quote: string;
  key: string;
  name: string;
  title: string;
  relation: string;
  face: FaceOf;
  href: string;
};

const LINKEDIN = "https://www.linkedin.com/in/kyle-naranjo";

export const RECS: Rec[] = [
  {
    id: "one",
    quote:
      "This first sentence is a placeholder for how the two of us worked together. The sentence in dark ink is the one a visitor reads first. The rest of the paragraph stays in grey, and it carries the project, the problem, and what changed by the end of it. A recommendation of this length is about sixty words, which is common on LinkedIn.",
    key: "The sentence in dark ink is the one a visitor reads first.",
    // Kyle's own photo, only to test the treatment on a real face
    name: "Photo Test",
    title: "Kyle's photo, as a stand-in",
    relation: "Working relationship · Month Year",
    face: { kind: "photo", file: "kyle-test", agreed: "2026-12-27" },
    href: LINKEDIN,
  },
  {
    id: "two",
    quote: "A short recommendation can be two sentences. This one shows how the layout holds up with very little text.",
    key: "A short recommendation can be two sentences.",
    name: "Recommender Two",
    title: "Job Title, Company",
    relation: "Working relationship · Month Year",
    face: { kind: "avatar", as: "bob" },
    href: LINKEDIN,
  },
  {
    id: "three",
    quote:
      "Some people write a longer recommendation, and this placeholder stands in for one of those. It opens with the team and the project. It then describes one piece of work in detail, including the part that was difficult and the decision that settled it. The line worth remembering often sits in the middle. After that the writer usually adds what the person was like to work with day to day, how they handled a change in scope, and whether they would work together again. At around one hundred words, this is the longest entry the section needs to hold without cutting the text.",
    key: "The line worth remembering often sits in the middle.",
    name: "Recommender Three",
    title: "A Longer Job Title, Company Name",
    relation: "Working relationship · Month Year",
    face: { kind: "avatar", as: "short" },
    href: LINKEDIN,
  },
  {
    id: "four",
    quote:
      "This placeholder has a middle length of about forty words. It says what the project was and who it was for. The key line can also come last. That leaves the reader on the strongest sentence of the recommendation.",
    key: "That leaves the reader on the strongest sentence of the recommendation.",
    name: "Recommender Four",
    title: "Job Title, Company",
    relation: "Working relationship · Month Year",
    face: { kind: "avatar", as: "curly" },
    href: LINKEDIN,
  },
];

/** The rest of the quote once the key sentence is set as a headline. An
    ellipsis marks where a key was lifted out of the middle. */
export function restOf(r: Rec) {
  const at = r.quote.indexOf(r.key);
  if (at < 0) return r.quote;
  return [r.quote.slice(0, at).trim(), r.quote.slice(at + r.key.length).trim()].filter(Boolean).join(" … ");
}
