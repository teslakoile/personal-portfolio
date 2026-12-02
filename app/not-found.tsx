import type { Metadata } from "next";
import { NotFoundView } from "./_brand/notFound/NotFoundView";

// Every unmatched URL and every notFound() call lands here. Options: /samples/not-found/<variant>.
export const metadata: Metadata = { title: "Page Not Found | Kyle Naranjo", robots: { index: false } };

export default function NotFound() {
  return <NotFoundView />;
}
