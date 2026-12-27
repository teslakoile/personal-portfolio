import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BrandRoot, Button, Chips, Frame, Row, SectionHead } from "../_brand/kit";
import { ChipFx } from "../_brand/ChipFx";
import { MotionRoot } from "../_brand/MotionRoot";
import { RailSound } from "../_brand/RailSound";
import { UiSound } from "../_brand/UiSound";
import { describe } from "../_brand/chipNotes";
import { LinkIcon, linkKind } from "../_brand/linkIcons";
import { CoverVideo } from "../_brand/sections/CoverVideo";
import { COVERS_REDESIGN, MOTION } from "../_brand/sections/Projects";
import type { Project } from "../_brand/sections/projectsData";
import { PROJECTS } from "../_brand/sections/projectsData";
import s from "../_brand/sections/sections.module.css";
import p from "./projects.module.css";

/**
 * Pieces of /projects, shared with its layout options at
 * /samples/projects-page. The page lists the six products from
 * projectsData.ts, never client work (Kyle, 2026-11-29), with the shipped
 * covers (COVERS_REDESIGN) in the brand kit's ruled frame.
 */

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** "app.zervo.tech" as "zervo.tech", as the landing cards label a site link. */
const host = (href: string) => new URL(href).hostname.replace(/^(app|www)\./, "");

export function TopBar({ label }: { label: string }) {
  return (
    <header className={p.topbar}>
      <div className={p.topbarInner}>
        <Link href="/" className={p.back}><span aria-hidden="true">←</span> Kyle Naranjo</Link>
        <span className={p.topMeta}>{label}</span>
        <RailSound icon />
        <Button href="mailto:kyle.naranjo@gmail.com" size="sm">Get in Touch</Button>
      </div>
    </header>
  );
}

export function PageHead({ note }: { note?: ReactNode }) {
  return (
    <Row>
      <div className={p.pageHead}>
        <SectionHead as="h1" title="Projects" note={note ?? "Products and tools I build outside client work. Each one is live, with a link to try it."} />
      </div>
    </Row>
  );
}

/** A cover tile: the shipped ground with its one UI piece, at any aspect ratio.
    With `film`, the project's cover film plays over it while it is on screen,
    as on the landing page. */
export function CoverTile({ p: proj, ratio = "16 / 10", className, film = false }: { p: Project; ratio?: string; className?: string; film?: boolean }) {
  const c = COVERS_REDESIGN[proj.name];
  const clip = film ? MOTION[proj.name] : undefined;
  if (!c) return null;
  return (
    <div
      className={`${s.projCover} ${p.cover} ${className ?? ""}`}
      role="img"
      aria-label={`${proj.name} preview`}
      style={{ "--c": c.tone, aspectRatio: ratio, backgroundImage: `url(/projects/covers/bg-${c.ground}.webp)` } as CSSProperties}
    >
      <div className={s.coverStack} style={{ "--w": c.w, "--wn": c.wn } as CSSProperties}>
        {c.pieces.flatMap((x) => [x.file, x.narrow].map((file, n) => (file ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={file} data-on={x.narrow ? (n ? "narrow" : "wide") : undefined} data-flat={x.flat === true || (x.flat === "wide" && n === 0) ? "" : undefined} src={`/projects/covers/${file}.webp`} alt="" />
        ) : null)))}
      </div>
      {clip ? <CoverVideo src={`/projects/covers/${clip}.mp4`} mode="loop" film={clip.startsWith("f-")} /> : null}
    </div>
  );
}

export function Mark({ p: proj, size = 44 }: { p: Project; size?: number }) {
  return (
    <span className={s.projMark} data-fill={proj.markFill ? "" : undefined} aria-hidden="true" style={size !== 44 ? { width: size, height: size, borderRadius: size * 0.23 } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/projects/marks/${proj.mark}`} alt="" style={size !== 44 && !proj.markFill ? { width: size * 0.68, height: size * 0.68 } : undefined} />
    </span>
  );
}

export function Links({ p: proj }: { p: Project }) {
  if (!proj.links?.length) return null;
  return (
    <div className={s.projLinks}>
      {proj.links.map((l) => (
        <a key={l.href} className={s.projLink} href={l.href} target="_blank" rel="noreferrer">
          <LinkIcon kind={linkKind(l.href)} size={14} favicon={`/projects/marks/${proj.mark}`} />
          <span>{l.label === proj.name ? host(l.href) : l.label}</span>
        </a>
      ))}
    </div>
  );
}

export function Tags({ p: proj }: { p: Project }) {
  return <ul className={s.tags}>{proj.tags.map((t) => <li key={t}>{t}</li>)}</ul>;
}

export function Stack({ p: proj }: { p: Project }) {
  return <Chips items={proj.stack} logos notes={describe(proj.stack)} />;
}

export function Closing() {
  return (
    <Row>
      <div className={p.closing}>
        <p>Have a product or data problem worth building for?</p>
        <Button href="mailto:kyle.naranjo@gmail.com">Get in Touch</Button>
      </div>
    </Row>
  );
}

/** The page: the brand root, a sticky top bar back to the landing page with
    the site's sound switch, and the ruled frame. Motion follows the visitor's
    reduced-motion setting, and UiSound gives buttons and links the site's
    hover and press sounds. */
export function Shell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <BrandRoot>
      <MotionRoot>
      <ChipFx />
      <UiSound />
      <TopBar label={label} />
      <main><Frame>{children}</Frame></main>
      </MotionRoot>
    </BrandRoot>
  );
}

export { PROJECTS };
