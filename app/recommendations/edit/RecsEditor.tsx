"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Row } from "../../_brand/kit";
import { RecCard } from "../../_brand/sections/Recommendations";
import { StatusBadge } from "../../blog/Topbar";
import { deletePhoto, saveRecs, uploadPhoto } from "../actions";
import { PEOPLE, canPublish, type Rec } from "../types";
import b from "../../blog/blog.module.css";
import e from "../../blog/editor/editor.module.css";
import s from "./recsEditor.module.css";

/**
 * The recommendations' writing surface, on the blog editor's model
 * (app/blog/editor/Editor.tsx): every change autosaves, here to
 * content/recommendations.json; Publish flips one entry's status in that file;
 * a commit and push carries it to production. Each entry is a form beside the
 * card as the page draws it.
 */
type SaveState = "saved" | "dirty" | "saving" | "error";

const SHIP = 'git add content/recommendations.json public/recs && git commit -m "content(recommendations): update" && git push';

/** Redraws a photo at 800px or less. The new file carries none of the
    original's metadata, such as where it was taken. */
async function shrink(file: File): Promise<File> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 800 / Math.min(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  // a browser that cannot write webp gives a png
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.88));
  if (!blob) throw new Error("This image could not be read.");
  return new File([blob], "photo", { type: blob.type });
}

export function RecsEditor({ initial }: { initial: Rec[] }) {
  const [recs, setRecs] = useState(initial);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [note, setNote] = useState<string | null>(null);
  const [ship, setShip] = useState(false);
  /** the text selected in one entry's quote */
  const [picked, setPicked] = useState({ id: "", text: "" });

  const latest = useRef(recs);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fresh = useRef<string | null>(null);

  const save = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setSaveState("saving");
    const run = () => saveRecs(JSON.stringify(latest.current));
    const next = queue.current.then(run, run);
    queue.current = next.catch(() => {});
    return next.then(
      () => setSaveState((x) => (x === "saving" ? "saved" : x)),
      (err: Error) => { setSaveState("error"); setNote(err.message); },
    );
  }, []);

  const change = useCallback((fn: (list: Rec[]) => Rec[], now = false) => {
    latest.current = fn(latest.current);
    setRecs(latest.current);
    setSaveState("dirty");
    if (timer.current) clearTimeout(timer.current);
    if (now) void save();
    else timer.current = setTimeout(() => void save(), 900);
  }, [save]);

  const edit = (id: string, patch: Partial<Rec>, now = false) =>
    change((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)), now);

  // ⌘S saves now; leaving with unsaved edits asks first
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key === "s") { ev.preventDefault(); void save(); }
    };
    const onLeave = (ev: BeforeUnloadEvent) => {
      if (timer.current) { void save(); ev.preventDefault(); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onLeave);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("beforeunload", onLeave); };
  }, [save]);

  const add = () => {
    const id = `r-${Date.now().toString(36)}`;
    fresh.current = id;
    change((list) => [{ id, status: "draft", quote: "", key: "", name: "", title: "", href: "", avatar: "short", photo: null, photoAgreed: null }, ...list], true);
  };

  const move = (i: number, by: number) =>
    change((list) => { const next = [...list]; [next[i], next[i + by]] = [next[i + by], next[i]]; return next; }, true);

  const publish = (r: Rec) => {
    if (r.status === "draft" && !canPublish(r)) { setNote("Add the quote and the person's name before you publish."); return; }
    setNote(null);
    edit(r.id, { status: r.status === "draft" ? "published" : "draft" }, true);
    setShip(true);
  };

  const remove = (r: Rec) => {
    if (!window.confirm(`Delete the recommendation from ${r.name || "this person"}? This removes its text and photo.`)) return;
    change((list) => list.filter((x) => x.id !== r.id), true);
    if (r.photo) void deletePhoto(r.photo);
  };

  const photo = async (r: Rec, file: File | undefined) => {
    if (!file) return;
    setNote("Uploading photo…");
    try {
      const form = new FormData();
      form.append("file", await shrink(file));
      const { src } = await uploadPhoto(form);
      edit(r.id, { photo: src }, true);
      if (r.photo) void deletePhoto(r.photo);
      setNote(null);
    } catch (err) {
      setNote((err as Error).message);
    }
  };

  const saveLabel = { saved: "Saved", dirty: "Unsaved", saving: "Saving…", error: "Save failed" }[saveState];

  return (
    <>
      <Row className={b.topRow}>
        <div className={`${b.topbar} ${e.barInner}`}>
          <Link href="/#recommendations" className={b.back}>
            <span className={b.backArrow} aria-hidden="true">←</span>
            Recommendations
          </Link>
          <div className={e.status}><span className={e.saveLabel} data-state={saveState} role="status">{saveLabel}</span></div>
          <div className={b.topbarRight}>
            <button type="button" className={`${b.btn} ${b.btnQuiet}`} onClick={() => setShip((x) => !x)} aria-expanded={ship}>Go Live</button>
            <button type="button" className={`${b.btn} ${b.btnAccent}`} onClick={add}>Add</button>
          </div>
        </div>
      </Row>

      {note || ship ? (
        <div className={e.notice} role="status">
          {note ? <p>{note}</p> : null}
          {ship ? (
            <div className={e.ship}>
              <p>Changes are saved in <code>content/recommendations.json</code>. Commit and push to update the live site:</p>
              <div className={e.shipCmd}>
                <code>{SHIP}</code>
                <button type="button" className={`${b.btn} ${b.btnQuiet}`} onClick={() => navigator.clipboard.writeText(SHIP)}>Copy</button>
              </div>
            </div>
          ) : null}
          <button type="button" className={e.noticeClose} aria-label="Dismiss" onClick={() => { setNote(null); setShip(false); }}>×</button>
        </div>
      ) : null}

      {recs.length === 0 ? <Row><p className={b.empty}>No recommendations yet. Use Add to start one.</p></Row> : null}

      {recs.map((r, i) => {
        const lost = r.key !== "" && !r.quote.includes(r.key);
        const sel = picked.id === r.id ? picked.text : "";
        return (
          <Row key={r.id}>
            <section className={s.entry} aria-label={r.name || "New recommendation"}>
              <div className={s.form}>
                <div className={s.bar}>
                  <StatusBadge status={r.status} />
                  <span className={s.gap} />
                  <button type="button" className={`${b.btn} ${b.btnQuiet}`} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className={`${b.btn} ${b.btnQuiet}`} aria-label="Move down" disabled={i === recs.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" className={b.btn} onClick={() => publish(r)}>{r.status === "draft" ? "Publish" : "Unpublish"}</button>
                </div>

                <label className={`${e.field} ${s.quote}`}>
                  <span>Quote</span>
                  <textarea
                    value={r.quote}
                    rows={7}
                    placeholder="Paste the recommendation exactly as they wrote it"
                    // the entry just added starts with the cursor here
                    ref={(el) => { if (el && fresh.current === r.id) { fresh.current = null; el.focus(); } }}
                    onChange={(ev) => edit(r.id, { quote: ev.target.value })}
                    onSelect={(ev) => {
                      const t = ev.currentTarget;
                      setPicked({ id: r.id, text: t.value.slice(t.selectionStart, t.selectionEnd).trim() });
                    }}
                  />
                </label>
                <div className={s.keyRow}>
                  <button type="button" className={b.btn} disabled={!sel} onMouseDown={(ev) => ev.preventDefault()} onClick={() => edit(r.id, { key: sel })}>Highlight Selection</button>
                  {r.key ? <button type="button" className={`${b.btn} ${b.btnQuiet}`} onClick={() => edit(r.id, { key: "" })}>Clear Highlight</button> : null}
                  <small>{lost ? "The highlighted sentence is no longer in the quote. Select it again." : "Select the best sentence in the quote to set it in dark ink."}</small>
                </div>

                <div className={s.pair}>
                  <label className={e.field}><span>Name</span><input value={r.name} onChange={(ev) => edit(r.id, { name: ev.target.value })} /></label>
                  <label className={e.field}><span>Job Title and Company</span><input value={r.title} onChange={(ev) => edit(r.id, { title: ev.target.value })} /></label>
                </div>
                <label className={e.field}>
                  <span>Link</span>
                  <input value={r.href} inputMode="url" spellCheck={false} placeholder="https://www.linkedin.com/in/…" onChange={(ev) => edit(r.id, { href: ev.target.value })} />
                  <small>Optional. The name links to it.</small>
                </label>

                <fieldset className={s.faces}>
                  <legend>Portrait</legend>
                  <div className={s.people}>
                    {PEOPLE.map((p) => (
                      <label key={p.id} title={p.name}>
                        <input type="radio" name={`avatar-${r.id}`} checked={r.avatar === p.id} aria-label={p.name} onChange={() => edit(r.id, { avatar: p.id })} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/recs/${p.id}-paint.webp`} alt="" />
                      </label>
                    ))}
                  </div>
                  <label className={s.agree}>
                    <input type="checkbox" checked={!!r.photoAgreed} onChange={(ev) => edit(r.id, { photoAgreed: ev.target.checked ? new Date().toISOString().slice(0, 10) : null })} />
                    This person agreed to have their photo here
                  </label>
                  <div className={s.keyRow}>
                    <label className={b.btn} data-disabled={r.photoAgreed ? undefined : ""}>
                      {r.photo ? "Replace Photo" : "Upload Photo"}
                      <input type="file" accept="image/*" disabled={!r.photoAgreed} onChange={(ev) => { void photo(r, ev.target.files?.[0]); ev.target.value = ""; }} />
                    </label>
                    {r.photo ? <button type="button" className={`${b.btn} ${b.btnQuiet}`} onClick={() => { const old = r.photo!; edit(r.id, { photo: null }, true); void deletePhoto(old); }}>Remove Photo</button> : null}
                  </div>
                </fieldset>
                <button type="button" className={e.danger} onClick={() => remove(r)}>Delete Recommendation</button>
              </div>
              <div className={s.preview}><RecCard r={{ ...r, status: "published", quote: r.quote || "The quote shows here.", name: r.name || "Name", title: r.title || "Job Title, Company" }} /></div>
            </section>
          </Row>
        );
      })}
    </>
  );
}
