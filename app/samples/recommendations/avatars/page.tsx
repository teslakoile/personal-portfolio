import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandRoot } from "../../../_brand/kit";
import { PEOPLE, STYLES } from "../avatars";
import s from "./avatars.module.css";

export const metadata: Metadata = {
  title: "Default Avatar Options | Kyle Naranjo",
  robots: { index: false, follow: false },
};

/** The default portraits in each style, at the sizes the layouts draw them.
    Nothing here ships. */
export default function DefaultAvatars() {
  return (
    <BrandRoot>
      <div className={s.page}>
        {STYLES.map((look) => (
          <section key={look.id} id={look.id} className={s.style}>
            <h2>{look.name}</h2>
            <p>{look.idea} <Link href={`/samples/recommendations?avatar=${look.id}`}>See It in the Layouts</Link></p>
            <div className={s.row}>
              {PEOPLE.map((c) => (
                <figure key={c.id}>
                  {[280, 104, 48].map((w) => (
                    <span key={w} className={s.tile} style={{ width: w, height: w === 280 ? 320 : w }}>
                      <Image src={`/recs/${c.id}-${look.id}.webp`} alt="" fill sizes={`${w * 2}px`} />
                    </span>
                  ))}
                  <figcaption>{c.name}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </div>
    </BrandRoot>
  );
}
