export { PEOPLE, type Person } from "../../recommendations/types";

/** The first is the one the layouts use unless ?avatar= names another. */
export const STYLES = [
  { id: "paint", name: "Painted", idea: "Soft light and shade, closest to a photo." },
  { id: "paper", name: "Cut Paper", idea: "Flat layers with a thin shadow between them." },
] as const;
export type AvatarStyle = (typeof STYLES)[number]["id"];
