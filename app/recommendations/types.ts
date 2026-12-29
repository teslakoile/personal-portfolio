/**
 * The recommendations' shape, shared by the landing page, the dev-only editor
 * at /recommendations/edit, and the samples. Every entry is in
 * content/recommendations.json, in the order the page shows them.
 */

/** The default portraits, for anyone whose photo is not on the site: four
    people with hair and clothes and a blank face, in the page's warm greys.
    Files are /public/recs/<id>-paint.webp, 1200 x 800 with the head centred. */
export const PEOPLE = [
  { id: "short", name: "Short Hair" },
  { id: "bob", name: "Chin-Length Hair" },
  { id: "curly", name: "Curly Hair" },
  { id: "bun", name: "Tied-Back Hair" },
] as const;
export type Person = (typeof PEOPLE)[number]["id"];

export type Rec = {
  id: string;
  /** draft shows under `next dev` only */
  status: "draft" | "published";
  /** the person's words, copied exactly */
  quote: string;
  /** the part of `quote` set in dark ink, copied exactly from it */
  key: string;
  name: string;
  /** job title and company */
  title: string;
  /** where the original is, such as LinkedIn; empty for a testimonial with no page */
  href: string;
  /** the default portrait, used unless there is a photo they agreed to */
  avatar: Person;
  photo: string | null;
  /** the date they agreed to have the photo here; without it the photo never shows */
  photoAgreed: string | null;
};

/** The image that stands for the person. */
export const faceOf = (r: Pick<Rec, "avatar" | "photo" | "photoAgreed">): string =>
  r.photo && r.photoAgreed ? r.photo : `/recs/${r.avatar}-paint.webp`;

/** A web link, or null. A link typed without its scheme gets https. */
export function linkOf(href: string): string | null {
  const h = href.trim();
  if (!h) return null;
  if (/^https?:\/\//i.test(h)) return h;
  return /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(h) ? `https://${h}` : null;
}

export const canPublish = (r: Rec): boolean => r.quote.trim() !== "" && r.name.trim() !== "";
