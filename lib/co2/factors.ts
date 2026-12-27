import type { TradeLane } from "./lanes";

/**
 * Emission factors from the GLEC Framework v3.3, Smart Freight Centre (SPEC.md section 7).
 * All values are well-to-wheel (WTW) and were checked against pages 102 and 113 of the
 * PDF on 2026-12-27. They already contain the GLEC distance allowance (truck 5 %,
 * ship 15 %), so no detour factor is added.
 */
export const GLEC_VERSION = "3.3";

/** Articulated truck 34-40 t, average/mixed load, diesel. Table 8, p. 102. */
export const TRUCK_G_PER_TKM = 101; // g CO2e per tonne-kilometre

/** Container ship, dry, "end user emission intensity". Table 18, p. 113. */
export const SHIP_G_PER_TEU_KM: Record<TradeLane, number> = {
  "europe-south-america": 97.7,
  "europe-africa": 124.4,
  "europe-middle-east-india": 69.5,
  "europe-oceania": 125.5,
  "asia-north-europe": 42.9,
  "asia-mediterranean": 51.4,
  average: 73.4,
};

/**
 * Default cargo weight per container (TEU). Source: Clean Cargo Working Group, "Carbon
 * Emissions Accounting Methodology", June 2015, section 3.5, p. 14.
 * TODO: compare with GLEC v3.3, p. 182, which has not been read yet.
 */
export const TONNES_PER_TEU = 10;

export const shipGPerTkm = (lane: TradeLane): number => SHIP_G_PER_TEU_KM[lane] / TONNES_PER_TEU;
