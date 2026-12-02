import Link from "next/link";
import { BrandRoot, Button } from "../kit";
import { sectionEnabled } from "../../flags";
import s from "./notFound.module.css";

/**
 * The 404 page and its options. app/not-found.tsx renders NOT_FOUND_VARIANT;
 * /samples/not-found/<variant> renders each one full page. Server-rendered,
 * no client JavaScript and no call to the KYLLM backend, so dead links and
 * scanners cost nothing.
 */

export type NotFoundVariant = "centre" | "rows";

export const NOT_FOUND_VARIANT: NotFoundVariant = "centre";

type Dest = { href: string; label: string; note: string };

function destinations(): Dest[] {
  const all: (Dest & { on: boolean })[] = [
    { href: "/", label: "Home", note: "Experience, skills, and how to reach me", on: true },
    { href: "/projects", label: "Projects", note: "Products and research I have built", on: sectionEnabled("projects") },
    { href: "/blog", label: "Writing", note: "Posts on evals, data, and math", on: sectionEnabled("writing") },
  ];
  return all.filter((d) => d.on);
}

function TopBar() {
  return (
    <header className={s.bar}>
      <Link href="/" className={s.name}>
        Kyle Naranjo
      </Link>
    </header>
  );
}

function Centre() {
  const projects = sectionEnabled("projects");
  return (
    <main className={s.centre}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.mascot} src="/kyllm/motion/kyllm-sorry.webp" alt="" width={96} height={96} />
      <h1 className={s.title}>Page Not Found</h1>
      <p className={s.body}>The link may be out of date, or the page may have moved.</p>
      <div className={s.actions}>
        <Button href="/">Back to Home</Button>
        {projects ? (
          <Button href="/projects" variant="secondary">
            View Projects
          </Button>
        ) : null}
      </div>
    </main>
  );
}

function Rows() {
  return (
    <main className={s.rowsWrap}>
      <div className={s.code}>
        <span aria-hidden="true">404</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kyllm/motion/kyllm-sorry.webp" alt="" width={64} height={64} />
      </div>
      <h1 className={s.title}>Page Not Found</h1>
      <p className={s.body}>Here is everything on the site.</p>
      <ol className={s.rows}>
        {destinations().map((d, i) => (
          <li key={d.href}>
            <Link href={d.href} className={s.row}>
              <span className={s.num}>{String(i + 1).padStart(2, "0")}</span>
              <span className={s.label}>{d.label}</span>
              <span className={s.note}>{d.note}</span>
              <span className={s.arrow} aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}

export function NotFoundView({ variant = NOT_FOUND_VARIANT }: { variant?: NotFoundVariant }) {
  return (
    <BrandRoot className={s.page}>
      <TopBar />
      {variant === "rows" ? <Rows /> : <Centre />}
    </BrandRoot>
  );
}
