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
 * Values from SPEC.md section 7, not yet confirmed in the PDF by Adrian (M3).
 * Both already contain the GLEC distance allowance, so no detour factor is added.
 */
export const EMISSION_FACTORS: Record<AssumedMode, EmissionFactor> = {
  // TODO(M3): verify against GLEC v3.3 PDF, table 8, p. 102
  truck: {
    gPerTkm: 101,
    description: "Articulated truck 34-40 t, mixed load, diesel, incl. 5 % distance allowance",
    source: "GLEC Framework, Smart Freight Centre",
    version: "3.3",
    reference: "table 8, p. 102",
  },
  // TODO(M3): verify against GLEC v3.3 PDF, table 18, p. 113 and conversion p. 182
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
