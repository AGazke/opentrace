import type { TradeLane } from "./lanes";

/**
 * Emission factors from the GLEC Framework v3.3, Smart Freight Centre (SPEC.md section 7).
 * All values are well-to-wheel (WTW) and were checked against the PDF (pages 102, 113,
 * 114 and 182) on 2026-12-27. They already contain the GLEC distance allowance (truck 5 %,
 * ship 15 %), so no detour factor is added.
 */
export const GLEC_VERSION = "3.3";

/** Articulated truck 34-40 t, average/mixed load, diesel. Table 8, p. 102. */
export const TRUCK_G_PER_TKM = 101; // g CO2e per tonne-kilometre

export interface ShipFactor {
  gPerTeuKm: number; // g CO2e per container (TEU) and kilometre
  table: 18 | 19;
  page: 113 | 114;
}

const p113 = (gPerTeuKm: number): ShipFactor => ({ gPerTeuKm, table: 18, page: 113 });
const p114 = (gPerTeuKm: number): ShipFactor => ({ gPerTeuKm, table: 19, page: 114 });

/** Container ship, dry, "end user emission intensity". Table 19 continues table 18. */
export const SHIP_FACTORS: Record<TradeLane, ShipFactor> = {
  "europe-south-america": p113(97.7),
  "europe-africa": p113(124.4),
  "europe-middle-east-india": p113(69.5),
  "europe-oceania": p113(125.5),
  "asia-north-europe": p113(42.9),
  "asia-mediterranean": p113(51.4),
  "north-europe-north-america-east": p114(101.9),
  "mediterranean-north-america-west": p113(79.3),
  "mediterranean-north-america-east": p113(106),
  "north-europe-mediterranean": p114(116.1),
  "intra-mediterranean": p114(201.1),
  average: p113(73.4),
};

/** "Average cargo", GLEC v3.3, p. 182 (light 6 t, heavy 14.5 t). */
export const TONNES_PER_TEU = 10;

export const shipGPerTkm = (lane: TradeLane): number =>
  SHIP_FACTORS[lane].gPerTeuKm / TONNES_PER_TEU;
