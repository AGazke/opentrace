import { DEFAULT_SALE_LOCATION } from "@/lib/config";
import type { Station, SupplyChain } from "@/lib/types";
import { estimateLeg, totalRange, type LegEnd } from "@/lib/co2";
import { COUNTRIES } from "@/lib/geo/countries";
import { continentAt } from "@/lib/geo/distance";
import { evaluateProduct, type EvaluatedProduct } from "@/lib/off/evaluate";
import type { OffProduct } from "@/lib/off/product";
import { checkOrigin } from "@/lib/rules";
import { scoreProduct } from "@/lib/score";

export interface SaleLocation {
  coords: [number, number]; // [lon, lat]
  precision: "user" | "default";
  place?: string; // nearest town, only for "user"
}

/** Point of sale if the user does not share a location. */
export const DEFAULT_SALE: SaleLocation = {
  coords: DEFAULT_SALE_LOCATION.coords,
  precision: "default",
};

/** Why there is no CO2 total. The UI turns this into a sentence. */
export type TotalBlocker =
  | "quantity-missing"
  | "quantity-not-in-grams" // e.g. millilitres, not converted in the MVP
  | "origin-missing"
  | "origin-not-recognised" // at least one origin entry is unknown
  | "processing-missing"; // no way from the origin to the point of sale

function quantityInGrams(product: OffProduct): number | undefined {
  return product.productQuantityUnit === "g" ? product.productQuantity : undefined;
}

function findBlockers(product: OffProduct, evaluated: EvaluatedProduct): TotalBlocker[] {
  const blockers: TotalBlocker[] = [];
  if (product.productQuantity === undefined) blockers.push("quantity-missing");
  else if (quantityInGrams(product) === undefined) blockers.push("quantity-not-in-grams");
  if (evaluated.originCountries.length === 0 && evaluated.unparsed.every((u) => u.field !== "origins_tags")) {
    blockers.push("origin-missing");
  } else if (!evaluated.originsComplete) {
    blockers.push("origin-not-recognised");
  }
  if (!evaluated.processing && !evaluated.packerCountry) blockers.push("processing-missing");
  return blockers;
}

/** Reasons why buildSupplyChain gives no co2eTotal. Empty if there is one. */
export function co2TotalBlockers(product: OffProduct): TotalBlocker[] {
  return findBlockers(product, evaluateProduct(product));
}

export type PlacedStation = Station & { coords: [number, number] };

function countryStation(
  role: "origin" | "processing" | "packing",
  id: string,
  country: string,
  sourceField: string,
): PlacedStation {
  const { name, coords } = COUNTRIES[country];
  return { id, role, label: name, country, coords, precision: "country", source: "data", sourceField };
}

/** Processing site, or the packer if no processing site is known (SPEC.md section 6). */
function hubStation(evaluated: EvaluatedProduct): PlacedStation | undefined {
  const { processing, packerCountry } = evaluated;
  if (processing) {
    const { country, place } = processing;
    const station = countryStation("processing", "processing", country, "manufacturing_places_tags");
    return place
      ? { ...station, label: place.label, coords: place.coords, precision: place.precision }
      : station;
  }
  return packerCountry
    ? countryStation("packing", "packing", packerCountry, "emb_codes_tags")
    : undefined;
}

const roundToTenth = (value: number) => Math.round(value * 10) / 10;

export function saleStation(sale: SaleLocation): PlacedStation {
  if (sale.precision === "default") {
    return {
      id: "sale",
      role: "sale",
      label: DEFAULT_SALE_LOCATION.label,
      country: "DE",
      coords: sale.coords,
      precision: "default",
      source: "assumption",
    };
  }
  return {
    id: "sale",
    role: "sale",
    label: sale.place ? `Dein Standort nahe ${sale.place}` : "Dein Standort",
    // Rounded to 0.1 degrees (about 10 km) so the exact position is never used.
    coords: [roundToTenth(sale.coords[0]), roundToTenth(sale.coords[1])],
    precision: "user",
    source: "data",
  };
}

export function toLegEnd({ id, country, coords }: PlacedStation): LegEnd {
  return { id, coords, continent: country ? COUNTRIES[country].continent : continentAt(coords) };
}

/** Builds stations, legs, CO2 range and score. Pure and synchronous, runs in the browser. */
export function buildSupplyChain(product: OffProduct, sale: SaleLocation): SupplyChain {
  const evaluated = evaluateProduct(product);
  const origins = evaluated.originCountries.map((country) =>
    countryStation("origin", `origin-${country}`, country, "origins_tags"),
  );
  const hub = hubStation(evaluated);
  const point = saleStation(sale);

  // Without a hub the way is unknown. No line is invented from the origin to the shop.
  const toHub = hub ? origins.map((origin) => estimateLeg(toLegEnd(origin), toLegEnd(hub))) : [];
  const toSale = hub ? [estimateLeg(toLegEnd(hub), toLegEnd(point))] : [];

  const quantityG = quantityInGrams(product);
  const co2eTotal =
    quantityG !== undefined && findBlockers(product, evaluated).length === 0
      ? totalRange(toHub.map((leg) => [leg, ...toSale]), quantityG)
      : undefined;

  return {
    product: {
      ean: product.ean,
      name: product.name,
      brand: product.brands,
      quantityG,
      sourceUrl: `https://world.openfoodfacts.org/product/${product.ean}`,
    },
    stations: [...origins, ...(hub ? [hub] : []), point],
    legs: [...toHub, ...toSale],
    co2eTotal,
    unparsed: evaluated.unparsed,
    score: scoreProduct(product, evaluated),
    originCheck: checkOrigin(product, evaluated),
    dataset: "openfoodfacts",
  };
}
