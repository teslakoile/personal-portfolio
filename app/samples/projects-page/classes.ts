import o from "./page.module.css";
import q from "../../projects/projects.module.css";

/** The shipped /projects classes and these options' own, joined per name, so a
    class both stylesheets define (such as .idx) gets the rules of both. */
export const classes: Record<string, string> = Object.fromEntries(
  [...new Set([...Object.keys(q), ...Object.keys(o)])].map((k) => [k, [q[k], o[k]].filter(Boolean).join(" ")]),
);
