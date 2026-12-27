/** Shared constants. Change only on `main`. */

/** User-Agent for Open Food Facts (SPEC.md section 4). */
export const USER_AGENT = "OpenTrace/0.1 (https://github.com/AGazke/opentrace)";

/** Default sale location if the user does not share their position (SPEC.md section 6). */
export const DEFAULT_SALE_LOCATION = {
  label: "Niederdorla (Mittelpunkt Deutschlands)",
  coords: [10.45, 51.16] as [number, number], // [lon, lat]
};

/** Example products for the start page and test fixtures (SPEC.md section 14). */
export const EXAMPLE_PRODUCTS = [
  { ean: "20095291", label: "J. D. Gross Zartbitter" },
  { ean: "8001250220011", label: "De Cecco Olivenöl" }, // only "EU" is stated
  { ean: "4023300900906", label: "Langnese Wildblütenhonig" }, // origin required, no entry
  { ean: "3017620422003", label: "Nutella" }, // counterexample with many gaps
] as const;
