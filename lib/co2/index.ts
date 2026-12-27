import type { Co2Range, Leg } from "@/lib/types";
import { COUNTRIES } from "@/lib/geo/countries";
import { distanceKm } from "@/lib/geo/distance";
import { GLEC_VERSION, SHIP_FACTORS, shipGPerTkm, TRUCK_G_PER_TKM } from "./factors";
import { tradeLane } from "./lanes";

export interface LegEnd {
  id: string; // Station.id
  coords: [number, number]; // [lon, lat]
  country: string; // ISO alpha-2, a key of COUNTRIES
}

const TONNES_PER_KG = 0.001;

/** Same continent: truck. Different continents: container ship. Rail and air are never assumed. */
function assumeTransport(from: string, to: string) {
  if (COUNTRIES[from].continent === COUNTRIES[to].continent) {
    return {
      mode: "truck",
      gPerTkm: TRUCK_G_PER_TKM,
      factorRef: `GLEC v${GLEC_VERSION}, table 8, p. 102`,
    } as const;
  }
  const lane = tradeLane(from, to);
  const { table, page } = SHIP_FACTORS[lane];
  return {
    mode: "ship",
    gPerTkm: shipGPerTkm(lane),
    factorRef: `GLEC v${GLEC_VERSION}, table ${table}, p. ${page}, lane: ${lane}`,
  } as const;
}

/** One transport leg with its estimate in g CO2e per kg of goods (SPEC.md section 7). */
export function estimateLeg(from: LegEnd, to: LegEnd): Leg {
  const { mode, gPerTkm, factorRef } = assumeTransport(from.country, to.country);
  const distance = distanceKm(from.coords, to.coords);
  return {
    from: from.id,
    to: to.id,
    distanceKm: distance,
    mode,
    modeSource: "assumption",
    co2eGPerKg: distance * TONNES_PER_KG * gPerTkm,
    lowerBound: mode === "ship", // the sea route is longer than the great circle
    factorRef,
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
