import { describe, expect, it } from "vitest";
import { fixtureProduct, syntheticProduct } from "@/lib/off/__fixtures__";
import { evaluateProduct } from "@/lib/off/evaluate";
import type { OffProduct } from "@/lib/off/product";
import { SCORE_CRITERIA, scoreProduct } from "./index";

const score = (product: OffProduct) => scoreProduct(product, evaluateProduct(product));

describe("scoreProduct", () => {
  it("has weights that add up to 100", () => {
    expect(SCORE_CRITERIA.reduce((sum, { weight }) => sum + weight, 0)).toBe(100);
  });

  // Expected values: SPEC.md section 14, determined by hand
  it.each([
    ["jdGross", 85],
    ["ethiquable", 85],
    ["barillaPesto", 85],
    ["nutella", 40],
  ] as const)("gives %s %i points", (name, value) => {
    const result = score(fixtureProduct(name));
    expect(result.value).toBe(value);
    expect(result.gaps.reduce<number>((sum, { weight }) => sum + weight, value)).toBe(100);
  });

  it("gives no points for placeholders, country groups and FSC codes", () => {
    const result = score(
      syntheticProduct({
        originsTags: ["en:unspecified", "en:european-union"],
        embCodesTags: ["fsc-c021442"],
        packagingTags: ["en:unknown"],
      }),
    );
    expect(result.value).toBe(0);
    expect(result.gaps).toHaveLength(8);
  });

  it("gives 100 points if everything is there", () => {
    const product = { ...fixtureProduct("jdGross"), embCodesTags: ["DE NI 123 EG"] };
    expect(score(product)).toMatchObject({ value: 100, gaps: [] });
  });
});
