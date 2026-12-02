import type { Metadata } from "next";
import Link from "next/link";
import s from "./share.module.css";

/**
 * /samples/share-card: options for the home share card (app/_og/homeCard.tsx)
 * at full size and at the 552 px a LinkedIn feed shows, plus the 404 options.
 */
export const metadata: Metadata = { title: "Share Card and 404 | Samples", robots: { index: false, follow: false } };

const CARDS = [
  { id: "current", name: "Current", note: "The card that ships today." },
  { id: "u", name: "U, Underlined Link with Arrow", note: "Ships. R with the coral up-right arrow after the address." },
  { id: "r", name: "R, Underlined Link", note: "The square photo from Q, the address over a solid coral underline, link and headline centred." },
  { id: "s", name: "S, Anchored", note: "As R, with the link at the top margin and the headline on the bottom margin." },
  { id: "t", name: "T, Lead-in", note: "As R, with \"I build\" as a smaller lead-in and the three things one per line." },
  { id: "p", name: "P, Address", note: "Favicon and a coral-underlined address over the headline, the photo as a rounded tile." },
  { id: "q", name: "Q, Address Pill", note: "The address as a white pill with the favicon, the photo to the right edge." },
  { id: "f", name: "F, Ask", note: "Name, the headline, and the Ask KYLLM bar beside the ruled photo cell." },
  { id: "g", name: "G, Companion", note: "Name and the headline, with KYLLM seated on the corner of the photo cell." },
  { id: "h", name: "H, Inline", note: "The headline set large across the card, with the photo and KYLLM set into the lines." },
  { id: "i", name: "I, Chat", note: "A KYLLM exchange beside the photo cell; the answer is the tagline." },
  { id: "j", name: "J, Centred", note: "A round portrait with KYLLM beside it, name and headline centred in the ruled frame." },
  { id: "k", name: "K, Name First", note: "A large name, the headline under it, a tall photo, and KYLLM inviting a question." },
  { id: "l", name: "L, Duo", note: "No headline. The photo and KYLLM in two ruled cells, with the name and domain." },
  { id: "m", name: "M, Starters", note: "No headline. The name, then KYLLM with three starter questions from the Ask panel." },
  { id: "n", name: "N, Poster", note: "No headline. The name in two large lines, the photo to the edge, KYLLM on the seam." },
  { id: "o", name: "O, Badge", note: "No headline. A round portrait with KYLLM, the name and domain centred." },
];

const PAGES = [
  { id: "centre", name: "Quiet Centre", note: "Mascot, one line, and two buttons." },
  { id: "rows", name: "Site Map Rows", note: "A large 404 and a ruled list of every page." },
];

export default function ShareCardSamples() {
  return (
    <main className={s.root}>
      <h1>Share Card and 404</h1>
      <p className={s.lede}>Each card at full size, then as a LinkedIn feed preview at 552 px.</p>
      <h2>Home Share Card</h2>
      {CARDS.map((c) => (
        <section key={c.id} className={s.option}>
          <h3>{c.name}</h3>
          <p>{c.note}</p>
          <div className={s.pair}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={s.full} src={`/samples/share-card/img/${c.id}`} alt="" width={1200} height={630} />
            <figure className={s.feed}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/samples/share-card/img/${c.id}`} alt="" width={552} height={289} />
              <figcaption>
                <b>Kyle Naranjo | Data, AI/ML, and Software Engineering</b>
                <span>kylenaranjo.cv</span>
              </figcaption>
            </figure>
          </div>
        </section>
      ))}
      <h2>404 Page</h2>
      <div className={s.pages}>
        {PAGES.map((p) => (
          <section key={p.id} className={s.option}>
            <h3>
              <Link href={`/samples/not-found/${p.id}`}>{p.name}</Link>
            </h3>
            <p>{p.note}</p>
            <iframe className={s.frame} src={`/samples/not-found/${p.id}`} title={p.name} />
          </section>
        ))}
      </div>
    </main>
  );
}
