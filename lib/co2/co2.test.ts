import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/lib/geo/countries";
import { estimateLeg, totalRange } from "./index";
import { tradeLane } from "./lanes";

const route = (...values: number[]) =>
  values.map((co2eGPerKg) => ({ co2eGPerKg, lowerBound: false }));

describe("estimateLeg", () => {
  // By hand: 10 degrees on a meridian = 1111.95 km
  const from = { id: "a", coords: [0, 0] as [number, number], country: "DE" };
  const to = { id: "b", coords: [0, 10] as [number, number] };

  it("uses a truck on one continent", () => {
    // 1111.95 km * 0.001 t/kg * 101 g/tkm = 112.31 g/kg
    const leg = estimateLeg(from, { ...to, country: "ES" });
    expect(leg).toMatchObject({ mode: "truck", modeSource: "assumption", lowerBound: false });
    expect(leg.co2eGPerKg).toBeCloseTo(112.31, 2);
    expect(leg.factorRef).toBe("GLEC v3.3, table 8, p. 102");
  });

  it("uses a ship between continents, with the factor of the trade lane", () => {
    // 1111.95 km * 0.001 t/kg * 124.4 g/TEU-km / 10 t/TEU = 13.83 g/kg
    const leg = estimateLeg(from, { ...to, country: "GH" });
    expect(leg).toMatchObject({ mode: "ship", lowerBound: true });
    expect(leg.co2eGPerKg).toBeCloseTo(13.83, 2);
    expect(leg.factorRef).toBe("GLEC v3.3, table 18, p. 113, lane: europe-africa");
  });

  it("falls back to the average without a known lane", () => {
    // 1111.95 km * 0.001 t/kg * 73.4 g/TEU-km / 10 t/TEU = 8.16 g/kg
    expect(estimateLeg(from, { ...to, country: "KZ" }).co2eGPerKg).toBeCloseTo(8.16, 2);
  });
});

describe("tradeLane", () => {
  it.each([
    ["EC", "DE", "europe-south-america"],
    ["CR", "DE", "europe-south-america"], // the lane includes Central America
    ["MG", "FR", "europe-africa"],
    ["IN", "DE", "europe-middle-east-india"],
    ["EG", "DE", "europe-middle-east-india"], // listed there, not under Africa
    ["ET", "DE", "europe-middle-east-india"], // ships via Djibouti
    ["NZ", "IT", "europe-oceania"],
    ["CN", "DE", "asia-north-europe"],
    ["CN", "FR", "asia-north-europe"], // both coasts: the lower value
    ["CN", "AT", "asia-north-europe"],
    ["CN", "IT", "asia-mediterranean"],
    ["VN", "RS", "asia-mediterranean"],
    ["US", "DE", "north-europe-north-america-east"], // two coasts: the lower value
    ["MX", "IT", "mediterranean-north-america-west"], // two coasts: the lower value
    ["CU", "DE", "north-europe-north-america-east"],
    ["CU", "ES", "mediterranean-north-america-east"],
    ["TR", "DE", "north-europe-mediterranean"],
    ["MA", "DE", "north-europe-mediterranean"],
    ["TR", "IT", "intra-mediterranean"],
    ["KZ", "DE", "average"],
    ["CN", "US", "average"],
  ])("%s to %s: %s", (a, b, lane) => {
    expect(tradeLane(a, b)).toBe(lane);
    expect(tradeLane(b, a)).toBe(lane);
  });

  it("leaves only Central Asia without a lane to Germany", () => {
    const average = Object.entries(COUNTRIES)
      .filter(([code, { continent }]) => continent !== "Europe" && tradeLane(code, "DE") === "average")
      .map(([code]) => code)
      .sort();
    expect(average).toEqual(["KG", "KZ", "TJ", "TM", "UZ"]);
  });
});

describe("totalRange", () => {
  it("gives 3 to 7 g for the example in SPEC.md section 7, not 13 g", () => {
    const range = totalRange([route(10, 5), route(20, 5), route(30, 5)], 200)!;
    expect(range.minG).toBeCloseTo(3);
    expect(range.maxG).toBeCloseTo(7);
    expect(range.lowerBound).toBe(false);
  });

  it("is a lower bound if any leg is one", () => {
    const ship = [{ co2eGPerKg: 1, lowerBound: true }];
    expect(totalRange([route(1), ship], 100)?.lowerBound).toBe(true);
  });

  it("is missing without routes", () => {
    expect(totalRange([], 100)).toBeUndefined();
  });
});
