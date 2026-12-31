"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { click, popClose } from "../_home/sound";
import { playLoad } from "./loaderSounds";
import b from "../_brand/brand.module.css";
import p from "./projects.module.css";
import { Loader } from "./Loader";
import { CoverTile, Links, PROJECTS, Stack, Tags } from "./parts";

type P = (typeof PROJECTS)[number];

/* Filters drawn from the projects' own data: their tags and their links. */
const FILTERS: { label: string; test: (x: P) => boolean }[] = [
  { label: "AI", test: (x) => x.tags.some((t) => /\bAI\b|MCP|LLM|RAG|Agents/.test(t)) },
  { label: "Product", test: (x) => x.tags.includes("Product") },
  { label: "Chrome Extension", test: (x) => x.tags.includes("Chrome Extension") },
  { label: "Open Source", test: (x) => !!x.links?.some((l) => l.href.includes("github.com")) },
];

/* "Featured" is the order in projectsData.ts. A "Newest" order needs a year
   per project, which the data leaves out on purpose. */
const SORTS = {
  featured: { label: "Featured", sort: (a: P[]) => a },
  az: { label: "Name A to Z", sort: (a: P[]) => [...a].sort((x, y) => x.name.localeCompare(y.name)) },
  za: { label: "Name Z to A", sort: (a: P[]) => [...a].sort((x, y) => y.name.localeCompare(x.name)) },
} as const;
type SortKey = keyof typeof SORTS;

const text = (x: P) => [x.name, x.about, x.tech, ...x.tags, ...x.stack].join(" ").toLowerCase();
const matches = (x: P, q: string) => q.split(/\s+/).filter(Boolean).every((w) => text(x).includes(w));

/** Marks each search word inside `s`. */
function hl(s: string, q: string): ReactNode {
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return s;
  const re = new RegExp(`(${words.join("|")})`, "gi");
  return s.split(re).map((part, i) => (i % 2 ? <mark key={i} className={p.hit}>{part}</mark> : <Fragment key={i}>{part}</Fragment>));
}

/* Motion. A card arrives in parts: the cover wipes open from the top while
   its picture settles from 103% to full size, then the name, links, tags,
   text, and stack rise 10 px one after another, 55 ms apart. The right
   column starts 90 ms after the left, so a row reads left to right. Exits
   are faster than entrances. Cards that stay through a filter, search, or
   sort change slide to their new place. With reduced motion, every part
   only fades. */
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const COL_DELAY = 0.09;
/** how long the loader runs before a batch arrives, ms: about one verb change */
const HOLD = 1300;
const LAYOUT = { type: "spring", stiffness: 420, damping: 38, mass: 0.9 } as const;

const cardV: Variants = {
  hidden: { opacity: 0 },
  shown: (col: number) => ({ opacity: 1, transition: { duration: 0.15, delayChildren: col * COL_DELAY, staggerChildren: 0.055 } }),
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } },
};
const wipeV: Variants = {
  hidden: { clipPath: "inset(0% 0% 100% 0%)" },
  shown: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.62, ease: EASE_IN_OUT } },
};
const settleV: Variants = {
  hidden: { scale: 1.03 },
  shown: { scale: 1, transition: { duration: 0.9, ease: EASE_OUT } },
};
const riseV: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.42, ease: EASE_OUT } },
};
/* The server and the first render don't know the reduced-motion setting, so a
   card below the first batch starts from the full-motion hidden state. These
   also clear its clip, scale, and offset, or the cover would stay closed. */
const still = (end: { clipPath?: string; scale?: number; y?: number }): Variants => ({
  hidden: { opacity: 0 },
  shown: { ...end, opacity: 1, transition: { duration: 0, opacity: { duration: 0.3 } } },
});
const fadeWipeV = still({ clipPath: "inset(0% 0% 0% 0%)" });
const fadeSettleV = still({ scale: 1 });
const fadeRiseV = still({ y: 0 });

/** The products two across with the wide covers, under a sticky bar with a
    search box, filters, and a sort. The first `perPage` cards render with
    the page; under them sits a loader, and when it scrolls into view it
    runs for HOLD ms and the next batch arrives above it. Cards that have not
    loaded yet are in the HTML with `hidden`, so crawlers and KYLLM still
    read every project. Sounds: a rising note per card as it arrives, a click
    for a filter or sort, a falling note when a search finds nothing, and a
    chime at the end of the list. All follow the site's sound switch. */
export function Gallery({ perPage = 12 }: { perPage?: number }) {
  const [q, setQ] = useState("");
  const [on, setOn] = useState<string[]>([]); // chosen filters; a project must match all of them
  const [sort, setSort] = useState<SortKey>("featured");
  const [limit, setLimit] = useState(perPage);
  const reduce = useReducedMotion();
  const top = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const query = q.trim().toLowerCase();
  const found = PROJECTS.filter((x) => matches(x, query));
  const tests = FILTERS.filter((x) => on.includes(x.label)).map((x) => x.test);
  const passes = (x: P, extra?: (x: P) => boolean) => tests.every((t) => t(x)) && (!extra || extra(x));
  const shown = SORTS[sort].sort(found.filter((x) => passes(x)));
  const visible = Math.min(limit, shown.length);
  const left = shown.length - visible;

  /* Any change to what is listed starts over at one batch, and brings the
     top of the list back under the bar if the page is scrolled past it. */
  const reset = () => {
    setLimit(perPage);
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 60) {
      scrollTo({ top: el.getBoundingClientRect().top + scrollY - 60, behavior: reduce ? "auto" : "smooth" });
    }
  };
  /* Filters combine: each one pressed narrows the list to projects that
     match all of them. "All" clears them. */
  const pick = (label: string | null) => {
    setOn((cur) => (label === null ? [] : cur.includes(label) ? cur.filter((l) => l !== label) : [...cur, label]));
    reset(); click();
  };
  const reorder = (k: SortKey) => { setSort(k); reset(); click(); };
  const type = (v: string) => {
    setQ(v); reset();
    const n = PROJECTS.filter((x) => matches(x, v.trim().toLowerCase())).length;
    if (v && n === 0 && found.length > 0) popClose();
  };
  const clearAll = () => { setQ(""); setOn([]); reset(); search.current?.focus(); };

  /* Load the next batch when half the loader is in view. The loader runs
     for HOLD ms first, so a visitor sees it working before the cards arrive.
     The observer is made again after each batch, 450 ms later so the new
     cards have pushed the loader down; its first callback reports the
     loader's current position, so a short batch that leaves it in view
     loads again. */
  const load = useRef(() => {});
  useEffect(() => {
    load.current = () => {
      const n = Math.min(perPage, left);
      if (!n || busy) return;
      setBusy(true);
      const hold = reduce ? 0 : HOLD;
      playLoad(hold, n === left, sentinel.current);
      setTimeout(() => {
        setBusy(false);
        setLimit(visible + perPage);
      }, hold);
    };
  });
  useEffect(() => {
    if (!left || !sentinel.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) load.current(); }, { threshold: 0.5 });
    const t = setTimeout(() => sentinel.current && io.observe(sentinel.current), 450);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [left, limit]);

  /* "/" focuses the search box, as on GitHub and YouTube; Escape clears it. */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || (el instanceof HTMLElement && el.closest("input, textarea, select, [contenteditable]"))) return;
      e.preventDefault();
      search.current?.focus();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const toTop = () => {
    const el = top.current;
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 60, behavior: reduce ? "auto" : "smooth" });
    search.current?.focus({ preventScroll: true });
  };

  const wipe = reduce ? fadeWipeV : wipeV;
  const settle = reduce ? fadeSettleV : settleV;
  const rise = reduce ? fadeRiseV : riseV;

  return (
    <>
      {/* the sticky bar never leaves view, so scrolling measures this marker above it */}
      <div ref={top} aria-hidden="true" />
      <div className={p.toolbar}>
        <label className={p.search}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input ref={search} type="search" value={q} placeholder="Search projects" aria-label="Search projects" autoComplete="off" spellCheck={false}
            onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape" && q) { e.preventDefault(); type(""); } }} />
          <AnimatePresence initial={false} mode="popLayout">
            {q ? (
              <motion.button key="clear" type="button" className={p.clear} aria-label="Clear search" onClick={() => { type(""); search.current?.focus(); }}
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.14 }}>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </motion.button>
            ) : <motion.kbd key="kbd" className={p.kbd} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>/</motion.kbd>}
          </AnimatePresence>
        </label>
        <div className={p.filters} role="group" aria-label="Filter projects">
          <button type="button" className={p.filter} aria-pressed={on.length === 0} onClick={() => pick(null)} data-own-sound>All<i>{found.length}</i></button>
          {FILTERS.map((x) => {
            // the count a press would leave: with the chosen filters plus this one
            const n = found.filter((y) => passes(y, x.test)).length;
            return (
              <button key={x.label} type="button" className={p.filter} aria-pressed={on.includes(x.label)} data-empty={n === 0 ? "" : undefined} data-own-sound
                onClick={() => pick(x.label)}>
                {x.label}<i>{n}</i>
              </button>
            );
          })}
        </div>
        <label className={p.sort}>
          <span className={p.sortLabel}>Sort</span>
          <select value={sort} onChange={(e) => reorder(e.target.value as SortKey)} data-own-sound>
            {(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}
          </select>
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </label>
      </div>

      <p className={p.srOnly} aria-live="polite">{shown.length === 0 ? "No projects match." : `Showing ${visible} of ${shown.length} projects.`}</p>

      <div className={p.gallery} aria-busy={left > 0}>
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((proj, i) => (
            <motion.article
              key={proj.name}
              layout="position"
              transition={{ layout: LAYOUT }}
              variants={cardV}
              custom={i % 2}
              initial="hidden"
              animate={i < visible ? "shown" : "hidden"}
              exit="exit"
              hidden={i >= visible}
              data-col={i % 2 ? "r" : "l"}
              className={p.card}
              aria-label={proj.name}
            >
              <motion.div variants={wipe} className={p.wipe}>
                <motion.div variants={settle}><CoverTile p={proj} film /></motion.div>
              </motion.div>
              <motion.div variants={rise} className={p.cardTop}>
                <div className={p.nameText}>
                  <h2 className={b.h3} style={{ fontSize: 22 }}>{hl(proj.name, query)}</h2>
                  <Links p={proj} />
                </div>
              </motion.div>
              <motion.div variants={rise}><Tags p={proj} /></motion.div>
              <motion.div variants={rise} className={p.prose}>
                <p className={p.lead}>{hl(proj.about, query)}</p>
                <p>{hl(proj.tech, query)}</p>
              </motion.div>
              <motion.div variants={rise} style={{ marginTop: 16 }}><Stack p={proj} /></motion.div>
            </motion.article>
          ))}
          {shown.length === 0 ? (
            <motion.div key="empty" className={p.empty} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
              <p>No projects match {q ? <>“{q.trim()}”</> : on.length > 1 ? "all of these filters" : "this filter"}{q && on.length ? ` in ${on.join(" and ")}` : ""}.</p>
              <button type="button" className={p.filter} onClick={clearAll}>Clear Search and Filters</button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* One row of fixed height holds the loader, then the end of the list,
          crossfading in the same place, so the page never changes height
          when the last batch arrives. */}
      {left > 0 || shown.length > perPage ? (
        <div ref={sentinel} className={p.tail}>
          <AnimatePresence initial={false}>
            {left > 0 ? (
              <motion.div key="loader" className={p.loading} aria-hidden="true"
                initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3, delay: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
                <Loader />
              </motion.div>
            ) : (
              <motion.div key="end" className={p.endMark} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.35 }}>
                <span aria-hidden="true" />
                <p>All {shown.length} projects shown</p>
                <button type="button" className={p.toTop} onClick={toTop}>
                  Back to Top
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
                </button>
                <span aria-hidden="true" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : null}
    </>
  );
}
