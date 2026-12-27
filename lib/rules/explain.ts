import { formatIsoDate } from "@/lib/format";
import { COUNTRIES } from "@/lib/geo/countries";
import { stripLanguagePrefix } from "@/lib/geo/match";
import type { OriginCheck, OriginGroup, OriginStatus, UnparsedValue } from "@/lib/types";
import { findOriginGroups } from "./index";

/** The origin check in plain words. Describes the database entry, never a breach of law. */
export interface OriginExplanation {
  headline: string;
  /** What the entry names: countries, "EU", or the original text if it is unreadable. */
  stated: string[];
  /** Label of the empty slot next to the stated values. Missing = no visible gap. */
  open?: string;
  duty: { answer: string; text: string };
  missing: { answer: string; text: string[] };
}

const HEADLINES: Record<OriginStatus, string> = {
  stated: "Herkunft angegeben",
  "group-only": "Herkunft nur grob angegeben",
  unreadable: "Eintrag zur Herkunft nicht lesbar",
  "required-missing": "Herkunft ist Pflicht, fehlt aber in der Datenbank",
  "voluntary-missing": "Herkunft ist freiwillig und nicht in der Datenbank",
  unclassified: "Herkunft nicht in der Datenbank",
};

const OPEN_SLOTS: Record<OriginStatus, string | undefined> = {
  stated: undefined,
  "group-only": "Land offen",
  unreadable: "Land nicht erkannt",
  "required-missing": "Kein Eintrag",
  "voluntary-missing": "Kein Eintrag",
  unclassified: "Kein Eintrag",
};

const GROUP_LABELS: Record<OriginGroup, string> = { eu: "EU", "non-eu": "Nicht-EU" };

const LOOK_AT_PACK = "Schau auf der Packung nach. Dort kann mehr stehen als in der Datenbank.";

export const groupLabels = (groups: OriginGroup[]) => groups.map((group) => GROUP_LABELS[group]);

function explainDuty({ rule }: OriginCheck): OriginExplanation["duty"] {
  if (!rule) {
    return {
      answer: "Nicht eingeordnet",
      text: "Für dieses Produkt hat OpenTrace keine geprüfte Regel. Ob die Herkunft angegeben sein muss, bleibt deshalb offen.",
    };
  }
  const answer = rule.obligation === "required" ? "Ja" : "Nein, freiwillig";
  return { answer: `${answer}. Produktart: ${rule.productGroup}`, text: rule.requirement };
}

function explainGroup({ rule }: OriginCheck): string {
  switch (rule?.groupForm) {
    case "allowed":
      return "Bei dieser Produktart ist eine grobe Angabe zulässig.";
    case "old-stock":
      return `Eine grobe Angabe ist nur noch auf Packungen aus der Zeit vor dem ${formatIsoDate(rule.validFrom)} zulässig. Der Eintrag kann von einer solchen Packung stammen.`;
    case "not-allowed":
      return "Bei dieser Produktart muss das Land genannt sein.";
    case undefined:
      return "Ob die grobe Angabe reicht, ist für dieses Produkt nicht geprüft.";
  }
}

function explainMissing(check: OriginCheck, unreadable: string[]): OriginExplanation["missing"] {
  const { status, countries, groups, rule } = check;
  switch (status) {
    case "stated": {
      const notes: [answer: string, text: string][] = [];
      if (groups.length > 0) {
        notes.push([
          "Vielleicht weitere Länder",
          `Neben den Ländern steht auch „${groupLabels(groups).join(" und ")}“ im Eintrag. Die Länderliste ist deshalb möglicherweise nicht vollständig.`,
        ]);
      }
      if (unreadable.length > 0) {
        notes.push([
          "Ein Teil ist nicht lesbar",
          `OpenTrace kann diesen Text keinem Land zuordnen: „${unreadable.join("“, „")}“.`,
        ]);
      }
      if (rule?.id === "honey" && countries.length > 1) {
        notes.push([
          "Vielleicht die Anteile",
          "Die Anteile der Länder wertet OpenTrace nicht aus. Schau dafür auf die Packung.",
        ]);
      }
      if (!rule) {
        notes.push([
          "Für welche Zutat das gilt",
          "Der Eintrag nennt ein Land, aber nicht, welche Zutat von dort kommt.",
        ]);
      }
      if (notes.length === 0) {
        return { answer: "Nichts", text: ["Zur Herkunft ist ein Land eingetragen."] };
      }
      // The most important note comes first and gives the short answer.
      return { answer: notes[0][0], text: notes.map(([, text]) => text) };
    }
    case "group-only":
      return {
        answer: "Das Land",
        text: [explainGroup(check), ...(rule?.groupForm === "allowed" ? [] : [LOOK_AT_PACK])],
      };
    case "unreadable":
      return {
        answer: "Ein erkennbares Land",
        text: ["Es gibt einen Eintrag, aber OpenTrace kann ihn keinem Land zuordnen.", LOOK_AT_PACK],
      };
    case "required-missing":
      return {
        answer: "Der Eintrag zur Herkunft",
        text: [
          "Er fehlt bei Open Food Facts. Über die Packung sagt das nichts aus.",
          "Schau dort nach, die Herkunft sollte auf dem Etikett stehen.",
        ],
      };
    case "voluntary-missing":
      return {
        answer: "Der Eintrag zur Herkunft",
        text: [LOOK_AT_PACK, "Steht dort nichts, kann nur der Hersteller Auskunft geben."],
      };
    case "unclassified":
      return { answer: "Der Eintrag zur Herkunft", text: [LOOK_AT_PACK] };
  }
}

export function explainOrigin(check: OriginCheck, unparsed: UnparsedValue[]): OriginExplanation {
  const unreadable = unparsed
    .filter(({ field, value }) => field === "origins_tags" && findOriginGroups(value).length === 0)
    .map(({ value }) => stripLanguagePrefix(value));
  const known = [
    ...check.countries.map((country) => COUNTRIES[country].name),
    ...groupLabels(check.groups),
  ];
  return {
    headline: HEADLINES[check.status],
    stated: check.status === "unreadable" ? unreadable.map((text) => `„${text}“`) : known,
    open: OPEN_SLOTS[check.status],
    duty: explainDuty(check),
    missing: explainMissing(check, unreadable),
  };
}
