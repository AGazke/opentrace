import type { Gap, TransparencyScore } from "@/lib/types";
import { realValues, type EvaluatedProduct } from "@/lib/off/evaluate";
import type { OffProduct } from "@/lib/off/product";

interface Criterion {
  field: string; // Open Food Facts field name
  label: string; // shown in the app
  weight: number;
  fulfilled: (product: OffProduct, evaluated: EvaluatedProduct) => boolean;
}

const hasText = (value: string | undefined) => value !== undefined && realValues([value]).length > 0;

/** Weights and reasons: SPEC.md section 8. The weights add up to 100. */
export const SCORE_CRITERIA: Criterion[] = [
  {
    field: "origins_tags",
    label: "Herkunft der Zutaten",
    weight: 25,
    fulfilled: (_, evaluated) => evaluated.originCountries.length > 0,
  },
  {
    field: "manufacturing_places_tags",
    label: "Produktionsort",
    weight: 20,
    fulfilled: (_, evaluated) => evaluated.hasManufacturingPlace,
  },
  {
    field: "emb_codes_tags",
    label: "Betriebscode / Verpacker",
    weight: 15,
    fulfilled: (_, evaluated) => evaluated.hasPackerCode,
  },
  {
    field: "brands",
    label: "Hersteller / Marke",
    weight: 10,
    fulfilled: (product) => hasText(product.brands),
  },
  {
    field: "packaging_tags",
    label: "Verpackung",
    weight: 10,
    fulfilled: (product) => realValues(product.packagingTags).length > 0,
  },
  {
    field: "labels_tags",
    label: "Labels / Zertifikate",
    weight: 10,
    fulfilled: (product) => realValues(product.labelsTags).length > 0,
  },
  {
    field: "ingredients_text",
    label: "Zutatenliste",
    weight: 5,
    fulfilled: (product) => hasText(product.ingredientsText),
  },
  {
    field: "product_quantity",
    label: "Menge",
    weight: 5,
    fulfilled: (product) => (product.productQuantity ?? 0) > 0,
  },
];

export function scoreProduct(product: OffProduct, evaluated: EvaluatedProduct): TransparencyScore {
  let value = 0;
  const fulfilled: string[] = [];
  const gaps: Gap[] = [];
  for (const { field, label, weight, fulfilled: isFulfilled } of SCORE_CRITERIA) {
    if (isFulfilled(product, evaluated)) {
      value += weight;
      fulfilled.push(field);
    } else {
      gaps.push({ field, label, weight });
    }
  }
  return { value, fulfilled, gaps };
}
