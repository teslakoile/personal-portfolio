/* eslint-disable @next/next/no-img-element -- satori renders plain <img>, next/image does not exist there */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { geistFonts } from "./geist";

/**
 * The home share card (1200x630) and its options. app/opengraph-image.tsx
 * renders HOME_CARD; /samples/share-card renders every variant side by side.
 * Satori lays this out: flexbox only, every element with more than one child
 * needs display flex.
 */

export type HomeCardVariant = "current" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m" | "n" | "o" | "p" | "q" | "r" | "s" | "t" | "u";

export const HOME_CARD: HomeCardVariant = "u";

export const HOME_CARD_ALT =
  "Kyle Naranjo at kylenaranjo.cv: I build AI agents, data pipelines, and cloud infrastructure.";
export const HOME_CARD_SIZE = { width: 1200, height: 630 };

const PAPER = "#faf9f7";
const INK = "#1c1917";
const INK2 = "#57534e";
const LINE2 = "#d9d3cc";
const INK3 = "#78716c";
const INK4 = "#c3bcb5";
const CORAL = "#f5482d";

const ROLE = "Data Engineer II · Thinking Machines Data Science";

/** [word, coral], for the card that shipped before */
type Word = [string, boolean];

/** a run of text in one colour; spaces live inside the text (non-breaking, so satori keeps them) */
type Seg = [string, boolean];

const NB = "\u00a0";

/** the hero headline as three lines, "AI agents" in coral and its comma in ink, as on the hero */
const LINES: Seg[][] = [
  [[`I${NB}build${NB}`, false], [`AI${NB}agents`, true], [",", false]],
  [[`data${NB}pipelines,${NB}and`, false]],
  [[`cloud${NB}infrastructure.`, false]],
];

/** the card that shipped before the options, kept as it was for comparison */
const CURRENT_WORDS: Word[] = [
  ["I", false], ["build", false], ["AI", true], ["agents,", true], ["data", false],
  ["pipelines,", false], ["and", false], ["cloud", false], ["infrastructure.", false],
];

function Headline({ size, weight, tracking, lines, leading = 1, centre = false }: {
  size: number;
  weight: number;
  tracking: number;
  lines: Seg[][];
  leading?: number;
  centre?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: centre ? "center" : "flex-start", fontSize: size, fontWeight: weight, letterSpacing: tracking, lineHeight: leading }}>
      {lines.map((line, i) => (
        <div key={i} style={{ display: "flex", whiteSpace: "pre" }}>
          {line.map(([text, coral], j) => (
            // satori leaves a gap between runs; pull a lone comma back onto the word before it
            <span key={j} style={{ color: coral ? CORAL : INK, marginLeft: text === "," ? -size * 0.14 : 0 }}>
              {text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const photoSrc = (b64: string) => `data:image/png;base64,${b64}`;

function Current({ photo }: { photo: string }) {
  const words = CURRENT_WORDS;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: PAPER }}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "68px 64px 64px 76px",
          backgroundImage: `linear-gradient(to right, #eceae4 1px, transparent 1px), linear-gradient(to bottom, #eceae4 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      >
        <div style={{ width: 16, height: 16, background: CORAL, borderRadius: 4 }} />
        <div style={{ display: "flex", flexWrap: "wrap", fontSize: 54, fontWeight: 700, lineHeight: 1.06, letterSpacing: -1.6, color: INK }}>
          {words.map(([word, coral], i) => (
            <span key={i} style={{ color: coral ? CORAL : INK, marginRight: 13 }}>
              {word}
            </span>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: INK }}>Kyle Naranjo</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: INK2 }}>{ROLE}</div>
          <div style={{ fontSize: 22, fontWeight: 500, color: CORAL, marginTop: 6 }}>kylenaranjo.cv</div>
        </div>
      </div>
      <img src={photoSrc(photo)} width={541} height={630} alt="" style={{ objectFit: "cover" }} />
    </div>
  );
}

type Assets = { photo: string; face: string; avatar: string; kyllm: string; favicon: string };

/** a 12 px + mark where two frame rules cross, as on the site's ruled frame */
function Cross({ x, y }: { x: number; y: number }) {
  return (
    <div style={{ position: "absolute", left: x - 6, top: y - 6, width: 13, height: 13, display: "flex" }}>
      <div style={{ position: "absolute", left: 6, top: 0, width: 1, height: 13, background: INK4 }} />
      <div style={{ position: "absolute", left: 0, top: 6, width: 13, height: 1, background: INK4 }} />
    </div>
  );
}

/** a 1 px frame rule */
function Rule({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: LINE2 }} />;
}

/** the photo as a ruled cell inset from the card edge, + marks at its corners, as the hero's portrait cell */
const CELL = { x: 676, y: 24, w: 500, h: 582 };

function PhotoCell({ photo }: { photo: string }) {
  const c = CELL;
  return (
    <>
      <img src={photoSrc(photo)} width={c.w} height={c.h} alt="" style={{ position: "absolute", left: c.x, top: c.y, objectFit: "cover", objectPosition: "50% 30%" }} />
      <Rule x={c.x - 1} y={0} w={1} h={630} />
      <Rule x={c.x + c.w} y={0} w={1} h={630} />
      <Rule x={c.x - 24} y={c.y - 1} w={c.w + 48} h={1} />
      <Rule x={c.x - 24} y={c.y + c.h} w={c.w + 48} h={1} />
      <Cross x={c.x - 1} y={c.y - 1} />
      <Cross x={c.x + c.w} y={c.y - 1} />
      <Cross x={c.x - 1} y={c.y + c.h} />
      <Cross x={c.x + c.w} y={c.y + c.h} />
    </>
  );
}

/** the Ask KYLLM bar from the hero, with its first starter question */
function AskBar({ avatar, width }: { avatar: string; width: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", width, height: 72, padding: "0 12px 0 10px", background: "#fff", border: `1px solid ${LINE2}`, borderRadius: 999 }}>
      <img src={`data:image/png;base64,${avatar}`} width={52} height={52} alt="" style={{ borderRadius: 999 }} />
      <div style={{ flex: 1, marginLeft: 14, fontSize: 24, color: INK3, letterSpacing: -0.3 }}>Tell me more about Kyle</div>
      <div style={{ width: 44, height: 44, borderRadius: 999, background: CORAL, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </div>
    </div>
  );
}

/** F, Ask: name, the headline, and the Ask KYLLM bar beside the photo cell */
function AskCard({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 64, top: 0, width: 580, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4, color: INK }}>Kyle Naranjo</div>
        <div style={{ display: "flex", marginTop: 20 }}>
          <Headline size={64} weight={500} tracking={-2.1} lines={LINES} />
        </div>
        <div style={{ display: "flex", marginTop: 32 }}>
          <AskBar avatar={a.avatar} width={520} />
        </div>
      </div>
      <PhotoCell photo={a.photo} />
    </div>
  );
}

/** G, Companion: name and headline at left, KYLLM seated on the photo cell's bottom-left corner */
function Companion({ a }: { a: Assets }) {
  const k = 184;
  // kyllm.png's body spans 0.084 to 0.916 of its height and is centred across its width
  const left = CELL.x - k / 2;
  const top = CELL.y + CELL.h - k * 0.916;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 64, top: 150, width: 580, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4, color: INK }}>Kyle Naranjo</div>
        <div style={{ display: "flex", marginTop: 20 }}>
          <Headline size={64} weight={500} tracking={-2.1} lines={LINES} />
        </div>
      </div>
      <PhotoCell photo={a.photo} />
      {/* contact shadow, so the render sits on the rule */}
      <div
        style={{
          position: "absolute",
          left: CELL.x - 70,
          top: CELL.y + CELL.h - 10,
          width: 140,
          height: 20,
          background: "radial-gradient(ellipse at center, rgba(28,25,23,0.16) 0%, rgba(28,25,23,0) 70%)",
        }}
      />
      <img src={`data:image/png;base64,${a.kyllm}`} width={k} height={k} alt="" style={{ position: "absolute", left, top }} />
    </div>
  );
}

/** the face crop (kyle-face.png, 440 px square around the head), rounded on the img itself: satori does not clip children to a rounded parent */
function Face({ face, w, h, radius }: { face: string; w: number; h: number; radius: number }) {
  return <img src={photoSrc(face)} width={w} height={h} alt="" style={{ borderRadius: radius, objectFit: "cover", objectPosition: "50% 42%", flexShrink: 0 }} />;
}

const kyllmSrc = (b64: string) => `data:image/png;base64,${b64}`;

/** H, Inline: the headline set large across the card, the photo and KYLLM set into the lines as pills */
function Inline({ a }: { a: Assets }) {
  const size = 82;
  const pillH = 68;
  const pill = { marginLeft: 18, marginRight: 18, display: "flex" } as const;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px 56px", background: PAPER, color: INK }}>
      <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4 }}>Kyle Naranjo</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: size, fontWeight: 500, letterSpacing: -2.8, lineHeight: 1.08 }}>
        <div style={{ display: "flex", alignItems: "center", whiteSpace: "pre" }}>
          <span>I</span>
          <div style={pill}><Face face={a.face} w={124} h={pillH} radius={999} /></div>
          <span>{`build${NB}`}</span>
          <span style={{ color: CORAL }}>{`AI${NB}agents`}</span>
          <span style={{ marginLeft: -size * 0.14 }}>,</span>
        </div>
        <div style={{ display: "flex", whiteSpace: "pre" }}>{`data${NB}pipelines,${NB}and`}</div>
        <div style={{ display: "flex", alignItems: "center", whiteSpace: "pre" }}>
          <span>{`cloud${NB}infrastructure.`}</span>
          <img src={kyllmSrc(a.kyllm)} width={104} height={104} alt="" style={{ marginLeft: 14, marginTop: -8 }} />
        </div>
      </div>
      <div style={{ fontSize: 24, color: INK3 }}>kylenaranjo.cv</div>
    </div>
  );
}

/** I, Chat: the photo cell, and a KYLLM exchange where the answer is the tagline */
function Chat({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 64, top: 0, width: 560, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4 }}>Kyle Naranjo</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 44 }}>
          <div style={{ padding: "14px 24px", borderRadius: 26, background: "#efece8", fontSize: 26, color: INK, letterSpacing: -0.3 }}>What does Kyle build?</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", marginTop: 28 }}>
          <img src={kyllmSrc(a.avatar)} width={52} height={52} alt="" style={{ borderRadius: 999, marginTop: 4 }} />
          <div style={{ display: "flex", marginLeft: 18 }}>
            <Headline
              size={46}
              weight={500}
              tracking={-1.4}
              leading={1.12}
              lines={[
                [[`He${NB}builds${NB}`, false], [`AI${NB}agents`, true], [",", false]],
                [[`data${NB}pipelines,${NB}and`, false]],
                [[`cloud${NB}infrastructure.`, false]],
              ]}
            />
          </div>
        </div>
      </div>
      <PhotoCell photo={a.photo} />
    </div>
  );
}

/** J, Centred: a round portrait with KYLLM beside it, name and headline centred inside the ruled frame */
function Centred({ a }: { a: Assets }) {
  const d = 208;
  const k = 132;
  const cx = 600;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <Rule x={0} y={24} w={1200} h={1} />
      <Rule x={0} y={605} w={1200} h={1} />
      <Rule x={24} y={0} w={1} h={630} />
      <Rule x={1175} y={0} w={1} h={630} />
      <Cross x={24} y={24} />
      <Cross x={1175} y={24} />
      <Cross x={24} y={605} />
      <Cross x={1175} y={605} />
      <div style={{ position: "absolute", left: cx - d / 2, top: 70, display: "flex" }}>
        <Face face={a.face} w={d} h={d} radius={999} />
      </div>
      <img src={kyllmSrc(a.kyllm)} width={k} height={k} alt="" style={{ position: "absolute", left: cx + d / 2 - 28, top: 70 + d - k * 0.916 }} />
      <div style={{ position: "absolute", left: 0, top: 70 + d + 34, width: 1200, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4 }}>Kyle Naranjo</div>
        <div style={{ display: "flex", marginTop: 14, alignItems: "center", flexDirection: "column" }}>
          <Headline
            size={52}
            weight={500}
            tracking={-1.7}
            leading={1.1}
            centre
            lines={[
              [[`I${NB}build${NB}`, false], [`AI${NB}agents`, true], [",", false], [`${NB}data${NB}pipelines,`, false]],
              [[`and${NB}cloud${NB}infrastructure.`, false]],
            ]}
          />
        </div>
      </div>
    </div>
  );
}

/** K, Name First: a large name, the headline under it, a tall photo, and KYLLM inviting a question */
function NameFirst({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 64, top: 72, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 104, fontWeight: 500, letterSpacing: -4.2, lineHeight: 1 }}>Kyle Naranjo</div>
        <div style={{ display: "flex", marginTop: 28, color: INK2 }}>
          <Headline
            size={40}
            weight={400}
            tracking={-0.9}
            leading={1.2}
            lines={[
              [[`I${NB}build${NB}`, false], [`AI${NB}agents`, true], [",", false], [`${NB}data${NB}pipelines,`, false]],
              [[`and${NB}cloud${NB}infrastructure.`, false]],
            ]}
          />
        </div>
      </div>
      <div style={{ position: "absolute", left: 64, bottom: 56, display: "flex", alignItems: "center" }}>
        <img src={kyllmSrc(a.kyllm)} width={96} height={96} alt="" />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 12 }}>
          <div style={{ fontSize: 24, fontWeight: 500 }}>Ask KYLLM about my work</div>
          <div style={{ fontSize: 22, color: INK3, marginTop: 2 }}>kylenaranjo.cv</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 806, top: 40, display: "flex" }}>
        <img src={photoSrc(a.photo)} width={354} height={550} alt="" style={{ borderRadius: 28, objectFit: "cover", objectPosition: "55% 50%" }} />
      </div>
    </div>
  );
}

/** the ruled frame inset 24 px from the card edge, with + marks where rules cross; `xs` adds vertical rules inside it */
function Frame({ xs = [] }: { xs?: number[] }) {
  const v = [24, ...xs, 1175];
  return (
    <>
      <Rule x={0} y={24} w={1200} h={1} />
      <Rule x={0} y={605} w={1200} h={1} />
      {v.map((x) => (
        <Rule key={`r${x}`} x={x} y={0} w={1} h={630} />
      ))}
      {v.flatMap((x) => [<Cross key={`t${x}`} x={x} y={24} />, <Cross key={`b${x}`} x={x} y={605} />])}
    </>
  );
}

/** a soft contact shadow under KYLLM, centred on x, on the line y */
function Shadow({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - 10,
        width: w,
        height: 20,
        background: "radial-gradient(ellipse at center, rgba(28,25,23,0.16) 0%, rgba(28,25,23,0) 70%)",
      }}
    />
  );
}

/** KYLLM with its body's base on y, centred on x (the body spans 0.084 to 0.916 of kyllm.png's height) */
function Kyllm({ src, k, x, y }: { src: string; k: number; x: number; y: number }) {
  return (
    <>
      <Shadow x={x} y={y} w={k * 0.8} />
      <img src={kyllmSrc(src)} width={k} height={k} alt="" style={{ position: "absolute", left: x - k / 2, top: y - k * 0.916 }} />
    </>
  );
}

/** L, Duo: two ruled cells, the photo in one and KYLLM in the other, name and domain only */
function Duo({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <img src={photoSrc(a.photo)} width={575} height={580} alt="" style={{ position: "absolute", left: 25, top: 25, objectFit: "cover", objectPosition: "50% 35%" }} />
      <Frame xs={[600]} />
      <div style={{ position: "absolute", left: 648, top: 72, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 56, fontWeight: 500, letterSpacing: -2 }}>Kyle Naranjo</div>
        <div style={{ fontSize: 26, color: INK3, marginTop: 8 }}>kylenaranjo.cv</div>
      </div>
      <Kyllm src={a.kyllm} k={300} x={888} y={605} />
    </div>
  );
}

const STARTERS = ["What do you do?", "What's your stack?", "Can I see your CV?"];

/** M, Starters: the name, then KYLLM with the starter questions from the hero's Ask panel, beside the photo cell */
function Starters({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 64, top: 0, width: 570, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ fontSize: 76, fontWeight: 500, letterSpacing: -2.8, lineHeight: 1 }}>Kyle Naranjo</div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 48 }}>
          <img src={kyllmSrc(a.avatar)} width={48} height={48} alt="" style={{ borderRadius: 999 }} />
          <div style={{ fontSize: 26, color: INK2, marginLeft: 14 }}>Ask KYLLM about my work</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", marginTop: 18 }}>
          {STARTERS.map((q) => (
            <div key={q} style={{ display: "flex", padding: "12px 22px", marginRight: 12, marginBottom: 12, borderRadius: 999, background: "#fff", border: `1px solid ${LINE2}`, fontSize: 24, letterSpacing: -0.3 }}>
              {q}
            </div>
          ))}
        </div>
      </div>
      <PhotoCell photo={a.photo} />
    </div>
  );
}

/** N, Poster: the name in two large lines, the photo bleeding off the right edge, KYLLM on the seam */
function Poster({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <img src={photoSrc(a.photo)} width={560} height={630} alt="" style={{ position: "absolute", left: 640, top: 0, objectFit: "cover", objectPosition: "50% 30%" }} />
      <div style={{ position: "absolute", left: 64, top: 64, fontSize: 26, color: INK3 }}>kylenaranjo.cv</div>
      <div style={{ position: "absolute", left: 58, top: 136, display: "flex", flexDirection: "column", fontSize: 150, fontWeight: 500, letterSpacing: -6.5, lineHeight: 0.96 }}>
        <div>Kyle</div>
        <div>Naranjo</div>
      </div>
      <Kyllm src={a.kyllm} k={176} x={640} y={592} />
    </div>
  );
}

/** O, Badge: a round portrait with KYLLM beside it, the name and domain centred in the ruled frame */
function Badge({ a }: { a: Assets }) {
  const d = 260;
  const top = 80;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <Frame />
      <div style={{ position: "absolute", left: 600 - d / 2, top, display: "flex" }}>
        <Face face={a.face} w={d} h={d} radius={999} />
      </div>
      <Kyllm src={a.kyllm} k={160} x={600 + d / 2 + 30} y={top + d} />
      <div style={{ position: "absolute", left: 0, top: top + d + 40, width: 1200, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ fontSize: 76, fontWeight: 500, letterSpacing: -2.8, lineHeight: 1 }}>Kyle Naranjo</div>
        <div style={{ fontSize: 26, color: INK3, marginTop: 16 }}>kylenaranjo.cv</div>
      </div>
    </div>
  );
}

/** an up-right arrow, the site's external-link mark */
function ArrowUpRight({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}

/** the left block of P and Q: a link line, 48 px of space, then the headline */
function LinkAndHeadline({ link }: { link: React.ReactElement }) {
  return (
    <div style={{ position: "absolute", left: 72, top: 0, width: 600, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
      <div style={{ display: "flex" }}>{link}</div>
      <div style={{ display: "flex", marginTop: 48 }}>
        <Headline size={66} weight={500} tracking={-2.2} lines={LINES} />
      </div>
    </div>
  );
}

/** P, Address: favicon and a coral-underlined address over the headline, the photo as a rounded tile */
function Address({ a }: { a: Assets }) {
  const link = (
    <div style={{ display: "flex", alignItems: "center" }}>
      <img src={kyllmSrc(a.favicon)} width={44} height={44} alt="" />
      <div style={{ display: "flex", marginLeft: 14, paddingBottom: 3, borderBottom: `3px solid ${CORAL}`, fontSize: 30, fontWeight: 500, letterSpacing: -0.4 }}>kylenaranjo.cv</div>
      <div style={{ display: "flex", marginLeft: 8 }}>
        <ArrowUpRight size={26} color={CORAL} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <LinkAndHeadline link={link} />
      <img src={photoSrc(a.photo)} width={440} height={550} alt="" style={{ position: "absolute", left: 720, top: 40, borderRadius: 28, objectFit: "cover", objectPosition: "55% 40%" }} />
    </div>
  );
}

/** Q, Address Pill: the address as a white pill with the favicon and an arrow, the photo bleeding off the right edge */
function AddressPill({ a }: { a: Assets }) {
  const link = (
    <div style={{ display: "flex", alignItems: "center", height: 64, padding: "0 22px 0 10px", borderRadius: 999, background: "#fff", border: `1px solid ${LINE2}`, boxShadow: "0 1px 2px rgba(28,25,23,0.06)" }}>
      <img src={kyllmSrc(a.favicon)} width={44} height={44} alt="" />
      <div style={{ marginLeft: 12, fontSize: 28, fontWeight: 500, letterSpacing: -0.3 }}>kylenaranjo.cv</div>
      <div style={{ display: "flex", marginLeft: 12 }}>
        <ArrowUpRight size={24} color={CORAL} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <LinkAndHeadline link={link} />
      <img src={photoSrc(a.photo)} width={500} height={630} alt="" style={{ position: "absolute", left: 700, top: 0, objectFit: "cover", objectPosition: "50% 35%" }} />
    </div>
  );
}

/** the favicon and the address over a solid coral underline; 30 px Geist 500 sets "kylenaranjo.cv" about 204 px wide */
function UnderlinedLink({ favicon, arrow = false }: { favicon: string; arrow?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <img src={kyllmSrc(favicon)} width={44} height={44} alt="" />
      <div style={{ display: "flex", flexDirection: "column", marginLeft: 14 }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.4, lineHeight: 1.2 }}>kylenaranjo.cv</div>
        <div style={{ width: 204, height: 3, marginTop: 5, background: CORAL }} />
      </div>
      {arrow && (
        <div style={{ display: "flex", marginLeft: 10, marginBottom: 8 }}>
          <ArrowUpRight size={26} color={CORAL} />
        </div>
      )}
    </div>
  );
}

/** the photo square-cornered and bleeding off the top, right, and bottom edges, as in Q */
function BleedPhoto({ photo }: { photo: string }) {
  return <img src={photoSrc(photo)} width={480} height={630} alt="" style={{ position: "absolute", left: 720, top: 0, objectFit: "cover", objectPosition: "50% 35%" }} />;
}

/** R, Underlined Link: link and headline stacked and centred, the headline at 60 px */
function LinkCentred({ a, arrow = false }: { a: Assets; arrow?: boolean }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 72, top: 0, width: 610, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <UnderlinedLink favicon={a.favicon} arrow={arrow} />
        <div style={{ display: "flex", marginTop: 72 }}>
          <Headline size={60} weight={500} tracking={-2} leading={1.06} lines={LINES} />
        </div>
      </div>
      <BleedPhoto photo={a.photo} />
    </div>
  );
}

/** S, Anchored: the link at the top edge, the headline set on the bottom margin */
function LinkAnchored({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 72, top: 64, width: 610, height: 502, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <UnderlinedLink favicon={a.favicon} />
        <Headline size={60} weight={500} tracking={-2} leading={1.06} lines={LINES} />
      </div>
      <BleedPhoto photo={a.photo} />
    </div>
  );
}

/** T, Lead-in: "I build" as a smaller lead-in, then the three things one per line */
function LinkList({ a }: { a: Assets }) {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", background: PAPER, color: INK }}>
      <div style={{ position: "absolute", left: 72, top: 0, width: 610, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <UnderlinedLink favicon={a.favicon} />
        <div style={{ fontSize: 30, color: INK2, letterSpacing: -0.5, marginTop: 72 }}>I build</div>
        <div style={{ display: "flex", marginTop: 6 }}>
          <Headline
            size={60}
            weight={500}
            tracking={-2}
            leading={1.06}
            lines={[[[`AI${NB}agents`, true], [",", false]], [[`data${NB}pipelines,${NB}and`, false]], [[`cloud${NB}infrastructure.`, false]]]}
          />
        </div>
      </div>
      <BleedPhoto photo={a.photo} />
    </div>
  );
}

export async function renderHomeCard(variant: HomeCardVariant = HOME_CARD): Promise<ImageResponse> {
  const read = (f: string) => readFile(join(process.cwd(), "app/_og", f), "base64");
  const [fonts, photo, face, avatar, kyllm, favicon] = await Promise.all([
    geistFonts(variant === "current" ? [500, 700] : [400, 500]),
    // Same card photo as the hero: true-colour Kyle over the two-tone coral dither.
    read("kyle-card.png"),
    read("kyle-face.png"),
    read("kyllm-avatar.png"),
    read("kyllm.png"),
    // app/icon.png at 128 px, the tab icon the site ships
    read("favicon.png"),
  ]);
  const a: Assets = { photo, face, avatar, kyllm, favicon };
  const bodies: Record<HomeCardVariant, React.ReactElement> = {
    current: <Current photo={photo} />,
    f: <AskCard a={a} />,
    g: <Companion a={a} />,
    h: <Inline a={a} />,
    i: <Chat a={a} />,
    j: <Centred a={a} />,
    k: <NameFirst a={a} />,
    l: <Duo a={a} />,
    m: <Starters a={a} />,
    n: <Poster a={a} />,
    o: <Badge a={a} />,
    p: <Address a={a} />,
    q: <AddressPill a={a} />,
    r: <LinkCentred a={a} />,
    s: <LinkAnchored a={a} />,
    t: <LinkList a={a} />,
    u: <LinkCentred a={a} arrow />,
  };
  const body = bodies[variant];
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", fontFamily: fonts ? "Geist" : "sans-serif" }}>{body}</div>,
    { ...HOME_CARD_SIZE, fonts },
  );
}
