"use client";

/** Footer link that scrolls the page to the top. Smooth unless the visitor
    asks for reduced motion; the URL keeps no "#" fragment. */
export function BackToTop() {
  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
      }}
    >
      <svg width={14} height={14} viewBox="0 0 24 24" aria-hidden="true" style={{ display: "block" }}
        fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19V5" />
        <path d="m6 11 6-6 6 6" />
      </svg>
      Back to Top
    </a>
  );
}
