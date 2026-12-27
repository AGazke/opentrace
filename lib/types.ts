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

/** What the database says about the origin, seen against the rule (SPEC.md section 17). */
export type OriginStatus =
  | "stated" // at least one country is known
  | "group-only" // only a group of countries such as "EU"
  | "unreadable" // there is an entry, but no rule understands it; original text in `unparsed`
  | "required-missing" // a rule requires the origin, the database has no entry
  | "voluntary-missing" // a checked rule says the origin is voluntary, no entry
  | "unclassified"; // no entry, and no checked rule for this kind of product

/** Groups of countries that a label may name instead of a country. */
export type OriginGroup = "eu" | "non-eu";

export interface LegalSource {
  label: string; // e.g. "Art. 8 VO (EU) 2022/2104"
  url: string;
  checkedOn: string; // ISO date on which the wording was read
}

/** One row of the rule table in lib/rules. Texts are shown in the app, in German. */
export interface OriginRule {
  id: string; // e.g. "honey"
  productGroup: string; // e.g. "Honig"
  obligation: "required" | "voluntary";
  requirement: string; // what has to be stated, in plain words
  /** Is "EU" or "Nicht-EU" enough? "old-stock" = only on packs from before `validFrom`. */
  groupForm: "allowed" | "old-stock" | "not-allowed";
  validFrom: string; // ISO date from which the rule applies in this form
  sources: LegalSource[];
}

/** Never a statement about a breach of law: it only describes the database entry. */
export interface OriginCheck {
  status: OriginStatus;
  countries: string[]; // ISO 3166-1 alpha-2, in source order
  groups: OriginGroup[]; // can be set next to countries: then the list is not complete
  rule?: OriginRule; // missing = no checked rule for this kind of product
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
  originCheck?: OriginCheck; // food only, missing for the battery passport
  dataset: "openfoodfacts" | "batterypass-demo";
}

/** Prepared for phase 2 (AI classification). Not used in the MVP. */
export interface OriginClassification {
  input: string;
  countries: string[]; // ISO alpha-2
  confidence: "high" | "medium" | "low";
  source: "ai";
}
