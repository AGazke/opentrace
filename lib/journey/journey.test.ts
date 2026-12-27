import { describe, expect, it } from "vitest";
import { DEMO_PASS } from "@/lib/batterypass/demo";
import { batteryPassToSupplyChain } from "@/lib/batterypass/toSupplyChain";
import { buildSupplyChain, DEFAULT_SALE } from "@/lib/chain";
import { fixtureProduct, syntheticProduct } from "@/lib/off/__fixtures__";
import type { OffProduct } from "@/lib/off/product";
import { greatCircle, project, WORLD_WIDTH } from "./geometry";
import { buildJourney, buildScenes, distanceAt, frameAt, overview } from "./journey";
import { covers, planLayers, viewOf } from "./layers";
import { PALETTES, paletteFor } from "./palette";

const journeyOf = (product: OffProduct, sale = DEFAULT_SALE) =>
  buildJourney(buildSupplyChain(product, sale))!;
const sceneIds = (product: OffProduct) => buildScenes(journeyOf(product)).map(({ id }) => id);

const CASES: Record<string, OffProduct> = {
  "origin and place": fixtureProduct("jdGross"),
  nothing: fixtureProduct("nutella"),
  "several origins": syntheticProduct({
    originsTags: ["en:italy", "en:spain", "en:peru"],
    manufacturingPlacesTags: ["Deutschland"],
  }),
  "origin only": syntheticProduct({ originsTags: ["en:peru"] }),
  "place only": syntheticProduct({ manufacturingPlacesTags: ["Parma"] }),
  "same country": syntheticProduct({
    originsTags: ["en:italy"],
    manufacturingPlacesTags: ["Italia"],
  }),
};

describe("greatCircle", () => {
  it("starts and ends at the given places", () => {
    const route = greatCircle([-78.4, -1.4], [10.24, 52.32]);
    expect(route[0][0]).toBeCloseTo(project([-78.4, -1.4])[0]);
    expect(route.at(-1)![1]).toBeCloseTo(project([10.24, 52.32])[1]);
  });

  it("crosses the date line without a jump", () => {
    const route = greatCircle([139.7, 35.7], [-122.4, 37.8]);
    const steps = route.slice(1).map(([x], i) => Math.abs(x - route[i][0]));
    expect(Math.max(...steps)).toBeLessThan(WORLD_WIDTH / 20);
  });
});

describe("journey", () => {
  it.each(Object.entries(CASES))("has a valid frame and text at every position: %s", (_, product) => {
    const journey = journeyOf(product);
    const ids = buildScenes(journey).map(({ id }) => id);
    const seen = new Set<string>();
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const frame = frameAt(journey, Math.min(1, t));
      expect([...frame.center, frame.span].every(Number.isFinite)).toBe(true);
      expect(frame.span).toBeGreaterThan(0);
      seen.add(frame.scene);
    }
    expect([...seen]).toEqual(ids); // every scene appears, in order
  });

  it("draws no route if the processing site is missing", () => {
    const journey = journeyOf(CASES["origin only"]);
    expect(journey.origins[0].route).toBeUndefined();
    expect(sceneIds(CASES["origin only"])).toContain("unknown-way");
  });

  it("ends with the full distance", () => {
    const journey = journeyOf(CASES["several origins"]);
    const [min, max] = distanceAt(journey, frameAt(journey, 1));
    const last = journey.saleLeg!.distanceKm;
    const first = journey.origins.map(({ leg }) => leg!.distanceKm);
    expect(min).toBeCloseTo(Math.min(...first) + last);
    expect(max).toBeCloseTo(Math.max(...first) + last);
  });

  it("does not claim a distance if both ends are only the same country", () => {
    const scenes = buildScenes(journeyOf(CASES["same country"]));
    expect(scenes.find(({ id }) => id === "to-hub")?.title).toBe("Innerhalb von Italien");
  });

  it("marks the battery pass as example data", () => {
    const journey = buildJourney(batteryPassToSupplyChain(DEMO_PASS))!;
    const scenes = buildScenes(journey);
    for (const id of ["origin", "hub"]) {
      expect(scenes.find((scene) => scene.id === id)?.text).toContain("Beispieldaten");
    }
    expect(overview(journey).span).toBeGreaterThan(1000);
  });
});

describe("planLayers", () => {
  it.each(Object.entries(CASES))("covers every view with a few pictures: %s", (_, product) => {
    const journey = journeyOf(product);
    for (const [width, height] of [[393, 852], [1280, 800]]) {
      const layers = planLayers((t) => frameAt(journey, t), width, height);
      expect(layers.length).toBeLessThanOrEqual(20);
      for (let t = 0; t <= 1; t += 0.0013) {
        const view = viewOf(frameAt(journey, t), width, height);
        expect(layers.some((layer) => covers(layer, view))).toBe(true);
      }
    }
  });
});

describe("paletteFor", () => {
  it("follows the continent of the first known station", () => {
    const palette = (product: OffProduct) => paletteFor(buildSupplyChain(product, DEFAULT_SALE));
    expect(palette(fixtureProduct("jdGross"))).toBe(PALETTES["South America"]);
    expect(palette(fixtureProduct("ethiquable"))).toBe(PALETTES.Africa);
    expect(palette(fixtureProduct("barillaPesto"))).toBe(PALETTES.Europe);
    expect(palette(fixtureProduct("nutella"))).toBe(PALETTES.unknown);
    expect(palette(CASES["place only"])).toBe(PALETTES.Europe);
  });
});
