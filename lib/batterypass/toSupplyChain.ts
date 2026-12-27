import { parseDigitalLink } from "@/lib/gs1/digitalLink";
import type { Station, SupplyChain } from "@/lib/types";
import { countryByAlpha3 } from "./countries";
import { scoreBatteryPass } from "./score";
import type { BatteryPass, RawMaterial } from "./types";

export const MATERIAL_LABELS: Record<RawMaterial, string> = {
  lithium: "Lithium",
  cobalt: "Kobalt",
  nickel: "Nickel",
  graphite: "Graphit",
};

/** An unknown country code keeps its text but gets no place on the map. */
function placeInCountry(alpha3: string, prefix: string): Pick<Station, "label" | "country" | "coords" | "precision"> {
  const country = countryByAlpha3(alpha3);
  return {
    label: `${prefix}, ${country?.label ?? alpha3}`,
    country: country?.alpha2,
    coords: country?.coords,
    precision: "country",
  };
}

function weightInGrams({ value, unit }: { value: number; unit: string }): number {
  return unit.endsWith("#kilogram") ? value * 1000 : value;
}

/** Maps a battery passport to the shared model. Every station is example data. */
export function batteryPassToSupplyChain(pass: BatteryPass): SupplyChain {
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

  return {
    product: {
      ean: link.gtin,
      name: mandatory.batteryIdentification.modelIdentifier,
      brand: mandatory.manufacturerIdentification.manufacturerName,
      quantityG: weightInGrams(mandatory.batteryWeight),
      sourceUrl: mandatory.uniqueProductIdentifier,
    },
    stations: [...origins, plant],
    // TODO(merge A): add the sale station, legs and co2eTotal with lib/chain and lib/co2.
    // The carbon footprint in `later` covers the whole battery and must never go in here.
    legs: [],
    unparsed: [],
    score: scoreBatteryPass(mandatory),
    dataset: "batterypass-demo",
  };
}
