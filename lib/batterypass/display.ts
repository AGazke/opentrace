import schema from "@/data/schema/batterypass-3.0.0/EV_3.0.0.json";

/** German labels for all mandatory fields, in the order of the page. */
export const FIELD_LABELS: Record<string, string> = {
  manufacturerIdentification: "Hersteller",
  manufacturerPostalAddress: "Anschrift des Herstellers",
  manufacturingPlace: "Produktionsort",
  manufacturingDate: "Herstellungsdatum",
  batteryCategory: "Batteriekategorie",
  batteryIdentification: "Kennung der Batterie",
  batteryChemistry: "Zellchemie",
  batteryWeight: "Gewicht",
  batteryCapacity: "Kapazität",
  criticalRawMaterials: "Kritische Rohstoffe",
  hazardousSubstances: "Gefährliche Stoffe",
  renewableContentShare: "Anteil erneuerbarer Materialien",
  euDeclarationOfConformity: "EU-Konformitätserklärung",
  separateCollectionSymbol: "Symbol für getrennte Sammlung",
  wasteBatteryPreventionManagementInfo: "Vermeidung und Entsorgung",
  extinguishingAgent: "Löschmittel",
  minimalVoltage: "Mindestspannung",
  nominalVoltage: "Nennspannung",
  maximumVoltage: "Höchstspannung",
  originalPowerCapability: "Ursprüngliche Leistung",
  powerLimit: "Leistungsgrenzen",
  notInUseTemperatureRange: "Temperaturbereich bei Nichtgebrauch",
  internalCellResistance: "Innenwiderstand der Zelle",
  internalPackResistance: "Innenwiderstand des Batteriepacks",
  // Neither field means remaining cycles. The Commission's data point list (v4, 2026-11-19)
  // has the expected lifetime twice: no. 31 public, no. 59 restricted, under reference
  // conditions. The labels follow the access rights in the schema.
  expectedLifetimeCyclesRest: "Erwartete Lebensdauer in Ladezyklen",
  cycleLifeReferenceTest: "Referenztest zur Zyklenlebensdauer",
  cycleLifeChargeCRate: "C-Rate beim Zyklentest (Laden)",
  capacityExhaustionThreshold: "Schwelle für erschöpfte Kapazität",
  initialRoundTripEnergyEfficiency: "Wirkungsgrad zu Beginn (Laden und Entladen)",
  roundTripEfficiencyAtHalfCycleLife: "Wirkungsgrad zur halben Lebensdauer",
  digitalProductPassportId: "Kennung des Produktpasses",
  uniqueProductIdentifier: "Eindeutige Produktkennung",
  granularity: "Ebene des Passes",
  dppStatus: "Status des Passes",
  lastUpdate: "Letzte Aktualisierung",
  contentSpecificationIds: "Inhaltsspezifikation",
  registrantIdentity: "Für die Registrierung verantwortlich",
  batteryStatus: "Status der Batterie",
  detailedComposition: "Genaue Zusammensetzung",
  sparePartReplacementDetails: "Ersatzteile",
  dismantlingInformation: "Demontage",
  safetyMeasures: "Sicherheitsmaßnahmen",
  complianceTestReportResults: "Ergebnisse der Prüfberichte",
  ratedCapacity: "Bemessungskapazität",
  capacityFade: "Kapazitätsverlust",
  powerCapability: "Aktuelle Leistung",
  powerFade: "Leistungsverlust",
  internalResistance: "Innenwiderstand",
  internalResistanceIncrease: "Anstieg des Innenwiderstands",
  expectedLifetimeCycles: "Erwartete Lebensdauer in Ladezyklen (unter Referenzbedingungen)",
  expectedLifetimeYears: "Erwartete Lebensdauer in Jahren (unter Referenzbedingungen)",
  stateOfCertifiedEnergy: "Zustand der zertifizierten Energie (SOCE)",
  stateOfChargeHistogram: "Verteilung des Ladezustands",
  environmentalConditionHistogramSet: "Verteilung der Temperatur",
  negativeEvents: "Negative Ereignisse",
  numberOfChargingCycles: "Anzahl Ladezyklen",
  numberOfDischargingCycles: "Anzahl Entladezyklen",
};

/** The schema states per field who may read it. "public" means everyone. */
export function isPublicField(field: string): boolean {
  const properties: Record<string, { "x-AccessRights"?: string }> = schema.properties;
  const rights = properties[field]?.["x-AccessRights"];
  if (!rights) return false;
  return (JSON.parse(rights) as { read: string[] }).read.includes("public");
}

const UNITS: Record<string, string> = {
  ampereHour: "Ah",
  milliampereHour: "mAh",
  degreeCelsius: "°C",
  gram: "g",
  kilogram: "kg",
  hour: "h",
  ohm: "Ω",
  percent: "%",
  reciprocalHour: "1/h",
  volt: "V",
  watt: "W",
};

/** Vocabulary terms used by the demo pass. Unknown terms are shown as they are. */
const TERMS: Record<string, string> = {
  active: "aktiv",
  item: "einzelne Batterie",
  original: "Original (nicht aufgearbeitet)",
  electricVehicleBattery: "Batterie für Elektrofahrzeuge",
  lithiumIonNMC: "Lithium-Ionen (NMC)",
  lithium: "Lithium",
  cobalt: "Kobalt",
  nickelBatteryGrade: "Nickel in Batteriequalität",
  graphite: "Graphit",
  manganese: "Mangan",
  copper: "Kupfer",
};

const number = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 4 });

/** "2026-03" or "2026-12-01T09:00:00Z" to "03.2026" or "01.12.2026". */
export function formatDate(iso: string): string {
  return iso.slice(0, 10).split("-").reverse().join(".");
}

const rounded = new Intl.NumberFormat("de-DE", { maximumSignificantDigits: 2 });

/** Two significant digits, so an estimate does not look more exact than it is. */
export const formatRounded = (value: number): string => rounded.format(value);

const fragment = (uri: string) => uri.slice(uri.indexOf("#") + 1);
const unitSymbol = (uri: unknown) =>
  typeof uri === "string" ? (UNITS[fragment(uri)] ?? fragment(uri)) : "";

interface Bounds {
  lowerBound: number;
  upperBound: number;
}
const range = ({ lowerBound, upperBound }: Bounds) =>
  `${number.format(lowerBound)} bis ${number.format(upperBound)}`;

/** Turns any value of the passport into short German text. */
export function formatValue(value: unknown): string {
  if (typeof value === "number") return number.format(value);
  if (typeof value === "boolean") return value ? "ja" : "nein";
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}(-\d{2}T.*)?$/.test(value)) return formatDate(value);
    if (!value.includes("/vocabs/")) return value;
    return TERMS[fragment(value)] ?? fragment(value);
  }
  if (Array.isArray(value)) return value.map(formatValue).join(", ");
  if (typeof value !== "object" || value === null) return "keine Angabe";

  const object = value as Record<string, unknown>;
  if ("resourceTitle" in object) return `Dokument: ${object.resourceTitle}`;
  if ("lowerBound" in object && "unit" in object) {
    return `${range(object as unknown as Bounds)} ${unitSymbol(object.unit)}`;
  }
  if ("value" in object && "unit" in object) {
    const inKilowatts = unitSymbol(object.unit) === "W" && Number(object.value) >= 1000;
    const base = inKilowatts
      ? `${number.format(Number(object.value) / 1000)} kW`
      : `${formatValue(object.value)} ${unitSymbol(object.unit)}`;
    return object.valueRange ? `${base} (bei ${formatValue(object.valueRange)})` : base;
  }
  if ("bin" in object) {
    const bins = object.bin as (Bounds & { binValue: number })[];
    return bins
      .map(
        (bin) =>
          `${range(bin)} ${unitSymbol(object.binRangeUnit)}: ` +
          `${number.format(bin.binValue)} ${unitSymbol(object.binValueUnit)}`,
      )
      .join("; ");
  }
  return Object.values(object).map(formatValue).join("; ");
}

/** Energy content in kWh. Not a field of the passport: capacity [Ah] x nominal voltage [V]. */
export function energyKwh(capacityAh: number, nominalVoltage: number): number {
  return (capacityAh * nominalVoltage) / 1000;
}
