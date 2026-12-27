import { describe, expect, it } from "vitest";
import { estimateLeg, totalRange } from "./index";

const route = (...values: number[]) =>
  values.map((co2eGPerKg) => ({ co2eGPerKg, lowerBound: false }));

describe("estimateLeg", () => {
  // By hand: 10 degrees on a meridian = 1111.95 km
  const from = { id: "a", coords: [0, 0] as [number, number], continent: "Europe" as const };
  const to = { id: "b", coords: [0, 10] as [number, number] };

  it("uses a truck on one continent", () => {
    // 1111.95 km * 0.001 t/kg * 101 g/tkm = 112.31 g/kg
    const leg = estimateLeg(from, { ...to, continent: "Europe" });
    expect(leg).toMatchObject({ mode: "truck", modeSource: "assumption", lowerBound: false });
    expect(leg.co2eGPerKg).toBeCloseTo(112.31, 2);
    expect(leg.factorRef).toBe("GLEC v3.3, table 8, p. 102");
  });

  it("uses a ship between continents and marks a lower bound", () => {
    // 1111.95 km * 0.001 t/kg * 7.3 g/tkm = 8.12 g/kg
    const leg = estimateLeg(from, { ...to, continent: "Africa" });
    expect(leg).toMatchObject({ mode: "ship", lowerBound: true });
    expect(leg.co2eGPerKg).toBeCloseTo(8.12, 2);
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
