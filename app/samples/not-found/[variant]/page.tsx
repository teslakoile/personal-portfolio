import { notFound } from "next/navigation";
import { NotFoundView, type NotFoundVariant } from "../../../_brand/notFound/NotFoundView";

const VARIANTS: NotFoundVariant[] = ["centre", "rows"];

/** /samples/not-found/<variant>: one 404 option, full page */
export default async function NotFoundSample({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!VARIANTS.includes(variant as NotFoundVariant)) notFound();
  return <NotFoundView variant={variant as NotFoundVariant} />;
}
