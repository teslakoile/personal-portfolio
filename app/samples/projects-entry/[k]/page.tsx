import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fontVars } from "../../../fonts";
import { featureEnabled } from "../../../flags";
import { SitePage } from "../../../_brand/SitePage";
import { ENTRY_OPTIONS } from "../options";

export const generateStaticParams = () => ENTRY_OPTIONS.map((o) => ({ k: o.k }));

export async function generateMetadata({ params }: { params: Promise<{ k: string }> }): Promise<Metadata> {
  const { k } = await params;
  const o = ENTRY_OPTIONS.find((x) => x.k === k);
  return { title: o ? `Ways Into /projects, Option ${k.toUpperCase()}: ${o.name} | Kyle Naranjo` : "Kyle Naranjo" };
}

/** The landing page as shipped, with one way into /projects. */
export default async function Option({ params }: { params: Promise<{ k: string }> }) {
  const { k } = await params;
  const o = ENTRY_OPTIONS.find((x) => x.k === k);
  if (!o) notFound();
  return (
    <div className={`${fontVars} min-h-screen w-full`}>
      <SitePage kyllm={featureEnabled("kyllm")} polish options={["covers"]} projectsEntry={o.entry} />
    </div>
  );
}
