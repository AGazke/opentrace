import { describe, expect, it } from "vitest";
import { syntheticProduct } from "./__fixtures__";
import { evaluateProduct, packerCodeCountry } from "./evaluate";

describe("packerCodeCountry", () => {
  it.each([
    ["DE BY 123 EG", "DE"],
    ["de-by-123-ec", "DE"],
    ["FR 32.013.001 CE", "FR"],
    ["EMB 32013A", "FR"],
    ["emb-2a004", "FR"],
    ["EL 12 EC", "GR"],
  ])("accepts %s", (code, country) => expect(packerCodeCountry(code)).toBe(country));

  it.each(["fsc-c021442", "DE BY EG", "XX 123 EG", "EMB", "123", "DE 123"])(
    "rejects %s",
    (code) => expect(packerCodeCountry(code)).toBeUndefined(),
  );
});

describe("evaluateProduct", () => {
  it("treats placeholders as missing, not as unparsed", () => {
    const result = evaluateProduct(
      syntheticProduct({ originsTags: ["en:unspecified", "en:unknown"], embCodesTags: ["-"] }),
    );
    expect(result).toMatchObject({ originCountries: [], originsComplete: false, unparsed: [] });
  });

  it("keeps country groups as original text", () => {
    const result = evaluateProduct(syntheticProduct({ originsTags: ["en:european-union"] }));
    expect(result.originCountries).toEqual([]);
    expect(result.unparsed).toEqual([{ field: "origins_tags", value: "en:european-union" }]);
  });

  it("gives no processing location if several countries are named", () => {
    const manufacturingPlacesTags = ["Parma", "Deutschland"];
    const result = evaluateProduct(syntheticProduct({ manufacturingPlacesTags }));
    expect(result.processing).toBeUndefined();
    expect(result.unparsed.map(({ value }) => value)).toEqual(manufacturingPlacesTags);
  });

  it("gives no packer country if the codes contradict", () => {
    const result = evaluateProduct(
      syntheticProduct({ embCodesTags: ["DE BY 123 EG", "EMB 32013"] }),
    );
    expect(result.packerCountry).toBeUndefined();
    expect(result.unparsed).toHaveLength(2);
  });
});
