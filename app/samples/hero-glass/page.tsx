import type { Metadata } from "next";
import s from "./glass.module.css";
import { LiquidLens } from "./LiquidLens";

/**
 * /samples/hero-glass: the Dither Lens that the landing hero's photo uses
 * (KyllmHero), at the photo's own size. The dither is built by
 * scripts/hero/build_hero_dither.py.
 */
export const metadata: Metadata = { title: "Hero Glass | Samples", robots: { index: false, follow: false } };

export default function HeroGlassSamples() {
  return (
    <main className={s.root}>
      <h1>Hero Dither Lens</h1>
      <p className={s.lede}>Hover the photo to see the dither through the lens. Click to spread it over the whole photo, and the glass then shows the original photo. Click again to spread the original photo back out the same way.</p>
      <div>
        <LiquidLens dither="/hero/portrait-hero-clear-dither.webp" radius={37.5} stretch />
      </div>
    </main>
  );
}
