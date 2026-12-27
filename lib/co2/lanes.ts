import { COUNTRIES } from "@/lib/geo/countries";

/**
 * Trade lanes of container shipping (SPEC.md section 7). GLEC tables 18 and 19 name the
 * lanes but not their countries. The countries come from the group whose data GLEC
 * uses: Clean Cargo Working Group, "Carbon Emissions Accounting Methodology",
 * June 2015, table 6, pp. 20-21, read on 2026-12-27.
 * https://www.bsr.org/files/clean-cargo/BSR-CCWG-Carbon-Emissions-Methodology.pdf
 */
export type TradeLane =
  | "europe-south-america"
  | "europe-africa"
  | "europe-middle-east-india"
  | "europe-oceania"
  | "asia-north-europe"
  | "asia-mediterranean"
  | "north-europe-north-america-east"
  | "north-europe-mediterranean"
  | "mediterranean-north-america-west"
  | "mediterranean-north-america-east"
  | "intra-mediterranean"
  | "average"; // GLEC: "where the origin-destination pair is unknown"

type Region =
  | "north-europe"
  | "mediterranean" // incl. Black Sea
  | "africa"
  | "middle-east-india"
  | "asia"
  | "south-america" // incl. Central America
  | "oceania"
  | "north-america" // CA, MX and US: ports on both coasts
  | "caribbean"; // part of "North America EC/Gulf"

const set = (codes: string) => new Set(codes.split(" "));

/**
 * Listed in table 6, then countries it does not list (our assumption): no coast
 * of their own, and every neighbour with a coast belongs to this region.
 */
const MEDITERRANEAN = set(
  "IT ES PT GR TR UA LY SI HR ME AL BG RO GE CY SY LB IL TN DZ MA MT " +
    "AM AZ BA HU MC MD MK PS RS SM VA XK", // BA and MC have a Mediterranean coast
);

/** Table 6, then our assumption: AF, BT and NP by neighbours, ET ships via Djibouti. */
const MIDDLE_EAST_INDIA = set(
  "PK LK BD IN AE OM SA BH QA KW IQ EG JO DJ SD YE ER IR MV " + "AF BT NP ET",
);

const CENTRAL_AMERICA = set("BZ CR GT HN NI PA SV");

/** Landlocked and far from any port. The table gives no hint which lane applies. */
const CENTRAL_ASIA = set("KG KZ TJ TM UZ");

const TWO_COASTS = set("CA MX US");

/** Undefined: no lane can be chosen. */
function regionOf(country: string): Region | undefined {
  if (MEDITERRANEAN.has(country)) return "mediterranean";
  if (MIDDLE_EAST_INDIA.has(country)) return "middle-east-india";
  if (CENTRAL_AMERICA.has(country)) return "south-america";
  if (CENTRAL_ASIA.has(country)) return undefined;
  switch (COUNTRIES[country]?.continent) {
    // Also France and Russia, which have ports in both regions, and landlocked countries
    // such as Austria that can use either. The lower value keeps the estimate a lower bound.
    case "Europe":
      return "north-europe";
    case "Africa":
      return "africa";
    case "Asia":
      return "asia";
    case "South America":
      return "south-america";
    case "Oceania":
      return "oceania";
    case "North America":
      return TWO_COASTS.has(country) ? "north-america" : "caribbean";
    default:
      return undefined;
  }
}

type EuropeanSide = "north-europe" | "mediterranean";

/** Only lanes with an end in Europe or the Mediterranean. OpenTrace is made for shops there. */
const LANES: Record<EuropeanSide, Partial<Record<Region, TradeLane>>> = {
  "north-europe": {
    africa: "europe-africa",
    "middle-east-india": "europe-middle-east-india",
    "south-america": "europe-south-america",
    oceania: "europe-oceania",
    asia: "asia-north-europe",
    mediterranean: "north-europe-mediterranean",
    caribbean: "north-europe-north-america-east",
    "north-america": "north-europe-north-america-east", // lower than the west coast
  },
  mediterranean: {
    africa: "europe-africa",
    "middle-east-india": "europe-middle-east-india",
    "south-america": "europe-south-america",
    oceania: "europe-oceania",
    asia: "asia-mediterranean",
    mediterranean: "intra-mediterranean",
    caribbean: "mediterranean-north-america-east",
    "north-america": "mediterranean-north-america-west", // lower than the east coast
  },
};

/** Trade lane between two countries (ISO alpha-2). The direction does not matter. */
export function tradeLane(a: string, b: string): TradeLane {
  const from = regionOf(a);
  const to = regionOf(b);
  if (!from || !to) return "average";
  if (from === "north-europe" || from === "mediterranean") {
    const lane = LANES[from][to];
    if (lane) return lane;
  }
  if (to === "north-europe" || to === "mediterranean") return LANES[to][from] ?? "average";
  return "average";
}
