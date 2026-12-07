"use client";

import { useState } from "react";
import { Tilt } from "../../_brand/certBoard/Tilt";
import { byIssuer, type BoardCert } from "../../_brand/certBoard/data";
import s from "./board.module.css";

/* eslint-disable @next/next/no-img-element */

/** 1. Badge Wall: the twelve official badges on a sunk panel, two rows of six,
    the title and validity under each. */
export function PinBoard({ certs }: { certs: BoardCert[] }) {
  return (
    <div className={s.pinPanel}>
      {certs.map((c) => (
        <Tilt key={c.title} href={c.url} label={`${c.title}, ${c.issuer}`} className={`${s.pin} ${c.gone ? s.gone : ""}`} max={6}>
          <img src={c.badge} alt="" className={`${s.pinBadge} ${c.badge.includes("presales") ? s.crop : ""}`} />
          <span className={s.pinTitle}>{c.title}<span className={s.out} aria-hidden="true">{" "}↗</span></span>
          <span className={s.pinDate}>{c.status}</span>
        </Tilt>
      ))}
    </div>
  );
}

/** 2. Plaque Wall: one plaque per credential, the official badge in a well above the text. */
export function PlaqueWall({ certs }: { certs: BoardCert[] }) {
  return (
    <div className={s.plaqueGrid}>
      {certs.map((c) => (
        <Tilt key={c.title} href={c.url} label={`${c.title}, ${c.issuer}`} className={`${s.plaque} ${c.gone ? s.gone : ""}`} max={5}>
          <span className={s.plaqueArrow} aria-hidden="true">↗</span>
          <span className={s.well}><img src={c.badge} alt="" className={c.badge.includes("presales") ? s.crop : undefined} /></span>
          <span className={s.plaqueText}>
            <span className={s.plaqueTitle}>{c.title}</span>
            <span className={s.plaqueIssuer}>{c.issuer}</span>
            <span className={s.plaqueDate}>{c.range}{c.gone ? <span className={s.tag}>Expired</span> : null}</span>
          </span>
        </Tilt>
      ))}
    </div>
  );
}

/** 3. Issuer Shelves: the shipped issuer cells, each holding its badges side
    by side; hover or focus names one beneath. */
export function IssuerShelves({ certs }: { certs: BoardCert[] }) {
  return (
    <div className={s.shelfWrap}>
      <div className={s.shelfGrid}>
        {byIssuer(certs).map((g) => <Shelf key={g.issuer} {...g} />)}
      </div>
    </div>
  );
}

function Shelf({ issuer, logo, certs }: { issuer: string; logo: string; certs: BoardCert[] }) {
  const [on, setOn] = useState(certs[0].title);
  const cur = certs.find((c) => c.title === on) ?? certs[0];
  return (
    <div className={s.shelfCell}>
      <div className={s.shelfHead}>
        <img src={`/logos/${logo}.svg`} alt="" />
        <span>{issuer}</span>
        <small>{certs.length === 1 ? "1 credential" : `${certs.length} credentials`}</small>
      </div>
      <div className={s.shelf}>
        {certs.map((c) => (
          <a key={c.title} href={c.url} target="_blank" rel="noreferrer" aria-label={`${c.title}, ${c.range}`}
            className={`${s.medal} ${c.title === cur.title ? s.medalOn : ""} ${c.gone ? s.gone : ""}`}
            onPointerEnter={() => setOn(c.title)} onFocus={() => setOn(c.title)}>
            <img src={c.badge} alt="" className={c.badge.includes("presales") ? s.crop : undefined} />
          </a>
        ))}
      </div>
      <div className={s.caption}>
        <span>{cur.title}</span>
        <small>{cur.range}</small>
      </div>
    </div>
  );
}

/** Hand-placed sticker positions on the sheet: left %, top px, angle. */
const SPOTS: [number, number, number][] = [
  [0, 18, -6], [16.5, 0, 4], [33, 26, -3], [50, 4, 7], [66.5, 22, -4], [83, 2, 3],
  [3, 196, 5], [19.5, 214, -5], [36, 190, 2], [52.5, 210, -7], [69, 186, 4], [85, 206, -2],
];

/** 4. Sticker Sheet: the official badges as die-cut stickers at slight angles;
    hover straightens one and names it. */
export function StickerSheet({ certs }: { certs: BoardCert[] }) {
  return (
    <div className={s.sheet}>
      {certs.map((c, i) => {
        const [left, top, rot] = SPOTS[i % SPOTS.length];
        return (
          <a key={c.title} href={c.url} target="_blank" rel="noreferrer"
            aria-label={`${c.title}, ${c.issuer}, ${c.range}`}
            className={`${s.sticker} ${c.gone ? s.gone : ""}`}
            style={{ left: `${left}%`, top, ["--rot" as string]: `${rot}deg` }}>
            <img src={c.badge} alt="" className={c.badge.includes("presales") ? s.cropSticker : undefined} />
            <span className={s.stickerLabel}>{c.title}<small>{c.status}</small></span>
          </a>
        );
      })}
    </div>
  );
}
