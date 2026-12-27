import { describe, expect, it } from "vitest";
import { COUNTRIES } from "./countries";
import { distanceKm, nearestCountry } from "./distance";
import { findGeoMatches, normalizeName } from "./match";
import { PLACES } from "./places";

const EU = "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ");
const countriesOf = (text: string) => findGeoMatches(text).map(({ country }) => country);

describe("tables", () => {
  it("contain all EU countries and valid coordinates", () => {
    expect(EU).toHaveLength(27);
    for (const code of EU) expect(COUNTRIES[code], code).toBeDefined();
    for (const { coords } of [...Object.values(COUNTRIES), ...PLACES]) {
      expect(Math.abs(coords[0])).toBeLessThanOrEqual(180);
      expect(Math.abs(coords[1])).toBeLessThanOrEqual(90);
    }
  });

  it("use lookup names that are already normalised", () => {
    for (const name of PLACES.flatMap(({ names }) => names)) expect(normalizeName(name)).toBe(name);
  });
});

describe("findGeoMatches", () => {
  it.each([
    ["en:spain", "ES"],
    ["en:sri-lanka", "LK"],
    ["en:czech-republic", "CZ"],
    ["en:turkey", "TR"],
    ["en:cote-d-ivoire", "CI"],
    ["en:united-states", "US"],
    ["alemania", "DE"],
    ["Germania", "DE"],
    ["Österreich", "AT"],
    ["Musterstadt, Deutschland", "DE"],
  ])("recognises %s", (text, country) => {
    expect(countriesOf(text)).toEqual([country]);
  });

  it("recognises every country by its German and English name", () => {
    const english = new Intl.DisplayNames(["en"], { type: "region" });
    for (const [code, { name }] of Object.entries(COUNTRIES)) {
      expect(countriesOf(name), name).toEqual([code]);
      expect(countriesOf(english.of(code)!), code).toEqual([code]);
    }
  });

  it.each(["en:european-union", "Musterstadt", "Rhode Island", "Congo", "Granada", "constructor"])(
    "does not guess for %s",
    (text) => expect(findGeoMatches(text)).toEqual([]),
  );

  it("finds a known place next to other words in brackets", () => {
    expect(findGeoMatches("Peine (Landkreis)")[0].place?.label).toBe("Peine");
  });
});

describe("distance", () => {
  it("matches the arc length on a meridian", () => {
    // By hand: 10 degrees = 10/360 of 2 * pi * 6371 km = 1111.95 km
    expect(distanceKm([0, 0], [0, 10])).toBeCloseTo(1111.95, 1);
  });

  it("takes the short way across the date line", () => {
    expect(distanceKm([179, 0], [-179, 0])).toBeCloseTo(222.39, 1);
  });

  it.each([
    ["Berlin", [13.4, 52.5], "Europe"],
    ["Munich", [11.6, 48.1], "Europe"],
    ["Palermo", [13.4, 38.1], "Europe"],
    ["New York", [-74, 40.7], "North America"],
    ["Tokyo", [139.7, 35.7], "Asia"],
  ] as const)("puts %s on the right continent", (_, coords, continent) => {
    expect(COUNTRIES[nearestCountry([...coords])].continent).toBe(continent);
  });
});
