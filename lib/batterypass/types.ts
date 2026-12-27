/**
 * Shape of data/batterypass-demo.json (SPEC.md section 9).
 * `mandatory` follows EV_3.0.0.json and is checked against that schema in the
 * tests. Only the fields read by code are typed here.
 */

export interface MandatoryData {
  uniqueProductIdentifier: string; // GS1 Digital Link of this battery
  manufacturerIdentification: { manufacturerName?: string };
  batteryIdentification: { modelIdentifier?: string; serialNumber?: string };
  manufacturingPlace: {
    manufacturingCountry: string; // ISO 3166-1 alpha-3
    manufacturingCity?: string;
    manufacturingRegion?: string;
  };
  batteryWeight: { value: number; unit: string };
  batteryCapacity: { value: number; unit: string }; // Ah in the demo pass
  nominalVoltage: { value: number; unit: string };
  [field: string]: unknown;
}

/** Not part of data model 3.0.0. Field names are our own. */
export interface LaterData {
  carbonFootprint: { valueKgCo2ePerKwh: number };
  recycledContent: {
    cobaltPercent: number;
    lithiumPercent: number;
    nickelPercent: number;
  };
  /** Start date for companies. The date for the passport entry is unclear, see the page. */
  dueDiligence: { companiesFrom: string; reportTitle: string };
}

export type RawMaterial = "lithium" | "cobalt" | "nickel" | "graphite";

/** Not part of data model 3.0.0, which has no field for raw material origin. */
export interface VoluntaryData {
  rawMaterialOrigins: { material: RawMaterial; country: string }[]; // ISO alpha-3
}

export interface BatteryPass {
  notice: string;
  mandatory: MandatoryData;
  later: LaterData;
  voluntary: VoluntaryData;
}
