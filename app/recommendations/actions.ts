"use server";

import { promises as fs } from "node:fs";
import path from "node:path";
import { RECS_FILE, isDev } from "./store";
import { PEOPLE, type Person, type Rec } from "./types";

/**
 * Editor mutations, dev only like the blog's (app/blog/actions.ts): they write
 * to content/recommendations.json and public/recs/photos/, and these endpoints
 * are reachable by direct POST, so production refuses every call.
 */
function assertDev() {
  if (!isDev) throw new Error("The recommendations editor only runs under `next dev`.");
}

const PHOTOS = path.join(process.cwd(), "public", "recs", "photos");
const PHOTO_RE = /^\/recs\/photos\/([a-z0-9-]+\.(?:webp|png|jpg))$/;

const str = (v: unknown) => (typeof v === "string" ? v : "");

function clean(v: unknown): Rec {
  const r = (v ?? {}) as Record<string, unknown>;
  if (!str(r.id)) throw new Error("A recommendation has no id.");
  const photo = PHOTO_RE.test(str(r.photo)) ? str(r.photo) : null;
  return {
    id: str(r.id),
    status: r.status === "published" ? "published" : "draft",
    quote: str(r.quote),
    key: str(r.key),
    name: str(r.name),
    title: str(r.title),
    href: str(r.href),
    avatar: PEOPLE.some((p) => p.id === r.avatar) ? (r.avatar as Person) : "short",
    photo,
    photoAgreed: photo || r.photoAgreed ? str(r.photoAgreed) || null : null,
  };
}

/** Autosave target: the whole list, in page order, as a JSON string. */
export async function saveRecs(json: string) {
  assertDev();
  const list = JSON.parse(json) as unknown;
  if (!Array.isArray(list)) throw new Error("Expected a list of recommendations.");
  const next = JSON.stringify(list.map(clean), null, 2) + "\n";
  await fs.mkdir(path.dirname(RECS_FILE), { recursive: true });
  await fs.writeFile(RECS_FILE, next, "utf8");
}

const TYPES: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg" };

/** Saves a photo the editor has already resized. */
export async function uploadPhoto(form: FormData) {
  assertDev();
  const file = form.get("file");
  if (!(file instanceof File)) throw new Error("No file");
  const ext = TYPES[file.type];
  if (!ext) throw new Error(`Unsupported image type: ${file.type}`);
  await fs.mkdir(PHOTOS, { recursive: true });
  const name = `photo-${Date.now().toString(36)}.${ext}`;
  await fs.writeFile(path.join(PHOTOS, name), Buffer.from(await file.arrayBuffer()));
  return { src: `/recs/photos/${name}` };
}

export async function deletePhoto(src: string) {
  assertDev();
  const m = PHOTO_RE.exec(src);
  if (m) await fs.rm(path.join(PHOTOS, m[1]), { force: true });
}
