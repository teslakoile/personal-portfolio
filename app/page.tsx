import { fontVars } from "./fonts";
import Link from "next/link";
import { featureEnabled, sectionEnabled } from "./flags";
import { Recommendations } from "./_brand/sections/Recommendations";
import { isDev, shownRecs } from "./recommendations/store";
import { SitePage } from "./_brand/SitePage";

/**
 * Landing page: the redesigned CV (app/_brand/SitePage.tsx), shipped
 * 2026-10-17. Sections follow SECTION_FLAGS and KYLLM follows
 * FEATURE_FLAGS.kyllm (app/flags.ts). Since 2026-11-28 it renders with the
 * design-audit fixes and alignment pass (`polish`) and a cover on each project
 * card (`covers`), three across. Since 2026-12-06 the first six projects are a
 * scroller with side arrows and a See All Projects pill into /projects (option
 * U at /samples/projects-entry). The previous "Quiet Blueprint" landing
 * page is app/_home/HomeShell.tsx; the original text-dense homepage lives on
 * at /classic.
 */

// Person structured data for search engines, every fact mirrors the visible
// site content.
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Kyle Nathan G. Naranjo",
  alternateName: "Kyle Naranjo",
  url: "https://kylenaranjo.cv",
  jobTitle: "Data Engineer II",
  worksFor: {
    "@type": "Organization",
    name: "Thinking Machines Data Science",
    url: "https://thinkingmachin.es/",
  },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "University of the Philippines Diliman",
  },
  email: "mailto:kyle.naranjo@gmail.com",
  sameAs: [
    "https://linkedin.com/in/kyle-naranjo",
    "https://github.com/teslakoile",
  ],
  // named methods and tools that appear on the page, the terms recruiters and
  // AI search agents match on
  knowsAbout: [
    "Data Engineering",
    "Data Pipelines",
    "Data Warehousing",
    "Data Modeling",
    "Record Linkage",
    "AI Agents",
    "Agentic AI",
    "RAG",
    "Document Intelligence",
    "MLOps",
    "Databricks",
    "Snowflake",
    "PySpark",
    "dbt",
    "Airflow",
    "OpenAI API",
    "FastAPI",
    "Terraform",
    "Kubernetes",
  ],
};

// WebSite structured data so Google can show "Kyle Naranjo" as the site name
// above the title instead of the bare domain.
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Kyle Naranjo",
  alternateName: ["Kyle Nathan G. Naranjo", "kylenaranjo.cv"],
  url: "https://kylenaranjo.cv",
};

export default async function Home() {
  // off, or with nothing published, the section leaves the page and the rail;
  // `next dev` keeps it, with the way into its editor
  const recs = sectionEnabled("recommendations") ? await shownRecs() : [];
  const recommendations = recs.length || isDev
    ? <Recommendations recs={recs} note={isDev ? <Link href="/recommendations/edit">Edit Recommendations</Link> : undefined} />
    : undefined;
  return (
    <div className={`${fontVars} min-h-screen w-full`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <SitePage kyllm={featureEnabled("kyllm")} polish options={["covers"]} projectsEntry={{ at: "end", coral: true, scroll: true, arrows: "edges", rotate: 5000, motion: "loop" }} recommendations={recommendations} />
    </div>
  );
}
