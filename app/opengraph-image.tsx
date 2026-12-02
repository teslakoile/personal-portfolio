import { renderHomeCard } from "./_og/homeCard";

// The layout and its options live in app/_og/homeCard.tsx (compare them on /samples/share-card).
export const alt = "Kyle Naranjo at kylenaranjo.cv: I build AI agents, data pipelines, and cloud infrastructure.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderHomeCard();
}
