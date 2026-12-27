import type { UnparsedValue } from "@/lib/types";
import { COUNTRIES } from "@/lib/geo/countries";
import { findGeoMatches, normalizeName, stripLanguagePrefix, type GeoMatch } from "@/lib/geo/match";
import type { OffProduct } from "./product";

/**
 * Data checks of SPEC.md section 6. The chain and the score both use this result,
 * so a value can never count in one and be rejected in the other.
 */
export interface EvaluatedProduct {
  /** Distinct recognised origin countries, in source order. */
  originCountries: string[];
  /** True if there is at least one origin entry and every one of them was recognised. */
  originsComplete: boolean;
  /** True if at least one place or country was recognised, even if they contradict. */
  hasManufacturingPlace: boolean;
  /** The one processing location. Missing if unknown or if several countries are named. */
  processing?: GeoMatch;
  hasPackerCode: boolean;
  /** Country of the packer codes. Missing if there are none or they contradict. */
  packerCountry?: string;
  unparsed: UnparsedValue[];
}

const PLACEHOLDERS = new Set([
  "", // also "-" and "?" after normalisation
  "unknown",
  "unspecified",
  "not specified",
  "none",
  "n a",
  "unbekannt",
  "keine angabe",
  "inconnu",
]);

/** Drops placeholders such as "en:unknown": they count as missing. */
export function realValues(values: string[]): string[] {
  return values.filter((value) => !PLACEHOLDERS.has(normalizeName(stripLanguagePrefix(value))));
}

/** Country prefixes in packer codes that differ from ISO 3166-1. */
const PACKER_PREFIXES: Record<string, string> = { EL: "GR", UK: "GB" };

/**
 * Country of a packer code, or undefined if the text is not one. Accepted forms:
 * - EU identification mark: country, number, EC suffix ("DE BY 123 EG", "de-by-123-ec").
 *   The suffix is the abbreviation of "European Community" in the local language.
 * - French "EMB" code: EMB, five-character commune code, optional letters ("EMB 32013A").
 */
export function packerCodeCountry(code: string): string | undefined {
  const text = normalizeName(code).toUpperCase();
  if (/^EMB ?\d[\dAB]\d{3} ?[A-Z]{0,2}$/.test(text)) return "FR";
  const match = /^([A-Z]{2}) (?=.*\d)[A-Z\d ]+ (?:EG|EC|CE|EK|EF|EB|EY|ES|EU|WE)$/.exec(text);
  if (!match) return undefined;
  const country = PACKER_PREFIXES[match[1]] ?? match[1];
  return country in COUNTRIES ? country : undefined;
}

export function evaluateProduct(product: OffProduct): EvaluatedProduct {
  const unparsed: UnparsedValue[] = [];
  const reject = (field: string, values: string[]) => {
    for (const value of new Set(values)) unparsed.push({ field, value });
  };

  // Origins. Country groups such as "en:european-union" match no country and are rejected here.
  const origins = realValues(product.originsTags).map((tag) => ({
    tag,
    matches: findGeoMatches(tag),
  }));
  const unknownOrigins = origins.filter(({ matches }) => matches.length === 0);
  reject("origins_tags", unknownOrigins.map(({ tag }) => tag));
  const originCountries = [
    ...new Set(origins.flatMap(({ matches }) => matches.map(({ country }) => country))),
  ];
  // A placeholder next to a real country still means that part of the origin is unknown.
  const originsComplete =
    origins.length > 0 &&
    unknownOrigins.length === 0 &&
    origins.length === product.originsTags.length;

  // Manufacturing places. The list has no fixed order, the most precise entry wins.
  const places = realValues(product.manufacturingPlacesTags).map((tag) => ({
    tag,
    matches: findGeoMatches(tag),
  }));
  const placeMatches = places.flatMap(({ matches }) => matches);
  const contradictory = new Set(placeMatches.map(({ country }) => country)).size > 1;
  reject(
    "manufacturing_places_tags",
    places.filter(({ matches }) => contradictory || matches.length === 0).map(({ tag }) => tag),
  );
  const processing = contradictory
    ? undefined
    : (placeMatches.find(({ place }) => place) ?? placeMatches[0]);

  // Packer codes.
  const codes = realValues(product.embCodesTags).map((tag) => ({
    tag,
    country: packerCodeCountry(tag),
  }));
  const packerCountries = new Set(codes.flatMap(({ country }) => country ?? []));
  reject(
    "emb_codes_tags",
    codes.filter(({ country }) => packerCountries.size > 1 || !country).map(({ tag }) => tag),
  );

  return {
    originCountries,
    originsComplete,
    hasManufacturingPlace: placeMatches.length > 0,
    processing,
    hasPackerCode: packerCountries.size > 0,
    packerCountry: packerCountries.size === 1 ? [...packerCountries][0] : undefined,
    unparsed,
  };
}
