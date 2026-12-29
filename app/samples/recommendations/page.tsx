import type { Metadata } from "next";
import { BrandRoot, Frame } from "../../_brand/kit";
import { ChipFx } from "../../_brand/ChipFx";
import { Cursor } from "../../_brand/Cursor";
import { MotionRoot } from "../../_brand/MotionRoot";
import { UiSound } from "../../_brand/UiSound";
import { WithAvatar } from "./avatar";
import { OPTIONS, RecSection } from "./options";
import s from "./recs.module.css";

/**
 * Recommendations in the current site style, on placeholder text (data.ts).
 * The page shows every option, the picked one (B) first, then newest round first, each under a label that
 * stays in view while it is on screen. ?round=3 shows I to K, ?round=2 E to H,
 * ?round=1 A to D, ?only=i one alone, and /samples/recommendations/home?v=i one in
 * place on the landing page. ?avatar=paper draws the default portraits in cut paper, and /avatars shows them. Nothing
 * here ships.
 */
export const metadata: Metadata = {
  title: "Recommendations Options | Kyle Naranjo",
  robots: { index: false, follow: false },
};

export default async function RecommendationsOptions({ searchParams }: { searchParams: Promise<{ only?: string; round?: string; avatar?: string }> }) {
  const { only, round, avatar } = await searchParams;
  const shown = OPTIONS.filter((o) => (only ? o.id === only : !round || String(o.round) === round));
  return (
    <BrandRoot>
      <MotionRoot>
        <Cursor />
        <ChipFx />
        <UiSound />
        <WithAvatar id={avatar}>
          <div className={s.page} data-refined="" data-polish="">
            {shown.length > 1 ? (
              <nav className={s.jump} aria-label="Options">
                {shown.map((o) => <a key={o.id} href={`#opt-${o.id}`}><b>{o.label}</b>{o.name}</a>)}
              </nav>
            ) : null}
            {shown.map((o) => (
              <section key={o.id} id={`opt-${o.id}`} className={s.option}>
                <header className={s.cap}><b>Option {o.label}</b><h2>{o.name}</h2><p>{o.idea}</p></header>
                <Frame><RecSection id={o.id} anchor={`recommendations-${o.id}`} /></Frame>
              </section>
            ))}
          </div>
        </WithAvatar>
      </MotionRoot>
    </BrandRoot>
  );
}
