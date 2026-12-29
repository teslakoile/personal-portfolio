import { promises as fs } from "node:fs";
import path from "node:path";
import { canPublish, type Rec } from "./types";

/**
 * Server-only loader, the same model as the blog's (app/blog/lib/posts.ts):
 * the entries ship with the repo, so publishing is a commit. `next dev` sees
 * drafts; production builds see `status: "published"` only.
 */
export const RECS_FILE = path.join(process.cwd(), "content", "recommendations.json");

export const isDev = process.env.NODE_ENV === "development";

/** Every entry. A missing file is an empty list; a broken one throws, so the
    editor cannot save over it. */
export async function readRecs(): Promise<Rec[]> {
  let text: string;
  try {
    text = await fs.readFile(RECS_FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  return JSON.parse(text) as Rec[];
}

/** What the page shows, in file order. */
export async function shownRecs(): Promise<Rec[]> {
  return (await readRecs()).filter((r) => canPublish(r) && (isDev || r.status === "published"));
}
