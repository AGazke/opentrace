import type { Co2Range, Leg } from "@/lib/types";
import type { Continent } from "@/lib/geo/countries";
import { distanceKm } from "@/lib/geo/distance";
import { EMISSION_FACTORS, factorRef, type AssumedMode } from "./factors";

export interface LegEnd {
  id: string; // Station.id
  coords: [number, number]; // [lon, lat]
  continent: Continent;
}

const TONNES_PER_KG = 0.001;

/** Same continent: truck. Different continents: container ship. */
function assumeMode(from: Continent, to: Continent): AssumedMode {
  return from === to ? "truck" : "ship";
}

/** One transport leg with its estimate in g CO2e per kg of goods (SPEC.md section 7). */
export function estimateLeg(from: LegEnd, to: LegEnd): Leg {
  const mode = assumeMode(from.continent, to.continent);
  const distance = distanceKm(from.coords, to.coords);
  return {
    from: from.id,
    to: to.id,
    distanceKm: distance,
    mode,
    modeSource: "assumption",
    co2eGPerKg: distance * TONNES_PER_KG * EMISSION_FACTORS[mode].gPerTkm,
    lowerBound: mode === "ship", // the sea route is longer than the great circle
    factorRef: factorRef(mode),
  };
}

/**
 * Range from the best to the worst origin. Each route is one origin's complete
 * way to the point of sale, carrying the full quantity. The routes are never
 * added up, because that would count the goods once per origin.
 */
export function totalRange(
  routes: Pick<Leg, "co2eGPerKg" | "lowerBound">[][],
  quantityG: number,
): Co2Range | undefined {
  if (routes.length === 0) return undefined;
  const quantityKg = quantityG / 1000;
  const totals = routes.map(
    (legs) => legs.reduce((sum, leg) => sum + leg.co2eGPerKg, 0) * quantityKg,
  );
  return {
    minG: Math.min(...totals),
    maxG: Math.max(...totals),
    lowerBound: routes.some((legs) => legs.some((leg) => leg.lowerBound)),
  };
}
