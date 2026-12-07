import type { Metadata } from "next";
import { BrandRoot } from "../../_brand/kit";
import { Options } from "./Options";
import c from "../kyllm-loader/compare.module.css";

export const metadata: Metadata = { title: "KYLLM Step Labels | Samples", robots: { index: false, follow: false } };

/** /samples/kyllm-step-labels: what to call the model's turn after a tool returns, now "Reading What It Found". */
export default function Page() {
  return (
    <BrandRoot className={c.page}>
      <h1 className={c.title}>Step After a Tool Returns</h1>
      <p className={c.lede}>Each option shows the same answer, a localhost run that read Wishlist and drew a diagram. Only the step between the read and the diagram differs.</p>
      <Options />
    </BrandRoot>
  );
}
