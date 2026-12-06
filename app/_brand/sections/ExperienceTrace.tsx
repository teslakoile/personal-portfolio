"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { BriefcaseBusiness } from "lucide-react";
import { chipTick, noteFor, popOpen, sweepSound, traceLand, traceNote } from "../../_home/sound";
import { OrgLink } from "../OrgLink";
import { monthIndex, monthLabel, type YM } from "../timeline";
import { FROM, OPEN_ROLE, duration, type RoleView } from "./experienceData";
import s from "./experienceTrace.module.css";

/*
 * ExperienceTrace: the career timeline drawn like KYLLM's step trace
 * (app/samples/kyllm-ui/LiveSteps.tsx). One row per employer: a tinted icon
 * tile with the employer's logo, the title and employer, a solid bar on a
 * shared month scale, and the duration in its own column. The current role's
 * bar is drawn as a live step: a fading bar with a beating end mark.
 *
 * `axis` picks the header row: "strip" is the trace header (every role on
 * one line, on the bars' scale), "years" puts the year labels there and
 * draws a faint rule at each new year. Hovering a row or the strip dims the
 * other rows and shows the site's tooltip.
 */

type Hover = { hot: number[]; title: string; text: string; x: number; y: number; scrub?: { top: number; height: number } } | null;

/** sweep: ms for the playhead to cross the whole span, on an ease-out (fast start, soft landing at today) */
const SWEEP = 1100;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function ExperienceTrace({ roles, today, axis = "strip", play = "none", idle = "pulse" }: {
  roles: RoleView[]; today: YM; axis?: "strip" | "years";
  /** sweep only: what the bars do once drawn. "sheen" is one band across every bar at once, "cascade" the band reaching each row in turn, "pulse" a glint running along each bar in the order the roles began */
  idle?: "sheen" | "cascade" | "pulse";
  /** the entrance once the timeline scrolls into view: a playhead that draws each bar as it passes ("sweep"), bars growing one after another ("grow"), or none */
  play?: "none" | "sweep" | "grow";
}) {
  const f = monthIndex(FROM);
  const endAt = monthIndex(today) + 1;
  const span = endAt - f;
  const rows = roles.map((r) => {
    const a = monthIndex(r.start) - f;
    const b = (r.end === "present" ? endAt : monthIndex(r.end) + 1) - f;
    return { r, a, b };
  });
  const pos = (a: number, b: number): CSSProperties => ({ left: `${(a / span) * 100}%`, width: `${((b - a) / span) * 100}%` });
  const years = Array.from({ length: today[0] - FROM[0] + 1 }, (_, i) => FROM[0] + i)
    .map((y) => ({ y, at: (monthIndex([y, 1]) - f) / span }));

  const [hover, setHover] = useState<Hover>(null);
  const root = useRef<HTMLDivElement>(null);

  // play once, when most of the timeline is on screen
  // sweep: the playhead's progress is one CSS variable, --p (0 to 1), set each
  // frame without a render; the bars, rows, and durations all read it, so they
  // stay in step with the playhead on the eased curve. "done" starts the idle sheen.
  const [phase, setPhase] = useState<"idle" | "run" | "done">("idle");
  useEffect(() => {
    const el = root.current;
    if (play === "none" || !el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setPhase("run");
      if (play !== "sweep" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.style.setProperty("--p", "1");
        if (play === "sweep") setPhase("done");
        return;
      }
      sweepSound(SWEEP);
      const t0 = performance.now();
      // a soft rising note as the playhead reaches each role's start, earliest first
      const starts = rows.map((x) => x.a / span).sort((m, n) => m - n);
      let heard = 0;
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / SWEEP);
        const p = easeOut(t);
        el.style.setProperty("--p", p.toFixed(4));
        while (heard < starts.length && p >= starts[heard]) traceNote(heard++);
        if (t < 1) raf = requestAnimationFrame(tick);
        else { traceLand(); setPhase("done"); }
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // rows are rebuilt each render; the sweep only needs their starts once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play]);
  const strip = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const when = (x: (typeof rows)[number]) => `${monthLabel(x.r.start)} to ${x.r.end === "present" ? "Present" : monthLabel(x.r.end)}`;

  const onList = (e: ReactPointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    // only a bar's hit area counts, never the rest of the row
    const li = (e.target as Element).closest(`.${s.hit}`)?.closest("li");
    const i = li ? [...(list.current?.querySelectorAll(`.${s.row}`) ?? [])].indexOf(li) : -1;
    const tr = li?.querySelector(`.${s.track}`)?.getBoundingClientRect();
    if (!box || !tr || i < 0) return setHover(null);
    const x = rows[i];
    const b0 = tr.left + (x.a / span) * tr.width, b1 = tr.left + (x.b / span) * tr.width;
    setHover({ hot: [i], title: x.r.title, text: `${x.r.short} · ${x.r.duration}`, x: Math.min(b1, Math.max(b0, e.clientX)) - box.left, y: tr.top + 6 - box.top });
  };
  const onStrip = (e: ReactPointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    const rr = strip.current?.getBoundingClientRect();
    if (!box || !rr || !rr.width) return setHover(null);
    const fx = Math.min(1, Math.max(0, (e.clientX - rr.left) / rr.width));
    const m = Math.min(span - 1, Math.floor(fx * span));
    const hot = rows.flatMap((x, i) => (x.a <= m && m < x.b ? [i] : []));
    const lr = list.current?.getBoundingClientRect();
    const at: YM = [FROM[0] + Math.floor((FROM[1] - 1 + m) / 12), ((FROM[1] - 1 + m) % 12) + 1];
    const names = hot.map((i) => rows[i].r.short);
    setHover({
      hot,
      title: hot.length === 1 ? rows[hot[0]].r.title : hot.length ? `${hot.length} Roles` : "No Role",
      text: hot.length ? `${names.join(" and ")} · ${monthLabel(at)}` : monthLabel(at),
      x: e.clientX - box.left, y: rr.top - 2 - box.top,
      scrub: { top: rr.top - box.top - 3, height: (lr ? lr.bottom : rr.bottom) - rr.top + 3 },
    });
  };

  // centre the note over the pointer, kept inside the block
  const tipEl = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = tipEl.current, box = root.current;
    if (!el || !box || !hover) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = `${Math.min(Math.max(0, hover.x - w / 2), Math.max(0, box.offsetWidth - w))}px`;
    el.style.top = `${hover.y - h - 8}px`;
  }, [hover]);
  const hot = hover?.hot ?? [];

  // a row opens its role in the list below (ExperienceRoles listens for this)
  const open = (id: string) => {
    popOpen();
    dispatchEvent(new CustomEvent(OPEN_ROLE, { detail: id }));
  };

  return (
    <div ref={root} className={s.trace} data-axis={axis} data-play={play === "none" ? undefined : play} data-idle={play === "sweep" ? idle : undefined} data-phase={play === "none" ? undefined : phase} data-hover={hover ? "" : undefined}>
      {axis === "strip" ? (
        <div className={s.head}>
          <span className={s.ic} data-cat="all"><BriefcaseBusiness aria-hidden="true" /></span>
          <span className={s.hl}>Since {monthLabel(FROM)}</span>
          <span ref={strip} className={s.strip} aria-hidden="true" onPointerMove={onStrip} onPointerLeave={() => setHover(null)}>
            {rows.map((x, i) => (
              <i key={x.r.id} data-c={x.r.c} data-live={x.r.end === "present" ? "" : undefined} data-hot={hot.includes(i) ? "" : undefined} style={pos(x.a, x.b)} />
            ))}
          </span>
          <span className={s.htime}>{duration(span)}</span>
        </div>
      ) : (
        // years only: the year labels sit over the bar column
        <div className={s.head}>
          <span className={s.years} aria-hidden="true">
            {years.map((y) => <span key={y.y} style={{ left: `${y.at * 100}%` }}>{y.y}</span>)}
          </span>
        </div>
      )}
      <ol ref={list} className={s.list} onPointerMove={onList} onPointerLeave={() => setHover(null)}>
        {play === "sweep" ? <li className={s.playhead} style={{ gridRow: `1 / ${rows.length + 1}` }} aria-hidden="true"><i /></li> : null}
        {rows.map((x, i) => {
          const live = x.r.end === "present";
          // sweep: where the bar starts and ends on the 0 to 1 scale of --p; grow: one bar after another
          const timing = play === "sweep"
            ? { "--a": x.a / span, "--b": x.b / span, "--i": i }
            : { "--d": `${120 + i * 90}ms`, "--t": "700ms" };
          return (
            <li
              key={x.r.id} className={s.row} data-c={x.r.c} data-hot={hot.includes(i) ? "" : undefined} style={{ gridRow: i + 1, ...timing } as CSSProperties}>
              {(() => {
                // eslint-disable-next-line @next/next/no-img-element
                const logo = x.r.mark ? <img src={x.r.mark} alt="" /> : null;
                // the logo links to the employer's own site, when there is one
                return x.r.href
                  // the name beside it is the same link for keyboards and screen readers, so the logo stays out of the tab order
                  ? <a className={s.ic} href={x.r.href} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">{logo}</a>
                  : <span className={s.ic}>{logo}</span>;
              })()}
              <span className={s.txt}><span className={s.lab}>{x.r.title}</span><em><OrgLink name={x.r.employer} url={x.r.href}>{x.r.short}</OrgLink></em></span>
              <span className={s.track}>
                <span className={s.bar} data-live={live ? "" : undefined} style={pos(x.a, x.b)} />
                {/* the bar's hit area: the track's height and 6px past each end, so a thin or short bar is easy to point at */}
                <span
                  className={s.hit} style={pos(x.a, x.b)}
                  role="button" tabIndex={0} data-own-sound=""
                  aria-label={`${x.r.title} at ${x.r.short}, ${when(x)}. Show details`}
                  onClick={() => open(x.r.id)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(x.r.id); } }}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") chipTick(noteFor(x.r.title)); }}
                />
              </span>
              <time data-live={live ? "" : undefined}>{x.r.when}</time>
            </li>
          );
        })}
      </ol>
      {hover ? (
        <>
          <div ref={tipEl} className={s.tip} role="tooltip"><b>{hover.title}</b><span>{hover.text}</span></div>
          {hover.scrub ? <i className={s.scrub} style={{ left: hover.x, top: hover.scrub.top, height: hover.scrub.height }} aria-hidden="true" /> : null}
        </>
      ) : null}
    </div>
  );
}
