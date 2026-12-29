import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandRoot, Frame } from "../../_brand/kit";
import b from "../../blog/blog.module.css";
import { isDev, readRecs } from "../store";
import { RecsEditor } from "./RecsEditor";

export const metadata: Metadata = { title: "Editing Recommendations | Kyle Naranjo", robots: { index: false } };

/** /recommendations/edit, where recommendations and testimonials are added,
    edited, ordered, and published. It exists only under `next dev`. */
export default async function EditRecommendations() {
  if (!isDev) notFound();
  return (
    <BrandRoot className={b.root}>
      <Frame><RecsEditor initial={await readRecs()} /></Frame>
    </BrandRoot>
  );
}
