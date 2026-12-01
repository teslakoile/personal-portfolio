import s from "./embeds.module.css";

/** What a chart or diagram block shows in place of a spec that fails its check. */
export function FigureErrors({ what, errors }: { what: "chart" | "diagram"; errors: string[] }) {
  return (
    <div className={s.figureErrors} role="alert">
      <p>This {what} cannot be drawn yet:</p>
      <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
    </div>
  );
}
