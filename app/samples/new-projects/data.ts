import { PROJECTS, type Project } from "../../_brand/sections/projectsData";

/** The seven projects added to projectsData.ts on 2026-12-31, for comparing
    their covers with the earlier six. */
const ADDED = ["Armada", "Canopy", "Claude Code Mods", "Math Tutor", "Mise", "Vocabulary", "Speedreader"];

export const NEW_PROJECTS: Project[] = PROJECTS.filter((p) => ADDED.includes(p.name));
export const EARLIER_PROJECTS: Project[] = PROJECTS.filter((p) => !ADDED.includes(p.name));
