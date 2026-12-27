import { COUNTRIES } from "./countries";
import { PLACES, type Place } from "./places";

/** A country found in a source text, with the known place if there is one. */
export interface GeoMatch {
  country: string; // ISO 3166-1 alpha-2
  place?: Place;
}

/** Languages in which country names are recognised: EU languages, Norwegian and Turkish. */
const NAME_LANGUAGES = [
  "en", "de", "fr", "es", "it", "nl", "pt", "pl", "cs", "sk", "hu", "ro",
  "bg", "hr", "sl", "da", "sv", "nb", "fi", "et", "lv", "lt", "el", "tr",
];

/**
 * Spellings that Intl.DisplayNames does not produce. Mostly Open Food Facts tags,
 * found by comparing the table with the OFF country taxonomy (2026-12-27).
 */
const ALIASES: Record<string, string> = {
  "antigua and barbuda": "AG",
  "bosnia and herzegovina": "BA",
  "czech republic": "CZ",
  "democratic republic of the congo": "CD",
  "federated states of micronesia": "FM",
  "ivory coast": "CI",
  "palestinian territories": "PS",
  "republic of the congo": "CG",
  "saint kitts and nevis": "KN",
  "saint vincent and the grenadines": "VC",
  "sao tome and principe": "ST",
  "state of palestine": "PS",
  "the bahamas": "BS",
  "trinidad and tobago": "TT",
  "united states of america": "US",
  england: "GB",
  "great britain": "GB",
  scotland: "GB",
  swaziland: "SZ",
  turkey: "TR",
  wales: "GB",
};

/** Names that can mean two things. Better a gap than a wrong country. */
const AMBIGUOUS = new Set([
  "congo", // two countries
  "kongo",
  "granada", // city in Spain, and Spanish for Grenada
]);

/** Lower case, no accents, everything except letters and digits becomes one space. */
export function normalizeName(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Removes the language prefix of an Open Food Facts tag: "en:spain" becomes "spain". */
export function stripLanguagePrefix(tag: string): string {
  return tag.trim().replace(/^[a-z]{2}:/i, "");
}

function buildNameIndex(): Map<string, string> {
  const index = new Map<string, string>();
  for (const language of NAME_LANGUAGES) {
    for (const style of ["long", "short"] as const) {
      const names = new Intl.DisplayNames([language], { type: "region", style });
      for (const code of Object.keys(COUNTRIES)) {
        const name = names.of(code);
        if (name) index.set(normalizeName(name), code);
      }
    }
  }
  for (const [name, code] of Object.entries(ALIASES)) index.set(name, code);
  for (const name of AMBIGUOUS) index.delete(name);
  return index;
}

let nameIndex: Map<string, string> | undefined;

const PLACE_INDEX = new Map(
  PLACES.flatMap((place) => place.names.map((name) => [name, place] as const)),
);

function matchName(text: string): GeoMatch | undefined {
  const name = normalizeName(text);
  const place = PLACE_INDEX.get(name);
  if (place) return { country: place.country, place };
  nameIndex ??= buildNameIndex(); // built once, on first use
  const country = nameIndex.get(name);
  return country ? { country } : undefined;
}

/**
 * Finds countries and known places in one source entry.
 *
 * The entry is split at commas, semicolons, slashes and brackets, and each part
 * has to be a name as a whole. "Musterstadt, Deutschland" gives Germany, but
 * "Rhode Island" does not give Iceland ("Island" in German). Shares are dropped first:
 * honey labels name them, "39 % Mexiko" gives Mexico.
 */
export function findGeoMatches(entry: string): GeoMatch[] {
  return stripLanguagePrefix(entry)
    .replace(/\d+(?:[.,]\d+)?\s*%/g, " ")
    .split(/[,;/()[\]]/)
    .flatMap((part) => matchName(part) ?? []);
}
