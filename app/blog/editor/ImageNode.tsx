"use client";

import Image from "@tiptap/extension-image";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import b from "../blog.module.css";
import e from "./editor.module.css";

/**
 * Block image with a width, a caption, and alt text. Column keeps the image
 * in the reading column; Wide gives it a full-width row on the post page.
 * Two or more photos together go in a gallery block (GalleryNode). The caption shows under the image
 * on the post page; the alt text is read by screen readers and shown when the
 * image fails to load. Both are plain inputs below the image, so typing in
 * them never edits the document around it.
 */

function ImageView({ node, updateAttributes }: ReactNodeViewProps) {
  const { src, alt, caption, size } = node.attrs as { src: string; alt: string | null; caption: string | null; size: string };
  return (
    <NodeViewWrapper as="figure" className={b.figure} data-size={size}>
      <div className={e.imageSize} role="group" aria-label="Image width" data-image-control>
        {(["column", "wide"] as const).map((v) => (
          <button
            key={v}
            type="button"
            data-active={size === v || undefined}
            onClick={() => updateAttributes({ size: v })}
          >
            {v === "column" ? "Column" : "Wide"}
          </button>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt ?? ""} />
      <input
        className={e.imageCaption}
        data-image-control
        value={caption ?? ""}
        placeholder="Add a caption (optional)"
        onChange={(ev) => updateAttributes({ caption: ev.target.value })}
      />
      <input
        className={e.imageAlt}
        data-image-control
        value={alt ?? ""}
        placeholder="Describe the image for screen readers"
        aria-label="Alt text"
        onChange={(ev) => updateAttributes({ alt: ev.target.value })}
      />
    </NodeViewWrapper>
  );
}

export const ImageNode = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      // "column", or "wide" for a full-width row on the post page
      size: {
        default: "column",
        parseHTML: (el) => el.getAttribute("data-size") ?? "column",
        renderHTML: (attrs) => (attrs.size && attrs.size !== "column" ? { "data-size": attrs.size } : {}),
      },
      caption: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-caption") ?? "",
        renderHTML: (attrs) => (attrs.caption ? { "data-caption": attrs.caption } : {}),
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView, {
      // let the caption and alt inputs own their keys and clicks
      stopEvent: ({ event }) => {
        const t = event.target as HTMLElement | null;
        return !!t?.closest?.("[data-image-control]");
      },
    });
  },
}).configure({ inline: false });
