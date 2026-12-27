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
  { ean: "3760091722508", label: "Ethiquable 85 % Madagaskar" },
  { ean: "8076809513746", label: "Barilla Pesto alla Genovese" },
  { ean: "3017620422003", label: "Nutella" }, // counterexample with many gaps
] as const;
