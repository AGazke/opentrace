import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import schema from "@/data/schema/batterypass-3.0.0/EV_3.0.0.json";
import { DEMO_LINK, DEMO_PASS, findBatteryPass } from "./demo";
import { formatRounded } from "@/lib/format";
import { energyKwh, FIELD_LABELS, formatValue, isPublicField } from "./display";
import { CHECKLIST, scoreBatteryPass } from "./score";
import { batteryPassToSupplyChain } from "./toSupplyChain";

// strict: false, because the schema carries its own keyword "x-AccessRights".
const ajv = new Ajv2020({ strict: false, allErrors: true });
ajv.addFormat("uri", (value: string) => URL.canParse(value));
ajv.addFormat("date-time", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/);
const validate = ajv.compile(schema);

const { mandatory } = DEMO_PASS;

describe("mandatory part against EV_3.0.0.json", () => {
  it("is valid", () => {
    validate(mandatory);
    expect(validate.errors ?? []).toEqual([]);
  });

  it("contains exactly the required fields, nothing voluntary", () => {
    expect(Object.keys(mandatory).sort()).toEqual([...schema.required].sort());
  });

  it("is rejected when a required field is missing or a unit is wrong", () => {
    const { batteryWeight, ...rest } = mandatory;
    expect(validate(rest)).toBe(false);
    expect(validate({ ...rest, batteryWeight: { ...batteryWeight, unit: "kg" } })).toBe(false);
  });
});

describe("batteryPassToSupplyChain", () => {
  const chain = batteryPassToSupplyChain(DEMO_PASS);

  it("marks everything from the pass as example data", () => {
    expect(chain.dataset).toBe("batterypass-demo");
    expect(chain.stations.map(({ role, source }) => [role, source])).toEqual([
      ["origin", "example"],
      ["origin", "example"],
      ["origin", "example"],
      ["origin", "example"],
      ["processing", "example"],
      ["sale", "assumption"], // default location
    ]);
  });

  it("maps raw materials as voluntary and the plant as mandatory", () => {
    expect(chain.stations.map((s) => [s.role, s.country, s.disclosure])).toEqual([
      ["origin", "CL", "voluntary"],
      ["origin", "CD", "voluntary"],
      ["origin", "ID", "voluntary"],
      ["origin", "CN", "voluntary"],
      ["processing", "AT", "mandatory-2027"],
      ["sale", "DE", undefined],
    ]);
    expect(chain.stations.every(({ coords }) => coords !== undefined)).toBe(true);
  });

  it("reads the product from the pass", () => {
    expect(chain.product.ean).toBe("09506000134352");
    expect(chain.product.quantityG).toBe(400_000);
  });

  it("connects every raw material to the plant and the plant to the sale", () => {
    expect(chain.legs.map(({ from, to, mode, lowerBound }) => [from, to, mode, lowerBound])).toEqual([
      ["origin-lithium", "processing", "ship", true],
      ["origin-cobalt", "processing", "ship", true],
      ["origin-nickel", "processing", "ship", true],
      ["origin-graphite", "processing", "ship", true],
      ["processing", "sale", "truck", false],
    ]);
    expect(chain.legs.every(({ modeSource }) => modeSource === "assumption")).toBe(true);
  });

  it("uses a shared user location, rounded", () => {
    const own = batteryPassToSupplyChain(DEMO_PASS, { coords: [9.7321, 52.3759], precision: "user" });
    expect(own.stations.at(-1)).toMatchObject({ coords: [9.7, 52.4], precision: "user" });
  });

  it("gives no total, because the shares of the materials are unknown", () => {
    expect(chain.co2eTotal).toBeUndefined();
    expect(chain.unparsed).toEqual([]);
  });

  it("does not place or connect a station with an unknown country code", () => {
    const { stations, legs } = batteryPassToSupplyChain({
      ...DEMO_PASS,
      voluntary: { rawMaterialOrigins: [{ material: "lithium", country: "XXX" }] },
    });
    const [station] = stations;
    expect(legs.map(({ from }) => from)).toEqual(["processing"]);
    expect(station.label).toBe("Lithium, XXX");
    expect(station.coords).toBeUndefined();
    expect(station.country).toBeUndefined();
  });
});

describe("scoreBatteryPass", () => {
  it("uses 100 points from mandatory public fields only", () => {
    expect(CHECKLIST.reduce((sum, { weight }) => sum + weight, 0)).toBe(100);
    for (const { field } of CHECKLIST) {
      expect(schema.required, field).toContain(field);
      expect(isPublicField(field), field).toBe(true);
    }
  });

  it("gives the complete demo pass 100 points", () => {
    expect(scoreBatteryPass(mandatory)).toMatchObject({ value: 100, gaps: [] });
  });

  it("lists missing and empty fields as gaps", () => {
    const score = scoreBatteryPass({
      ...mandatory,
      manufacturingPlace: undefined,
      hazardousSubstances: [],
    });
    expect(score.value).toBe(70);
    expect(score.gaps).toEqual([
      { field: "manufacturingPlace", label: "Produktionsort", weight: 20 },
      { field: "hazardousSubstances", label: "Gefährliche Stoffe", weight: 10 },
    ]);
    expect(score.fulfilled).not.toContain("manufacturingPlace");
  });
});

describe("display", () => {
  it("has a label for every mandatory field", () => {
    expect(Object.keys(FIELD_LABELS).sort()).toEqual([...schema.required].sort());
  });

  it("formats every value without raw vocabulary links or objects", () => {
    for (const [field, value] of Object.entries(mandatory)) {
      const text = formatValue(value);
      expect(text, field).not.toMatch(/\/vocabs\/|\[object|undefined|—/);
      expect(text.trim(), field).not.toBe("");
    }
  });

  it("formats units, ranges and histograms", () => {
    expect(formatValue(mandatory.batteryWeight)).toBe("400 kg");
    expect(formatValue(mandatory.nominalVoltage)).toBe("400 V (bei -20 bis 55 °C)");
    expect(formatValue(mandatory.stateOfChargeHistogram)).toContain("0 bis 20 %: 200 h");
  });

  it("shows large power values in kW and computes the energy content", () => {
    expect(formatValue(mandatory.powerCapability)).toBe("147 kW");
    expect(energyKwh(mandatory.batteryCapacity.value, mandatory.nominalVoltage.value)).toBe(60);
  });

  it("shows the public and the restricted lifetime, never remaining cycles", () => {
    expect(isPublicField("expectedLifetimeCyclesRest")).toBe(true);
    expect(isPublicField("expectedLifetimeCycles")).toBe(false);
    expect(mandatory.expectedLifetimeCyclesRest).toBe(mandatory.expectedLifetimeCycles);
  });

  it("rounds to two significant digits", () => {
    expect(formatRounded(9341.7)).toBe("9.300");
    expect(formatRounded(68.19)).toBe("68");
    expect(formatRounded(0.0456)).toBe("0,046");
  });

  it("formats dates", () => {
    expect(formatValue(mandatory.manufacturingDate)).toBe("03.2026");
    expect(formatValue(mandatory.lastUpdate)).toBe("01.12.2026");
  });

  it("knows which fields are public", () => {
    expect(isPublicField("manufacturingPlace")).toBe(true);
    expect(isPublicField("detailedComposition")).toBe(false);
  });
});

describe("findBatteryPass", () => {
  it("finds only the demo pass", () => {
    expect(DEMO_LINK).toEqual({ gtin: "09506000134352", serial: "DEMO0001" });
    expect(findBatteryPass("09506000134352", "DEMO0001")).toBe(DEMO_PASS);
    expect(findBatteryPass("09506000134352", "OTHER")).toBeNull();
    expect(findBatteryPass("03017620422003", "DEMO0001")).toBeNull();
  });
});
