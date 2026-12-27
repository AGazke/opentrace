// Independent arithmetic and structure checks for the demo battery passport.
// Uses no project code on purpose, so a bug there cannot hide here. Read-only.
// Usage: node check-pass.mjs [repo-dir]
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? ".";
const read = (path) => readFileSync(join(root, path), "utf8");
const SCHEMA_DIR = "data/schema/batterypass-3.0.0";

const pass = JSON.parse(read("data/batterypass-demo.json"));
const schemaText = read(`${SCHEMA_DIR}/EV_3.0.0.json`);
const schema = JSON.parse(schemaText);
const m = pass.mandatory;

let failed = 0;
function check(name, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `: ${detail}` : ""}`);
}
const info = (name, detail) => console.log(`INFO  ${name}: ${detail}`);
const near = (a, b, tolerance = 0.005) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b));
const sum = (bins) => bins.reduce((total, { binValue }) => total + binValue, 0);

// Structure
const present = Object.keys(m);
const missing = schema.required.filter((field) => !present.includes(field));
const extra = present.filter((field) => !schema.required.includes(field));
check("all required fields present", missing.length === 0, missing.join(", "));
check("no optional field in the mandatory part", extra.length === 0, extra.join(", "));
const hash = createHash("sha256").update(schemaText).digest("hex");
check("schema copy matches the hash in SOURCE.md", read(`${SCHEMA_DIR}/SOURCE.md`).includes(hash));
check("example data notice in the file", /example data/i.test(pass.notice ?? ""));

// GTIN, serial number and address
const link = new URL(m.uniqueProductIdentifier);
const [, gtin, serial] = link.pathname.match(/\/01\/(\d{14})\/21\/([^/]+)$/) ?? [];
const digits = (gtin ?? "").split("").map(Number);
const checksum = digits.slice(0, 13).reduce((t, d, i) => t + d * (i % 2 === 0 ? 3 : 1), 0);
check("GTIN check digit", digits.length === 14 && (10 - (checksum % 10)) % 10 === digits[13], gtin);
check("serial number equals the one in the address", serial === m.batteryIdentification.serialNumber);

// Values that must agree with each other
const fade = (now, before) => (1 - now / before) * 100;
check("power fade", near(fade(m.powerCapability.value, m.originalPowerCapability.value), m.powerFade.value));
check(
  "resistance increase",
  near((m.internalResistance.value / m.internalPackResistance.value - 1) * 100, m.internalResistanceIncrease.value),
);
check(
  "voltage order",
  m.minimalVoltage.value < m.nominalVoltage.value && m.nominalVoltage.value < m.maximumVoltage.value,
);
check(
  "efficiency does not rise with age",
  m.roundTripEfficiencyAtHalfCycleLife.value <= m.initialRoundTripEnergyEfficiency.value,
);
const socHours = sum(m.stateOfChargeHistogram[0].bin);
const tempHours = sum(m.environmentalConditionHistogramSet.environmentalConditionHistogram[0].bin);
check("both histograms cover the same hours", socHours === tempHours, `${socHours} h, ${tempHours} h`);
const age = (Date.parse(m.lastUpdate) - Date.parse(`${m.manufacturingDate}-01`)) / 3_600_000;
check("histogram hours fit the battery's age", socHours <= age, `${socHours} h of at most ${age} h`);

// Needs judgement
const unitFactor = m.batteryCapacity.unit.endsWith("#milliampereHour") ? 0.001 : 1;
const kwh = (m.nominalVoltage.value * m.batteryCapacity.value * unitFactor) / 1000;
const kg = m.batteryWeight.value * (m.batteryWeight.unit.endsWith("#gram") ? 0.001 : 1);
info("energy", `${kwh} kWh`);
info("energy density", `${(kwh * 1000) / kg} Wh/kg (EV packs: very roughly 100 to 200)`);
info("cycles", JSON.stringify({
  expectedLifetimeCycles: m.expectedLifetimeCycles,
  expectedLifetimeCyclesRest: m.expectedLifetimeCyclesRest,
  charging: m.numberOfChargingCycles,
}));
info("manufactured", m.manufacturingDate);
info("later", JSON.stringify(pass.later));
info("voluntary", JSON.stringify(pass.voluntary));
const isPublic = (field) =>
  JSON.parse(schema.properties[field]["x-AccessRights"]).read.includes("public");
info("restricted mandatory fields", schema.required.filter((field) => !isPublic(field)).join(", "));

console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;
