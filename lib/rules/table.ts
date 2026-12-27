import type { OriginRule } from "@/lib/types";

/** Which Open Food Facts products a rule covers. */
interface ProductMatcher {
  /** The product needs at least one of these tags. OFF adds the parents of a tag itself. */
  categories: string[];
  /** Any of these tags means: mixed, processed or wrongly categorised. No rule applies. */
  exclude: string[];
  /** Words in name, categories or ingredients that contradict the category. */
  contradiction?: RegExp;
}

export interface RuleEntry {
  rule: OriginRule;
  matches: ProductMatcher;
}

/**
 * The rule table (SPEC.md section 17). A row is only added after its wording was read
 * in the legal text. Tags were checked against the OFF category taxonomy on 2026-12-27.
 */
export const ORIGIN_RULES: RuleEntry[] = [
  {
    rule: {
      id: "virgin-olive-oil",
      productGroup: "Natives Olivenöl",
      obligation: "required",
      requirement:
        "Der Ursprung muss auf dem Etikett stehen. Statt eines Landes ist auch ein Verweis auf die EU zulässig, bei Mischungen auch auf Drittländer oder beides.",
      groupForm: "allowed",
      validFrom: "2022-11-24", // in force on day 20 after publication (4 Nov 2022), Art. 14
      sources: [
        {
          label: "Art. 8 VO (EU) 2022/2104",
          url: "https://eur-lex.europa.eu/eli/reg_del/2022/2104/oj",
          checkedOn: "2026-12-27",
        },
      ],
    },
    matches: {
      categories: ["en:virgin-olive-oils", "en:extra-virgin-olive-oils"],
      exclude: [
        // OFF lists refined oil as a kind of virgin oil. By law it must not name an origin.
        "en:refined-olive-oils",
        "en:olive-pomace-oils",
        "en:olive-oil-mixes",
        "en:mixed-vegetable-oils",
        "en:flavoured-oils",
        "en:flavoured-olive-oils",
        "en:vegetable-oil-sprays",
      ],
      // "Bratöl" often contains refined oil, but can carry the tag for virgin oil.
      contradiction: /raffin|refin|\bbrat ?(oliven)?ol/,
    },
  },
  {
    rule: {
      id: "honey",
      productGroup: "Honig",
      obligation: "required",
      requirement:
        "Das Ursprungsland muss auf dem Etikett stehen. Bei Mischungen müssen alle Länder mit ihrem Anteil in Prozent genannt sein, der größte zuerst. Ältere Bestände dürfen noch mit einer Angabe wie „EU und Nicht-EU“ verkauft werden.",
      groupForm: "old-stock",
      validFrom: "2026-06-14",
      sources: [
        {
          label: "§ 3 Abs. 4 und § 6 HonigV",
          url: "https://www.gesetze-im-internet.de/honigv_2004/BJNR009200004.html",
          checkedOn: "2026-12-27",
        },
        {
          label: "Art. 1 und 6 Richtlinie (EU) 2024/1438",
          url: "https://eur-lex.europa.eu/eli/dir/2024/1438/oj",
          checkedOn: "2026-12-27",
        },
      ],
    },
    matches: {
      categories: ["en:honeys"],
      exclude: [
        "en:honey-based-preparations", // e.g. honey with royal jelly
        "en:syrups", // e.g. agave syrup, "miel de caña"
        "en:molasses",
        "en:meals",
      ],
    },
  },
];
