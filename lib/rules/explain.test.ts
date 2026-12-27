import { describe, expect, it } from "vitest";
import { buildSupplyChain, DEFAULT_SALE } from "@/lib/chain";
import { EXAMPLE_PRODUCTS } from "@/lib/config";
import { fixtureProduct, syntheticProduct } from "@/lib/off/__fixtures__";
import { normalizeProduct, type OffProduct } from "@/lib/off/product";
import type { OriginStatus } from "@/lib/types";
import sample from "./__fixtures__/sample.json";
import { explainOrigin } from "./explain";

function explain(product: OffProduct) {
  const { originCheck, unparsed } = buildSupplyChain(product, DEFAULT_SALE);
  return explainOrigin(originCheck!, unparsed);
}
const real = (code: string) => {
  const raw = sample.products.find((product) => product.code === code)!;
  return normalizeProduct(raw, code);
};
const allText = (product: OffProduct) => JSON.stringify(explain(product));

describe("explainOrigin", () => {
  it("shows a group next to an empty slot and says whether it is enough", () => {
    const oil = explain(real("8001250220011"));
    expect([oil.stated, oil.open]).toEqual([["EU"], "Land offen"]);
    expect(oil.missing.text.join(" ")).toContain("ist eine grobe Angabe zulässig");
    const honey = explain(real("4337256372138"));
    expect(honey.stated).toEqual(["EU", "Nicht-EU"]);
    expect(honey.missing.text.join(" ")).toContain("vor dem 14.06.2026");
  });

  it("says that a country list with a group may be incomplete", () => {
    const { stated, missing } = explain(real("4067796070255"));
    expect(stated).toEqual(["Italien", "EU"]);
    expect(missing.text.join(" ")).toContain("möglicherweise nicht vollständig");
  });

  it("points out that honey shares are not evaluated", () => {
    expect(allText(real("4104420093201"))).toContain("Anteile");
    expect(allText(real("20404499"))).not.toContain("Anteile");
  });

  it("shows an unreadable entry in its original words", () => {
    expect(explain(real("20001056"))).toMatchObject({ stated: ["„world“"], open: "Land nicht erkannt" });
    const mixed = syntheticProduct({ originsTags: ["en:madagascar", "fr:Plusieurs plantations"] });
    expect(allText(mixed)).toContain("keinem Land zuordnen: „Plusieurs plantations“");
  });

  it("leaves the duty open without a rule", () => {
    const { headline, stated, duty } = explain(fixtureProduct("nutella"));
    expect([headline, stated, duty.answer]).toEqual([
      "Herkunft nicht in der Datenbank",
      [],
      "Nicht eingeordnet",
    ]);
  });

  it("never accuses anyone and uses no dashes", () => {
    const products = [...sample.products.map(({ code }) => real(code)), syntheticProduct({})];
    for (const product of products) {
      expect(allText(product)).not.toMatch(/verstoß|verstöß|illegal|rechtswidrig|[–—]/i);
    }
  });
});

describe("example products", () => {
  const products: Record<(typeof EXAMPLE_PRODUCTS)[number]["ean"], [OffProduct, OriginStatus]> = {
    "20095291": [fixtureProduct("jdGross"), "stated"],
    "8001250220011": [real("8001250220011"), "group-only"],
    "4023300900906": [real("4023300900906"), "required-missing"],
    "3017620422003": [fixtureProduct("nutella"), "unclassified"],
  };
  it.each(EXAMPLE_PRODUCTS)("$label shows its own status", ({ ean }) => {
    const [product, status] = products[ean];
    expect(buildSupplyChain(product, DEFAULT_SALE).originCheck?.status).toBe(status);
  });
});
