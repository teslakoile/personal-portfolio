import type { ImageResponse } from "next/og";

type Fonts = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"];

/** Geist TTF via the Google Fonts CSS API (an old UA gets truetype URLs).
    Fails soft, satori falls back to its default sans if the fetch dies. */
async function loadGeist(weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Geist:wght@${weight}&display=swap`, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1)" },
      })
    ).text();
    const url = css.match(/src:\s*url\((https:[^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url)).arrayBuffer();
  } catch {
    return null;
  }
}

/** Geist at the given weights, ready for ImageResponse's `fonts` option (undefined if every fetch failed). */
export async function geistFonts(weights: number[]): Promise<Fonts | undefined> {
  const data = await Promise.all(weights.map(loadGeist));
  const fonts: NonNullable<Fonts> = [];
  data.forEach((d, i) => {
    if (d) fonts.push({ name: "Geist", data: d, weight: weights[i] as 400, style: "normal" });
  });
  return fonts.length ? fonts : undefined;
}
