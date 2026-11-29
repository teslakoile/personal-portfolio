"use client";

import { Coverflow } from "./Coverflow";
import g from "./gallery.module.css";

/**
 * A set of photos in one block, in one of two layouts:
 *
 * - grid: arranged by count. One photo keeps its own shape; two or three sit
 *   side by side, cropped to 4:5; four make a 2 by 2 square grid; five or
 *   more run three across in squares. A photo's caption shows under it.
 * - carousel: the Coverflow carousel (Coverflow.tsx), in a full-width row.
 *   One photo faces the reader and the rest turn away on either side; a
 *   click turns the photo over to show its caption and description.
 */

export type GalleryImage = { src: string; alt: string; caption?: string };
export type GalleryLayout = "grid" | "carousel";

export const GALLERY_LAYOUTS: { id: GalleryLayout; label: string }[] = [
  { id: "grid", label: "Grid" },
  { id: "carousel", label: "Carousel" },
];

export function Gallery({ layout, images, caption }: { layout: GalleryLayout; images: GalleryImage[]; caption?: string }) {
  if (!images.length) return null;
  if (layout === "carousel" && images.length > 1) return <Coverflow images={images} caption={caption} />;
  const n = images.length;
  const cls = n === 1 ? g.n1 : n === 2 ? g.n2 : n === 3 ? g.n3 : n === 4 ? g.n4 : g.nMany;
  return (
    <figure className={g.figure}>
      <div className={`${g.grid} ${cls}`}>
        {images.map((im, i) => (
          <div key={i} className={g.cell}>
            <div className={g.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.src} alt={im.alt} loading="lazy" />
            </div>
            {im.caption ? <p className={g.cellCaption}>{im.caption}</p> : null}
          </div>
        ))}
      </div>
      {caption ? <figcaption className={g.caption}>{caption}</figcaption> : null}
    </figure>
  );
}
