import { renderHomeCard, type HomeCardVariant } from "../../../../_og/homeCard";

const VARIANTS: HomeCardVariant[] = ["current", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u"];

/** /samples/share-card/img/<variant>: one home card option as a PNG */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!VARIANTS.includes(id as HomeCardVariant)) return new Response("Not found", { status: 404 });
  return renderHomeCard(id as HomeCardVariant);
}
