import type { Metadata } from "next";
import { Fragment } from "react";
import { BrandRoot } from "../../_brand/kit";
import { ANSWERS } from "./answers";
import { CANDIDATES } from "./candidates";
import v from "./voice.module.css";

export const metadata: Metadata = { title: "KYLLM Voice | Samples", robots: { index: false, follow: false } };

/**
 * /samples/kyllm-voice: options for KYLLM's starter questions, and its tone in
 * three versions of the prompt's voice line, each shown with real answers from
 * the local eval.
 */

const STARTERS = [
  { name: "A. Current", note: "What the chat and the hero bar show now, picked 2026-12-06 from the candidates above.", qs: ["Who is Kyle and what does he do?", "Can you give me a quick summary of Kyle's experience?", "What tools and languages does he use most?"] },
  { name: "B. Previous", note: "Shipped until 2026-12-05; the hero bar also typed \"How does the MCP server work?\".", qs: ["Tell me more about Kyle", "What has he built with AI agents?", "Which talks has he given?"] },
  { name: "C. Side Work", note: "Leads with his own projects and community work.", qs: ["What does Kyle do?", "What are his side projects?", "Has he given any talks?"] },
  { name: "D. Shortest", note: "Three to four words each.", qs: ["Who is Kyle?", "What has he built?", "How can I reach him?"] },
];

const TONES = [
  { key: "formal", name: "1. Current: Slightly Formal", line: "Write in a straightforward, slightly formal voice.", score: "27/30" },
  { key: "friendly", name: "2. Friendly Colleague", line: "Warm, plain, relaxed; contractions and everyday words; answer first.", score: "26/30" },
  { key: "kyle", name: "3. Your Voice", line: "Casual and direct, like a quick reply to a friend; answer first, no corporate words.", score: "27/30" },
] as const;

/** An answer with its [n] citations drawn as the chat's small number chips. */
const Answer = ({ text }: { text: string }) => (
  <p className={v.answer}>
    {text.split(/(\[\d+\])/).map((part, i) => (/^\[\d+\]$/.test(part) ? <span key={i} className={v.cite}>{part.slice(1, -1)}</span> : <Fragment key={i}>{part}</Fragment>))}
  </p>
);

export default function Page() {
  return (
    <BrandRoot className={v.page}>
      <div className={v.wrap}>
        <h1 className={v.title}>KYLLM Starters and Voice</h1>

        <h2 className={v.h2}>Starter Candidates</h2>
        <p className={v.lede}>20 questions, phrased the way visitors type into a chat box and grouped by who would ask them, each with KYLLM&apos;s real answer from one local eval run. Pass means the answer met every style and fact check.</p>
        {CANDIDATES.map((g) => (
          <section key={g.who}>
            <h3 className={v.group}>{g.who}</h3>
            <div className={v.cands}>
              {g.items.map((c) => (
                <article key={c.n} className={v.card}>
                  <div className={v.candHead}>
                    <span className={v.num}>{c.n}</span>
                    <span className={v.pill}>{c.q}<span aria-hidden="true">→</span></span>
                  </div>
                  <p className={v.meta}>
                    <span data-ok={c.pass ? "" : undefined} className={v.status}>{c.pass ? "Pass" : "Fail"}</span>
                    {c.block !== "none" ? ` · Draws a ${c.block}` : ""}
                  </p>
                  {c.note ? <p className={v.note}>{c.note}</p> : null}
                  <Answer text={c.answer} />
                </article>
              ))}
            </div>
          </section>
        ))}

        <h2 className={v.h2}>Starter Questions</h2>
        <p className={v.lede}>The three questions under an empty chat. The hero bar that types example questions would use the same set.</p>
        <div className={v.starters}>
          {STARTERS.map((s) => (
            <section key={s.name} className={v.card}>
              <h3 className={v.name}>{s.name}</h3>
              <p className={v.note}>{s.note}</p>
              <div className={v.pills}>{s.qs.map((q) => <span key={q} className={v.pill}>{q}<span aria-hidden="true">→</span></span>)}</div>
            </section>
          ))}
        </div>

        <h2 className={v.h2}>Tone</h2>
        <p className={v.lede}>Each column is the same prompt with a different voice line, asked the same six questions on local Claude Code. The score is how many of the 30 eval questions passed every check.</p>
        <div className={v.tones}>
          {TONES.map((t) => (
            <div key={t.key} className={v.toneHead}>
              <h3 className={v.name}>{t.name}</h3>
              <p className={v.note}>{t.line} Eval: {t.score}.</p>
            </div>
          ))}
          {ANSWERS.map((a) => (
            <Fragment key={a.id}>
              <div className={v.q}>{a.q}</div>
              {TONES.map((t) => <div key={t.key} className={v.cell}><Answer text={a.answers[t.key]} /></div>)}
            </Fragment>
          ))}
        </div>
      </div>
    </BrandRoot>
  );
}
