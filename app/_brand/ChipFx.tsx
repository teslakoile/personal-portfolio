"use client";

import { useEffect, useRef } from "react";
import { chipTick, noteFor } from "../_home/sound";
import f from "./chipFx.module.css";

/**
 * The hover layer for chips (kit `Chips` with `notes`). Mount it once inside
 * the page's BrandRoot. It listens at the document, so every chip on the page
 * is covered without a handler per chip:
 *
 *   note    the site's dark tooltip above the chip (below when there is no
 *           room): the chip's name as the title, then its description
 *   sound   a soft tick, pitched by the chip's name so a tool always gives the
 *           same note; mouse and keyboard only, and only while sound is on
 *   cursor  the standard hand: Cursor.tsx treats [data-chip] as hoverable
 *
 * Keyboard focus shows the note too. Touch shows it on tap (the chip takes
 * focus) with no sound.
 */

const GAP = 8;
const EDGE = 12;

export function ChipFx() {
  const tip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = tip.current;
    if (!box) return;
    const name = box.querySelector<HTMLElement>("[data-name]")!;
    const text = box.querySelector<HTMLElement>("[data-text]")!;
    const sub = box.querySelector<HTMLElement>("[data-sub]")!;

    let current: HTMLElement | null = null;
    let lastTick = 0;
    // a chip with data-chip-delay waits that many ms before its note opens, so a
    // pointer passing quickly over a board of badges does not blink the note
    let wait = 0;

    const place = (chip: HTMLElement) => {
      const r = chip.getBoundingClientRect();
      const w = box.offsetWidth, h = box.offsetHeight;
      const x = Math.min(Math.max(r.left + r.width / 2 - w / 2, EDGE), window.innerWidth - w - EDGE);
      // a chip can ask for more room with data-chip-gap, e.g. a badge that grows on hover
      const gap = Number(chip.dataset.chipGap) || GAP;
      const above = r.top - h - gap;
      const below = above < EDGE;
      box.dataset.side = below ? "below" : "above";
      box.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(below ? r.bottom + gap : above)}px, 0)`;
    };

    const show = (chip: HTMLElement, sound: boolean) => {
      clearTimeout(wait);
      const delay = Number(chip.dataset.chipDelay) || 0;
      // moving between delayed chips while a note is open keeps it open
      if (delay && !box.dataset.open) {
        current?.removeAttribute("data-open");
        current = chip;
        wait = window.setTimeout(() => { if (current === chip) open(chip, sound); }, delay);
        return;
      }
      open(chip, sound);
    };

    const open = (chip: HTMLElement, sound: boolean) => {
      current?.removeAttribute("data-open");
      current = chip;
      chip.setAttribute("data-open", "");
      name.textContent = chip.dataset.chip ?? "";
      const t = chip.dataset.note ?? "";
      text.textContent = t; text.hidden = !t;
      // an optional third line, e.g. a credential's dates
      const s3 = chip.dataset.chipSub ?? "";
      sub.textContent = s3; sub.hidden = !s3;
      place(chip);
      box.dataset.open = "";
      const now = performance.now();
      if (sound && now - lastTick > 45) { lastTick = now; chipTick(noteFor(chip.dataset.chip ?? "")); }
    };

    const hide = () => {
      clearTimeout(wait);
      current?.removeAttribute("data-open");
      current = null;
      delete box.dataset.open;
    };

    const chipOf = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-chip]") : null);

    const over = (e: PointerEvent) => {
      const chip = chipOf(e);
      if (!chip) { if (current) hide(); return; }
      if (chip === current) return;
      show(chip, e.pointerType === "mouse");
    };
    const focusIn = (e: FocusEvent) => {
      const chip = chipOf(e);
      if (chip && chip !== current) show(chip, false);
    };
    const focusOut = (e: FocusEvent) => { if (chipOf(e) === current) hide(); };

    addEventListener("pointerover", over, { passive: true });
    addEventListener("focusin", focusIn);
    addEventListener("focusout", focusOut);
    addEventListener("scroll", hide, { passive: true, capture: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      hide();
      removeEventListener("pointerover", over);
      removeEventListener("focusin", focusIn);
      removeEventListener("focusout", focusOut);
      removeEventListener("scroll", hide, { capture: true });
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div ref={tip} className={f.tip} aria-hidden="true">
      <div className={f.card}>
        <b data-name className={f.name} />
        <p data-text className={f.text} />
        <p data-sub className={f.sub} hidden />
      </div>
    </div>
  );
}
