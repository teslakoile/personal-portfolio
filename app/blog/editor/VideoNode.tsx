"use client";

import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { parseVideoUrl, VIDEO_IFRAME_ALLOW } from "../lib/video";
import b from "../blog.module.css";
import e from "./editor.module.css";

/**
 * Block video from a YouTube or Vimeo link: `{ url, caption }`. The editor
 * shows the player once the link parses, with the link and caption inputs
 * below it. An empty or unsupported link shows only the link input.
 */

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    video: {
      insertVideo: () => ReturnType;
    };
  }
}

function VideoView({ node, updateAttributes, deleteNode, selected }: ReactNodeViewProps) {
  const url = String(node.attrs.url ?? "");
  const caption = String(node.attrs.caption ?? "");
  const video = parseVideoUrl(url);

  return (
    <NodeViewWrapper as="figure" className={b.figure} data-selected={selected || undefined}>
      {video ? (
        <div className={b.video} contentEditable={false}>
          <iframe
            src={video.src}
            title={caption || `${video.provider} video`}
            allow={VIDEO_IFRAME_ALLOW}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div className={e.videoEmpty} contentEditable={false}>
          <p>{url ? "Use a YouTube or Vimeo link." : "Paste a YouTube or Vimeo link below."}</p>
        </div>
      )}
      <div className={e.videoRow}>
        <input
          className={e.imageCaption}
          data-video-control
          value={url}
          placeholder="https://www.youtube.com/watch?v=…"
          aria-label="Video link"
          autoFocus={!url}
          onChange={(ev) => updateAttributes({ url: ev.target.value })}
        />
        <button type="button" className={e.videoRemove} data-video-control onClick={deleteNode}>
          Remove
        </button>
      </div>
      <input
        className={e.imageCaption}
        data-video-control
        value={caption}
        placeholder="Add a caption (optional)"
        onChange={(ev) => updateAttributes({ caption: ev.target.value })}
      />
    </NodeViewWrapper>
  );
}

export const VideoNode = Node.create({
  name: "video",
  group: "block",
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      url: { default: "" },
      caption: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-video]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-video": "" })];
  },

  addCommands() {
    return {
      insertVideo:
        () =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { url: "", caption: "" } }),
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoView, {
      // the inputs and the player own their keys and clicks
      stopEvent: ({ event }) => {
        const t = event.target as HTMLElement | null;
        return !!t?.closest?.("[data-video-control], iframe");
      },
    });
  },
});
