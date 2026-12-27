import type { Station } from "@/lib/types";

/**
 * Known places of the example products only (SPEC.md section 6). Do not add more:
 * all other places are shown at country level.
 *
 * Sources of the coordinates, rounded to 0.01 degrees (retrieved 2026-12-27):
 * - GeoNames, CC BY 4.0, https://www.geonames.org/ (via npm package all-the-cities 3.1.0)
 * - Natural Earth 1:10m "Admin 1 - States, Provinces" 5.1.1, public domain
 */
export interface Place {
  label: string; // shown in the app, German
  names: string[]; // lookup keys, see normalizeName() in match.ts
  country: string; // ISO 3166-1 alpha-2
  coords: [number, number]; // [lon, lat]
  precision: Extract<Station["precision"], "region" | "city">;
}

export const PLACES: Place[] = [
  {
    label: "Peine",
    names: ["peine"],
    country: "DE",
    coords: [10.24, 52.32], // GeoNames 2855047
    precision: "city",
  },
  {
    label: "Département Gers",
    names: ["gers", "departement gers", "departement du gers"],
    country: "FR",
    coords: [0.54, 43.68], // Natural Earth, FR-32
    precision: "region",
  },
  {
    label: "Parma",
    names: ["parma"],
    country: "IT",
    coords: [10.33, 44.8], // GeoNames 3171457
    precision: "city",
  },
  {
    label: "Vallée du Sambirano",
    names: ["vallee du sambirano"],
    country: "MG",
    coords: [48.45, -13.67], // GeoNames 1083724, Ambanja, the main town of the valley
    precision: "region",
  },
];
