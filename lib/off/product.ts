/** Normalised Open Food Facts product, as returned by /api/product/[ean]. */
export interface OffProduct {
  ean: string;
  name?: string;
  brands?: string;
  quantity?: string; // as printed, e.g. "125.0 g"
  productQuantity?: number; // in productQuantityUnit
  productQuantityUnit?: string; // "g" or "ml"
  ingredientsText?: string;
  categoriesTags: string[];
  originsTags: string[];
  manufacturingPlacesTags: string[];
  embCodesTags: string[];
  packagingTags: string[];
  labelsTags: string[];
}

/** Only what the chain and the score need (docs/agents/A-data.md). */
export const OFF_FIELDS = [
  "code",
  "product_name",
  "brands",
  "quantity",
  "product_quantity",
  "product_quantity_unit",
  "ingredients_text",
  "categories_tags",
  "origins_tags",
  "manufacturing_places_tags",
  "emb_codes_tags",
  "packaging_tags",
  "labels_tags",
] as const;

const EAN_PATTERN = /^[0-9]{8,14}$/;

export function isValidEan(ean: string): boolean {
  return EAN_PATTERN.test(ean);
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

function list(value: unknown): string[] {
  return Array.isArray(value) ? value.flatMap((item) => text(item) ?? []) : [];
}

function positiveNumber(value: unknown): number | undefined {
  // Some products carry the number as a string.
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) && number > 0
    ? number
    : undefined;
}

/** Maps the raw `product` object to OffProduct. Unknown or malformed fields stay empty. */
export function normalizeProduct(raw: Record<string, unknown>, requestedEan: string): OffProduct {
  const code = text(raw.code);
  return {
    // OFF may return a shorter code than requested (leading zeros).
    ean: code && isValidEan(code) ? code : requestedEan,
    name: text(raw.product_name),
    brands: text(raw.brands),
    quantity: text(raw.quantity),
    productQuantity: positiveNumber(raw.product_quantity),
    productQuantityUnit: text(raw.product_quantity_unit)?.toLowerCase(),
    ingredientsText: text(raw.ingredients_text),
    categoriesTags: list(raw.categories_tags),
    originsTags: list(raw.origins_tags),
    manufacturingPlacesTags: list(raw.manufacturing_places_tags),
    embCodesTags: list(raw.emb_codes_tags),
    packagingTags: list(raw.packaging_tags),
    labelsTags: list(raw.labels_tags),
  };
}
