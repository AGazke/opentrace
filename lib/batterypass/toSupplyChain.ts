import {
  DEFAULT_SALE,
  saleStation,
  toLegEnd,
  type PlacedStation,
  type SaleLocation,
} from "@/lib/chain";
import { estimateLeg } from "@/lib/co2";
import { COUNTRIES } from "@/lib/geo/countries";
import { parseDigitalLink } from "@/lib/gs1/digitalLink";
import type { Leg, Station, SupplyChain } from "@/lib/types";
import { scoreBatteryPass } from "./score";
import type { BatteryPass, RawMaterial } from "./types";

export const MATERIAL_LABELS: Record<RawMaterial, string> = {
  lithium: "Lithium",
  cobalt: "Kobalt",
  nickel: "Nickel",
  graphite: "Graphit",
};

/** The passport uses ISO alpha-3, lib/geo alpha-2. Only the demo's countries are listed. */
const ALPHA2: Record<string, string> = {
  AUT: "AT",
  CHL: "CL",
  CHN: "CN",
  COD: "CD",
  IDN: "ID",
};

/** An unknown country code keeps its text but gets no place on the map. */
function placeInCountry(
  alpha3: string,
  prefix: string,
): Pick<Station, "label" | "country" | "coords" | "precision"> {
  const alpha2: string | undefined = ALPHA2[alpha3];
  const country = alpha2 ? COUNTRIES[alpha2] : undefined;
  return {
    label: `${prefix}, ${country?.name ?? alpha3}`,
    country: alpha2,
    coords: country?.coords,
    precision: "country",
  };
}

function weightInGrams({ value, unit }: { value: number; unit: string }): number {
  return unit.endsWith("#kilogram") ? value * 1000 : value;
}

const isPlaced = (station: Station): station is PlacedStation =>
  station.coords !== undefined;

/** Each raw material to the plant, then plant to sale. No line to or from an unknown place. */
function buildLegs(origins: Station[], plant: Station, sale: PlacedStation): Leg[] {
  if (!isPlaced(plant)) return [];
  const hub = toLegEnd(plant);
  return [
    ...origins.filter(isPlaced).map((origin) => estimateLeg(toLegEnd(origin), hub)),
    estimateLeg(hub, toLegEnd(sale)),
  ];
}

/**
 * Maps a battery passport to the shared model. Every station from the pass is
 * example data, only the point of sale comes from the user or the default.
 */
export function batteryPassToSupplyChain(
  pass: BatteryPass,
  saleLocation: SaleLocation = DEFAULT_SALE,
): SupplyChain {
  const { mandatory, voluntary } = pass;
  const link = parseDigitalLink(mandatory.uniqueProductIdentifier);
  if (!link) throw new Error("uniqueProductIdentifier is not a GS1 Digital Link");

  const origins: Station[] = voluntary.rawMaterialOrigins.map(
    ({ material, country }) => ({
      id: `origin-${material}`,
      role: "origin",
      ...placeInCountry(country, MATERIAL_LABELS[material]),
      source: "example",
      sourceField: "voluntary.rawMaterialOrigins",
      disclosure: "voluntary",
    }),
  );

  const place = mandatory.manufacturingPlace;
  const plant: Station = {
    id: "processing",
    role: "processing",
    ...placeInCountry(
      place.manufacturingCountry,
      `Werk ${place.manufacturingCity ?? place.manufacturingRegion ?? ""}`.trim(),
    ),
    source: "example",
    sourceField: "manufacturingPlace",
    disclosure: "mandatory-2027",
  };

  const sale = saleStation(saleLocation);

  return {
    product: {
      ean: link.gtin,
      name: mandatory.batteryIdentification.modelIdentifier,
      brand: mandatory.manufacturerIdentification.manufacturerName,
      quantityG: weightInGrams(mandatory.batteryWeight),
      sourceUrl: mandatory.uniqueProductIdentifier,
    },
    stations: [...origins, plant, sale],
    legs: buildLegs(origins, plant, sale),
    // No co2eTotal: the range in lib/co2 assumes that one origin can stand for the
    // full weight. Here every origin is a different material with an unknown share.
    // The carbon footprint in `later` covers the whole battery and must never go in here.
    unparsed: [],
    score: scoreBatteryPass(mandatory),
    dataset: "batterypass-demo",
  };
}
