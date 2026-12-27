import type { TransparencyScore } from "@/lib/types";
import type { MandatoryData } from "./types";

/**
 * Checklist for the battery passport, 100 points in total. It uses only fields
 * that are mandatory in data model 3.0.0 and readable by the public, because the
 * score measures what a buyer can see. "Later" and voluntary data give no points.
 */
export const CHECKLIST = [
  { field: "manufacturingPlace", label: "Produktionsort", weight: 20 },
  { field: "manufacturerIdentification", label: "Hersteller", weight: 15 },
  { field: "criticalRawMaterials", label: "Kritische Rohstoffe", weight: 15 },
  { field: "batteryChemistry", label: "Zellchemie", weight: 10 },
  { field: "hazardousSubstances", label: "Gefährliche Stoffe", weight: 10 },
  { field: "euDeclarationOfConformity", label: "EU-Konformitätserklärung", weight: 10 },
  {
    field: "wasteBatteryPreventionManagementInfo",
    label: "Rücknahme und Entsorgung",
    weight: 10,
  },
  { field: "renewableContentShare", label: "Anteil erneuerbarer Materialien", weight: 5 },
  { field: "batteryWeight", label: "Gewicht", weight: 5 },
] as const;

/** False for missing values and for containers without any filled value. */
export function isFilled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (typeof value === "object") return Object.values(value).some(isFilled);
  return true; // numbers and booleans, including 0 and false
}

export function scoreBatteryPass(mandatory: Partial<MandatoryData>): TransparencyScore {
  const fulfilled = CHECKLIST.filter(({ field }) => isFilled(mandatory[field]));
  const gaps = CHECKLIST.filter(({ field }) => !isFilled(mandatory[field]));
  return {
    value: fulfilled.reduce((sum, { weight }) => sum + weight, 0),
    fulfilled: fulfilled.map(({ field }) => field),
    gaps: gaps.map((gap) => ({ ...gap })),
  };
}
