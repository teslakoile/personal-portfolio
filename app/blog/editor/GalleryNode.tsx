"use client";

import { Node, mergeAttributes, type Editor as TiptapEditor } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { useRef, useState } from "react";
import { GALLERY_LAYOUTS, Gallery, type GalleryImage, type GalleryLayout } from "../render/Gallery";
import b from "../blog.module.css";
import e from "./editor.module.css";

/**
 * A gallery block: `{ layout, images: [{ src, alt, caption }], caption }`.
 * The editor shows the gallery as it renders on the post, a Grid or Carousel
 * switch, and one row per photo with its caption, alt text, order buttons,
 * and a remove button. Photos come from Add Photos or a drop onto the block,
 * and upload through the editor's own image upload, which Editor.tsx puts
 * in this extension's storage.
 */

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    gallery: {
      insertGallery: () => ReturnType;
    };
  }
}

export type GalleryStorage = { upload: (file: File) => Promise<string | null> };

/** Gives gallery blocks the editor's image upload; Editor.tsx calls it once the editor exists. */
export function setGalleryUpload(editor: TiptapEditor, upload: GalleryStorage["upload"]) {
  (editor.storage as unknown as { gallery: GalleryStorage }).gallery.upload = upload;
}

function GalleryView({ node, updateAttributes, deleteNode, editor, getPos, selected }: ReactNodeViewProps) {
  const layout = (node.attrs.layout === "carousel" ? "carousel" : "grid") as GalleryLayout;
  const images = (Array.isArray(node.attrs.images) ? node.attrs.images : []) as GalleryImage[];
  const caption = String(node.attrs.caption ?? "");
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState(false);

  // read the node again after an upload, since the doc may have changed meanwhile
  const currentImages = (): GalleryImage[] => {
    const pos = getPos();
    const n = typeof pos === "number" ? editor.state.doc.nodeAt(pos) : null;
    return (Array.isArray(n?.attrs.images) ? n.attrs.images : []) as GalleryImage[];
  };

  const addFiles = async (files: File[]) => {
    const { upload } = (editor.storage as unknown as { gallery: GalleryStorage }).gallery;
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setBusy(list.length);
    const added: GalleryImage[] = [];
    for (const f of list) {
      const src = await upload(f);
      if (src) added.push({ src, alt: "", caption: "" });
    }
    setBusy(0);
    if (added.length) updateAttributes({ images: [...currentImages(), ...added] });
  };

  const setImage = (i: number, patch: Partial<GalleryImage>) =>
    updateAttributes({ images: images.map((im, j) => (j === i ? { ...im, ...patch } : im)) });
  const move = (i: number, by: number) => {
    const next = [...images];
    const [im] = next.splice(i, 1);
    next.splice(i + by, 0, im);
    updateAttributes({ images: next });
  };
  const remove = (i: number) => updateAttributes({ images: images.filter((_, j) => j !== i) });

  return (
    <NodeViewWrapper
      as="div"
      className={`${b.figureEmbed} ${e.gallery}`}
      data-drag={drag || undefined}
      data-selected={selected || undefined}
      onDragOver={(ev: React.DragEvent) => {
        if (!ev.dataTransfer.types.includes("Files")) return;
        ev.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(ev: React.DragEvent) => {
        if (!ev.dataTransfer.files.length) return;
        ev.preventDefault();
        ev.stopPropagation();
        setDrag(false);
        void addFiles(Array.from(ev.dataTransfer.files));
      }}
    >
      <div className={e.galleryBar} contentEditable={false} data-gallery-control>
        <span className={e.galleryName}>Gallery</span>
        <div className={e.segmented} role="group" aria-label="Gallery layout">
          {GALLERY_LAYOUTS.map((l) => (
            <button key={l.id} type="button" data-active={layout === l.id || undefined} onClick={() => updateAttributes({ layout: l.id })}>
              {l.label}
            </button>
          ))}
        </div>
        <span className={e.galleryHint}>
          {busy ? `Uploading ${String(busy)} ${busy === 1 ? "photo" : "photos"}…` : layoutHint(layout, images.length)}
        </span>
        <button type="button" className={b.btn} onClick={() => fileRef.current?.click()}>Add Photos</button>
        <button type="button" className={e.videoRemove} onClick={deleteNode}>Remove</button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(ev) => {
            const files = Array.from(ev.target.files ?? []);
            ev.target.value = "";
            void addFiles(files);
          }}
        />
      </div>

      {images.length ? (
        <div contentEditable={false}>
          <Gallery layout={layout} images={images} caption={caption} />
        </div>
      ) : (
        <button type="button" className={e.galleryEmpty} contentEditable={false} data-gallery-control onClick={() => fileRef.current?.click()}>
          Add photos, or drop them here. A grid lays out 1 to 4 photos by count, and 3 across after that. A carousel shows one at a time.
        </button>
      )}

      {images.length ? (
        <ol className={e.galleryList} contentEditable={false} data-gallery-control>
          {images.map((im, i) => (
            <li key={`${im.src}-${String(i)}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.src} alt="" />
              <div className={e.galleryFields}>
                <input className={e.imageCaption} value={im.caption ?? ""} placeholder="Caption (optional)" onChange={(ev) => setImage(i, { caption: ev.target.value })} />
                <input className={e.imageAlt} value={im.alt} placeholder="Describe the photo for screen readers" aria-label={`Alt text for photo ${String(i + 1)}`} onChange={(ev) => setImage(i, { alt: ev.target.value })} />
              </div>
              <div className={e.galleryOrder}>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move photo ${String(i + 1)} earlier`}>↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label={`Move photo ${String(i + 1)} later`}>↓</button>
                <button type="button" onClick={() => remove(i)} aria-label={`Remove photo ${String(i + 1)}`}>×</button>
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      <input
        className={e.imageCaption}
        data-gallery-control
        value={caption}
        placeholder="Caption for the whole gallery (optional)"
        onChange={(ev) => updateAttributes({ caption: ev.target.value })}
      />
    </NodeViewWrapper>
  );
}

function layoutHint(layout: GalleryLayout, n: number) {
  if (!n) return "No photos yet";
  if (layout === "carousel") return n === 1 ? "Add a second photo for a carousel" : `${String(n)} photos, one at a time`;
  return n === 1 ? "1 photo at full width" : n <= 3 ? `${String(n)} photos side by side` : n === 4 ? "4 photos, 2 by 2" : `${String(n)} photos, 3 across`;
}

export const GalleryNode = Node.create<Record<string, never>, GalleryStorage>({
  name: "gallery",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  // Editor.tsx sets upload once the editor exists
  addStorage() {
    return { upload: async () => null };
  },

  addAttributes() {
    return {
      layout: { default: "grid" },
      images: {
        default: [],
        parseHTML: (el) => {
          try { return JSON.parse(el.getAttribute("data-images") ?? "[]") as GalleryImage[]; } catch { return []; }
        },
        renderHTML: (attrs) => ({ "data-images": JSON.stringify(attrs.images ?? []) }),
      },
      caption: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-gallery]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-gallery": "" })];
  },

  addCommands() {
    return {
      insertGallery:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { layout: "grid", images: [], caption: "" } }),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(GalleryView, {
      // let the inputs, buttons, and file drops inside the block handle their own events
      stopEvent: ({ event }) => {
        if (event.type === "drop" || event.type === "dragover") return true;
        const t = event.target as HTMLElement | null;
        return !!t?.closest?.("[data-gallery-control], button, input");
      },
    });
  },
});
