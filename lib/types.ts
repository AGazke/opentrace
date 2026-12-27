/**
 * Shared data model for all OpenTrace packages (SPEC.md section 5).
 * Change only on `main`, never in a feature branch.
 */

/** Where a value comes from. Shown as a badge in the UI. */
export type Provenance = "data" | "assumption" | "example" | "ai";

/**
 * When a battery passport value becomes mandatory (SPEC.md section 9).
 * "voluntary" = not required by the data model, shown as an extra.
 */
export type Disclosure = "mandatory-2027" | "later" | "voluntary";

export type StationRole = "origin" | "processing" | "packing" | "sale";

export interface Station {
  id: string;
  role: StationRole;
  label: string; // e.g. "Spanien", "Werk Lüneburg"
  country?: string; // ISO 3166-1 alpha-2
  coords?: [number, number]; // [lon, lat]; missing = cannot be placed
  precision: "country" | "region" | "city" | "user" | "default";
  source: Provenance;
  sourceField?: string; // e.g. "origins_tags"
  disclosure?: Disclosure; // battery passport only
}

export type TransportMode = "truck" | "ship" | "rail" | "air";

export interface Leg {
  from: string; // Station.id
  to: string; // Station.id
  distanceKm: number; // great circle, no detour factor (SPEC.md section 7)
  mode: TransportMode;
  modeSource: Provenance; // "assumption" unless stated in data
  co2eGPerKg: number; // g CO2e per kg of goods
  lowerBound: boolean; // true for ship: the sea route is longer than the great circle
  factorRef: string; // e.g. "GLEC v3.3, table 8, p. 102"
}

/**
 * Total transport estimate as a range over all origin countries.
 * Each end is one complete route (one origin to the point of sale) carrying
 * the full product quantity. Never the sum over all origins.
 */
export interface Co2Range {
  minG: number; // route with the lowest estimate
  maxG: number; // route with the highest estimate; equals minG for one origin
  lowerBound: boolean; // true if any route in the range contains a lower-bound leg
}

/** Source text that no rule understands. Shown as is, marked "nicht ausgewertet". */
export interface UnparsedValue {
  field: string; // e.g. "emb_codes_tags"
  value: string; // original text, e.g. an FSC code
}

export interface Gap {
  field: string; // e.g. "manufacturing_places_tags"
  label: string; // e.g. "Produktionsort"
  weight: number; // points missing
}

export interface TransparencyScore {
  value: number; // 0..100
  fulfilled: string[]; // field keys
  gaps: Gap[];
}

export interface SupplyChain {
  product: {
    ean: string;
    name?: string;
    brand?: string;
    quantityG?: number;
    sourceUrl: string; // product page at the data source
  };
  stations: Station[];
  legs: Leg[];
  co2eTotal?: Co2Range; // only if the conditions in SPEC.md section 7 hold
  unparsed: UnparsedValue[]; // empty if everything was understood
  score: TransparencyScore;
  dataset: "openfoodfacts" | "batterypass-demo";
}

/** Prepared for phase 2 (AI classification). Not used in the MVP. */
export interface OriginClassification {
  input: string;
  countries: string[]; // ISO alpha-2
  confidence: "high" | "medium" | "low";
  source: "ai";
}
