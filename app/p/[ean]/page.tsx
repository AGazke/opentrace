import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, ProductResult } from "@/components/ProductResult";

export const metadata: Metadata = {
  title: "Herkunfts-Check | OpenTrace",
  description: "Was zur Herkunft eines Produkts angegeben ist, was angegeben sein muss und was fehlt.",
};

/**
 * The server sends the same page for every number. The browser reads the number
 * from the URL, loads the product and builds the chain (SPEC.md section 4).
 */
export default function ProductPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ProductResult />
    </Suspense>
  );
}
