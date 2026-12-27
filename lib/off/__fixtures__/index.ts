import type { OffProduct } from "@/lib/off/product";
import { normalizeProduct } from "@/lib/off/product";
import alproCoconut from "./alpro-coconut.json";
import barillaPesto from "./barilla-pesto.json";
import ethiquable from "./ethiquable.json";
import jdGross from "./jd-gross.json";
import nutella from "./nutella.json";

/** Real Open Food Facts responses, unchanged. Each file names its date and URL. */
export const RESPONSES = { alproCoconut, barillaPesto, ethiquable, jdGross, nutella };

export function fixtureProduct(name: keyof typeof RESPONSES): OffProduct {
  const { product } = RESPONSES[name].response;
  return normalizeProduct(product, product.code);
}

/** Made-up product for single rules. Not real data. */
export function syntheticProduct(fields: Partial<OffProduct>): OffProduct {
  return {
    ean: "00000000",
    categoriesTags: [],
    originsTags: [],
    manufacturingPlacesTags: [],
    embCodesTags: [],
    packagingTags: [],
    labelsTags: [],
    ...fields,
  };
}
