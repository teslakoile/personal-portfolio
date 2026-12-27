import type { Project } from "../../_brand/sections/projectsData";

/** Draft entries for the projects not yet on the site (2026-12-15). Only
    `name` drives the cover (COVERS_REDESIGN is keyed by it); the card copy
    is written once Kyle approves the covers. Math Tutor and Claude Code Mods
    have no logo of their own yet. */
const draft = (name: string, mark: string): Project => ({ name, mark, tags: [], about: "", tech: "", stack: [] });

export const NEW_PROJECTS: Project[] = [
  draft("Armada", "armada.png"),
  draft("Canopy", "canopy.png"),
  draft("Claude Code Mods", ""),
  draft("Math Tutor", ""),
  draft("Mise", "mise.png"),
  draft("Speedreader", "speedreader.png"),
  draft("Vocabulary", "vocabulary.png"),
];
