import { describe, expect, it } from "vitest";
import { fixtureProduct, syntheticProduct } from "@/lib/off/__fixtures__";
import type { OffProduct } from "@/lib/off/product";
import { buildSupplyChain, co2TotalBlockers, DEFAULT_SALE } from "./index";

const build = (product: OffProduct) => buildSupplyChain(product, DEFAULT_SALE);
const summary = (product: OffProduct) =>
  build(product).stations.map(({ role, label, precision }) => [role, label, precision]);
const SALE = ["sale", "Niederdorla (Mittelpunkt Deutschlands)", "default"];

describe("example products", () => {
  it("J. D. Gross: Ecuador, Peine, sale", () => {
    const product = fixtureProduct("jdGross");
    const chain = build(product);
    expect(summary(product)).toEqual([
      ["origin", "Ecuador", "country"],
      ["processing", "Peine", "city"],
      SALE,
    ]);
    expect(chain.legs.map(({ from, to, mode }) => [from, to, mode])).toEqual([
      ["origin-EC", "processing", "ship"],
      ["processing", "sale", "truck"],
    ]);
    expect(chain.co2eTotal?.lowerBound).toBe(true);
    // By hand: (10,038 km * 97.7 / 10 g/tkm + 130 km * 101 g/tkm) * 0.000125 t
    expect(chain.co2eTotal?.minG).toBeCloseTo(13.9, 1);
    expect(chain.co2eTotal?.minG).toBe(chain.co2eTotal?.maxG);
    expect(chain.unparsed).toEqual([
      { field: "manufacturing_places_tags", value: "Niedersachsen" },
      { field: "manufacturing_places_tags", value: "Rausch Schokoladen GmbH" },
      { field: "emb_codes_tags", value: "fsc-c021442" },
    ]);
  });

  it("Ethiquable: country and valley of origin give one station and a total", () => {
    const product = fixtureProduct("ethiquable");
    expect(product.originsTags).toEqual(["en:madagascar", "fr:Vallée du Sambirano"]);
    expect(summary(product)).toEqual([
      ["origin", "Madagaskar", "country"],
      ["processing", "Département Gers", "region"],
      SALE,
    ]);
    // By hand: (8,434 km * 124.4 / 10 g/tkm + 1,115 km * 101 g/tkm) * 0.0001 t
    expect(build(product).co2eTotal?.minG).toBeCloseTo(21.8, 1);
  });

  it("Barilla Pesto: truck all the way, not a lower bound", () => {
    const chain = build(fixtureProduct("barillaPesto"));
    expect(chain.legs.map(({ mode }) => mode)).toEqual(["truck", "truck"]);
    expect(chain.co2eTotal?.lowerBound).toBe(false);
  });

  it("Nutella: only the point of sale, no line, no total", () => {
    const product = fixtureProduct("nutella");
    expect(summary(product)).toEqual([SALE]);
    expect(build(product)).toMatchObject({ legs: [], co2eTotal: undefined });
    expect(co2TotalBlockers(product)).toEqual(["origin-missing", "processing-missing"]);
  });

  it("Alpro Coconut: three origins, no total because of millilitres", () => {
    const product = fixtureProduct("alproCoconut");
    const chain = build(product);
    expect(chain.stations.map(({ country }) => country)).toEqual(["ID", "PH", "LK", "FR", "DE"]);
    expect(chain.legs).toHaveLength(4);
    expect(chain.co2eTotal).toBeUndefined();
    expect(co2TotalBlockers(product)).toEqual(["quantity-not-in-grams"]);
  });

  it("several origins: the range is made of single routes", () => {
    // Real product, but in grams instead of millilitres to get a total
    const chain = build({ ...fixtureProduct("alproCoconut"), productQuantityUnit: "g" });
    const [a, b, c, last] = chain.legs.map(({ co2eGPerKg }) => co2eGPerKg);
    expect(chain.co2eTotal?.minG).toBeCloseTo(Math.min(a, b, c) + last); // 1 kg
    expect(chain.co2eTotal?.maxG).toBeCloseTo(Math.max(a, b, c) + last);
  });
});

describe("rules", () => {
  const complete = syntheticProduct({
    productQuantity: 100,
    productQuantityUnit: "g",
    originsTags: ["en:spain"],
    manufacturingPlacesTags: ["Deutschland"],
  });

  it.each([
    ["unknown quantity", { productQuantity: undefined }, "quantity-missing"],
    ["millilitres", { productQuantityUnit: "ml" }, "quantity-not-in-grams"],
    ["no origin", { originsTags: [] }, "origin-missing"],
    ["unrecognised origin", { originsTags: ["en:spain", "en:european-union"] }, "origin-not-recognised"],
    ["partly unspecified origin", { originsTags: ["en:spain", "en:unspecified"] }, "origin-not-recognised"],
    ["no processing", { manufacturingPlacesTags: [] }, "processing-missing"],
  ] as const)("gives no total for: %s", (_, change, blocker) => {
    const product = { ...complete, ...change } as OffProduct;
    expect(build(complete).co2eTotal).toBeDefined();
    expect(build(product).co2eTotal).toBeUndefined();
    expect(co2TotalBlockers(product)).toEqual([blocker]);
  });

  it("keeps the origin without a line if processing is unknown", () => {
    const chain = build({ ...complete, manufacturingPlacesTags: [] });
    expect(chain.stations.map(({ role }) => role)).toEqual(["origin", "sale"]);
    expect(chain.legs).toEqual([]);
  });

  it("puts an unknown place with a country on the country midpoint", () => {
    const [, processing] = build({
      ...complete,
      manufacturingPlacesTags: ["Musterstadt, Deutschland"],
    }).stations;
    expect(processing).toMatchObject({ label: "Deutschland", precision: "country" });
  });

  it("makes no station from an unknown place without a country", () => {
    const chain = build({ ...complete, manufacturingPlacesTags: ["Musterstadt"] });
    expect(chain.stations.map(({ role }) => role)).toEqual(["origin", "sale"]);
    expect(chain.unparsed).toEqual([{ field: "manufacturing_places_tags", value: "Musterstadt" }]);
  });

  it("uses the packer only if there is no processing", () => {
    const embCodesTags = ["FR 32.013.001 CE"];
    const roles = (product: OffProduct) => build(product).stations.map(({ role }) => role);
    expect(roles({ ...complete, embCodesTags })).toEqual(["origin", "processing", "sale"]);
    expect(roles({ ...complete, embCodesTags, manufacturingPlacesTags: [] })).toEqual([
      "origin",
      "packing",
      "sale",
    ]);
  });

  it("rounds the user location to 0.1 degrees", () => {
    const chain = buildSupplyChain(complete, { coords: [9.7321, 52.3759], precision: "user" });
    expect(chain.stations.at(-1)).toMatchObject({ coords: [9.7, 52.4], precision: "user" });
    expect(chain.legs.at(-1)?.mode).toBe("truck");
  });
});
