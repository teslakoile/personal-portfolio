import type { Metadata } from "next";
import { fontVars } from "../../../fonts";
import { featureEnabled } from "../../../flags";
import { SitePage } from "../../../_brand/SitePage";
import { WithAvatar } from "../avatar";
import { OPTIONS, optionOf, RecSection } from "../options";
import s from "../recs.module.css";

export const metadata: Metadata = {
  title: "Recommendations on the Home Page | Kyle Naranjo",
  robots: { index: false, follow: false },
};

/** The landing page as shipped (app/page.tsx) with one option from
    /samples/recommendations after Recognition, picked with ?v=. */
export default async function RecommendationsHome({ searchParams }: { searchParams: Promise<{ v?: string; avatar?: string }> }) {
  const { v, avatar } = await searchParams;
  const at = OPTIONS.indexOf(optionOf(v));
  const link = (by: number) => {
    const o = OPTIONS[(at + by + OPTIONS.length) % OPTIONS.length];
    return { href: `?v=${o.id}${avatar ? `&avatar=${encodeURIComponent(avatar)}` : ""}#recommendations`, "aria-label": `Option ${o.label}, ${o.name}` };
  };
  return (
    <div className={`${fontVars} min-h-screen w-full`}>
      <SitePage
        kyllm={featureEnabled("kyllm")}
        polish
        options={["covers"]}
        projectsEntry={{ at: "end", coral: true, scroll: true, arrows: "edges", rotate: 5000, motion: "loop" }}
        recommendations={<WithAvatar id={avatar}><RecSection id={OPTIONS[at].id} /></WithAvatar>}
      />
      {/* names the option on screen; part of the sample, not the design */}
      <nav className={s.tag} aria-label="Options">
        <a {...link(-1)}>←</a><span><b>Option {OPTIONS[at].label}</b>{OPTIONS[at].name}</span><a {...link(1)}>→</a>
      </nav>
    </div>
  );
}
