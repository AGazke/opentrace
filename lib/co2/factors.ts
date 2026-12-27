import type { TransportMode } from "@/lib/types";

export interface EmissionFactor {
  gPerTkm: number; // g CO2e per tonne-kilometre
  description: string;
  source: string;
  version: string;
  reference: string; // table and page
}

/** Modes that the MVP assumes. Rail and air are never assumed (SPEC.md section 7). */
export type AssumedMode = Extract<TransportMode, "truck" | "ship">;

/**
 * Values from SPEC.md section 7. Both table values were checked against pages 102
 * and 113 of the GLEC v3.3 PDF on 2026-12-27. The 10 t per container (p. 182) was not.
 * Both already contain the GLEC distance allowance, so no detour factor is added.
 */
export const EMISSION_FACTORS: Record<AssumedMode, EmissionFactor> = {
  truck: {
    gPerTkm: 101,
    description: "Articulated truck 34-40 t, mixed load, diesel, incl. 5 % distance allowance",
    source: "GLEC Framework, Smart Freight Centre",
    version: "3.3",
    reference: "table 8, p. 102",
  },
  // Industry average. GLEC means it for unknown trade lanes, table 18 also has values per lane.
  // TODO(M3): verify the conversion with 10 t per container, p. 182
  ship: {
    gPerTkm: 7.3, // 73.4 g CO2e/TEU-km at 10 t per container, rounded as in SPEC.md
    description: "Container ship, dry, average, incl. 15 % distance allowance, 10 t per TEU",
    source: "GLEC Framework, Smart Freight Centre",
    version: "3.3",
    reference: "table 18, p. 113, conversion p. 182",
  },
};

export function factorRef(mode: AssumedMode): string {
  const { version, reference } = EMISSION_FACTORS[mode];
  return `GLEC v${version}, ${reference}`;
}
