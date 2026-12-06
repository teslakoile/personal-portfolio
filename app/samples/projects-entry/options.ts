import type { ProjectsEntry } from "../../_brand/sections/Projects";

/* The See All Projects pill on the landing page's Projects section: where it
   sits and whether it is coral. All six cards stay in every option. */
export const ENTRY_OPTIONS: { k: string; entry: ProjectsEntry; name: string; desc: string }[] = [
  { k: "a", entry: { at: "head", coral: false }, name: "Heading, Outline", desc: "An outlined See All Projects pill on the right of the section heading." },
  { k: "b", entry: { at: "head", coral: true }, name: "Heading, Coral", desc: "The same pill in coral, the site's primary button." },
  { k: "c", entry: { at: "end", coral: false }, name: "End, Outline", desc: "An outlined pill centered in a row under the six cards." },
  { k: "d", entry: { at: "end", coral: true }, name: "End, Coral", desc: "The same row with a coral pill." },
  { k: "s", entry: { at: "end", coral: true, scroll: true }, name: "Scroller, Arrows Centred", desc: "Scrolls like the blog's Coverflow: trackpad, touch, and mouse drag, snapping to each card. The Coverflow's arrows and 1 / 6 count, then the coral pill, centred. Steps every 6 seconds until you scroll or click." },
  { k: "t", entry: { at: "row", coral: true, scroll: true }, name: "Scroller, Arrows Left", desc: "The same scroller with the arrows and count on the left of one row and the coral pill on the right." },
  { k: "u", entry: { at: "end", coral: true, scroll: true, arrows: "edges", rotate: 5000 }, name: "Scroller, Arrows on the Sides", desc: "36px arrows on the frame's left and right edges, halfway up the cards, with a springy press. Steps every 5 seconds until you scroll or click. On a phone, the arrows and count sit under the card." },
  { k: "e", entry: { at: "end", coral: true, carousel: true }, name: "Carousel, Dots", desc: "Six projects, three at a time, rotating every 6 seconds. Dots; the current one is a coral track that fills." },
  { k: "f", entry: { at: "end", coral: true, carousel: true, indicator: "segments" }, name: "Carousel, Segment Rule", desc: "Six square 2px segments; the current one fills coral over the rotation. Each segment jumps to its project." },
  { k: "l", entry: { at: "end", coral: true, carousel: true, indicator: "pill", autoplay: "pausable" }, name: "Dot Pill, Edge Arrows", desc: "Apple's pattern: dots in a grey pill, the current one a track that fills, a round Pause button beside it. Arrows stay on the frame's edges." },
  { k: "m", entry: { at: "end", coral: true, carousel: true, indicator: "pill", autoplay: "pausable", arrows: "below" }, name: "Dot Pill, Arrows Below", desc: "The same dot pill and Pause button, with previous and next as round grey buttons in the same row under the cards." },
  { k: "n", entry: { at: "end", coral: true, carousel: true, indicator: "bare", autoplay: "pausable", arrows: "below" }, name: "Bare Dots, Arrows Below", desc: "Option M without the grey pill behind the dots." },
  { k: "o", entry: { at: "row", coral: true, carousel: true, indicator: "bare", autoplay: "pausable", arrows: "below" }, name: "Bare Dots, Coral Button in the Row", desc: "Dots, Pause, and arrows on the left of one row under the cards; the coral See All Projects pill on the right." },
  { k: "p", entry: { at: "row", coral: false, carousel: true, indicator: "bare", autoplay: "pausable", arrows: "below" }, name: "Bare Dots, Outline Button in the Row", desc: "The same row with an outlined See All Projects pill." },
  { k: "q", entry: { at: "head", coral: false, link: true, carousel: true, indicator: "bare", autoplay: "pausable", arrows: "below" }, name: "Bare Dots, Link by the Heading", desc: "See All Projects as a text link with an arrow on the right of the Projects heading; the controls alone under the cards." },
  { k: "r", entry: { at: "head", coral: false, link: true, left: true, carousel: true, indicator: "bare", autoplay: "pausable", arrows: "below" }, name: "Bare Dots Left, Link by the Heading", desc: "P's controls at the left of the row under the cards, with See All Projects as a text link by the heading in place of the outlined pill." },
  { k: "j", entry: { at: "end", coral: true, carousel: true, indicator: "segments", autoplay: "controlled" }, name: "Segment Rule, Pause Button", desc: "The Segment Rule with a Play/Pause button beside it. Any arrow, segment, or swipe stops the rotation for good." },
  { k: "k", entry: { at: "end", coral: true, carousel: true, indicator: "segments", autoplay: "off" }, name: "Segment Rule, No Autoplay", desc: "The Segment Rule without rotation: the current segment is solid coral, and only the arrows, segments, and swipes move it." },
  { k: "g", entry: { at: "end", coral: true, carousel: true, indicator: "counter" }, name: "Carousel, Counter Rule", desc: "A 02 / 06 counter, with a coral hairline across the top of the bar that runs over the rotation." },
  { k: "h", entry: { at: "end", coral: true, carousel: true, indicator: "tabs" }, name: "Carousel, Name Tabs", desc: "The six project names as tabs, with a coral underline filling under the current one. On a phone, the current name and 2 / 6." },
  { k: "i", entry: { at: "end", coral: true, carousel: true, indicator: "marks" }, name: "Carousel, Mark Strip", desc: "The six project marks in square tiles, grey until current or hovered, with a coral line filling under the current one." },
];
