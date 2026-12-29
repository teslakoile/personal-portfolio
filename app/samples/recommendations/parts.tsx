"use client";

import { useContext } from "react";
import Image from "next/image";
import { BrandIcon } from "../../_brand/icons";
import { AvatarLook } from "./avatar";
import type { Rec } from "./data";
import b from "../../_brand/brand.module.css";
import s from "./recs.module.css";

/** The quote with its key sentence in ink and the rest in grey, the same
    grammar as the lead paragraphs in About. A key that no longer matches the
    quote leaves the whole quote grey. */
export function Quote({ r, className }: { r: Rec; className?: string }) {
  const at = r.quote.indexOf(r.key);
  return (
    <blockquote className={`${s.quote} ${className ?? ""}`}>
      <p>
        {at < 0 ? r.quote : <>{r.quote.slice(0, at)}<b>{r.key}</b>{r.quote.slice(at + r.key.length)}</>}
      </p>
    </blockquote>
  );
}

/** The name as a link to the source on LinkedIn (the site's OrgLink look). */
export function Who({ r }: { r: Rec }) {
  return (
    <a className={`${b.orgLink} ${s.name}`} href={r.href} target="_blank" rel="noreferrer">
      {r.name}{"\u00A0"}<span className={b.orgOut} aria-hidden="true">↗</span>
    </a>
  );
}

export function Source({ r }: { r: Rec }) {
  return (
    <a className={s.source} href={r.href} target="_blank" rel="noreferrer" aria-label={`Read ${r.name}'s recommendation on LinkedIn`}>
      <BrandIcon kind="linkedin" size={14} />Read on LinkedIn
    </a>
  );
}

/** The person's photo, shown as it is, or a faceless default portrait. `size` is about
    how wide it is drawn, in px; 48 is the small square beside a name. */
export function Face({ r, size, className }: { r: Rec; size: number; className?: string }) {
  const look = useContext(AvatarLook);
  const file = r.face.kind === "photo" ? r.face.file : `${r.face.as}-${look}`;
  return (
    <span className={`${s.face} ${size === 48 ? s.small : ""} ${className ?? ""}`} aria-hidden="true">
      {/* the file is 3:2, so a tall crop draws it wider than the tile */}
      <Image src={`/recs/${file}.webp`} alt="" fill sizes={`${size * 2}px`} />
    </span>
  );
}
