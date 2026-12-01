import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Row } from "../_brand/kit";
import { sectionEnabled } from "../flags";
import { Gallery } from "./Gallery";
import { Closing, PageHead, PROJECTS, Shell } from "./parts";

export const metadata: Metadata = {
  title: "Projects | Kyle Naranjo",
  description:
    "Products Kyle Naranjo builds and runs: hospital software, a spa operations app, a gift-list app with an MCP server, a Chrome extension, a game, and a CLI.",
  alternates: { canonical: "/projects" },
  openGraph: {
    title: "Projects | Kyle Naranjo",
    description: "Products and tools Kyle Naranjo builds outside client work, each one live with a link to try it.",
    url: "/projects",
    type: "website",
  },
};

/**
 * /projects, the filtered gallery (option C of /samples/projects-page, picked
 * by Kyle on 2026-11-29). It lists the products from projectsData.ts, the
 * same six as the landing page, and never client work: the landing page's
 * Experience section covers that. Each card shows the wide cover, two across.
 */
export default function ProjectsPage() {
  // rides the projects section flag with the landing section
  if (!sectionEnabled("projects")) notFound();
  return (
    <Shell label={`${PROJECTS.length} projects`}>
      <PageHead />
      <Row><Gallery /></Row>
      <Closing />
    </Shell>
  );
}
