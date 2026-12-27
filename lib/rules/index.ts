import { normalizeName, stripLanguagePrefix } from "@/lib/geo/match";
import type { EvaluatedProduct } from "@/lib/off/evaluate";
import type { OffProduct } from "@/lib/off/product";
import type { OriginCheck, OriginGroup, OriginRule, OriginStatus } from "@/lib/types";
import { ORIGIN_RULES, type RuleEntry } from "./table";

export { ORIGIN_RULES } from "./table";

function covers({ matches }: RuleEntry, product: OffProduct): boolean {
  const has = (tag: string) => product.categoriesTags.includes(tag);
  if (!matches.categories.some(has) || matches.exclude.some(has)) return false;
  const texts = [product.name, product.ingredientsText, ...product.categoriesTags];
  return !texts.some((text) => text && matches.contradiction?.test(normalizeName(text)));
}

/** The rule for this product, or undefined. Never guesses: no clear category, no rule. */
export function findOriginRule(product: OffProduct): OriginRule | undefined {
  return ORIGIN_RULES.find((entry) => covers(entry, product))?.rule;
}

const EU = "(?:eu|ue|european union|europaische union|union europeenne|unione europea|union europea)";
const NON_EU = new RegExp(
  `\\b(?:non|no|nicht|außerhalb|ausserhalb|outside|hors)(?: (?:der|the|de l))? ${EU}\\b`,
  "g",
);
const ANY_EU = new RegExp(`\\b${EU}\\b`);

/** "en:european-union-and-non-european-union" gives both groups. */
export function findOriginGroups(entry: string): OriginGroup[] {
  const text = normalizeName(stripLanguagePrefix(entry));
  const rest = text.replace(NON_EU, " ");
  const groups: OriginGroup[] = [];
  if (ANY_EU.test(rest)) groups.push("eu");
  if (rest !== text) groups.push("non-eu");
  return groups;
}

/** Compares the origin entry with the rule for the product (SPEC.md section 17). */
export function checkOrigin(product: OffProduct, evaluated: EvaluatedProduct): OriginCheck {
  const rule = findOriginRule(product);
  const countries = evaluated.originCountries;
  const unparsedOrigins = evaluated.unparsed.filter(({ field }) => field === "origins_tags");
  const groups = [...new Set(unparsedOrigins.flatMap(({ value }) => findOriginGroups(value)))];

  let status: OriginStatus;
  if (countries.length > 0) status = "stated";
  else if (groups.length > 0) status = "group-only";
  else if (unparsedOrigins.length > 0) status = "unreadable";
  else if (!rule) status = "unclassified";
  else status = rule.obligation === "required" ? "required-missing" : "voluntary-missing";

  return { status, countries, groups, rule };
}
