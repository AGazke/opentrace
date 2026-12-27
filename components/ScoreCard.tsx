"use client";

import { CHECKLIST } from "@/lib/batterypass/score";
import { groupLabels } from "@/lib/rules/explain";
import { SCORE_CRITERIA } from "@/lib/score";
import type { SupplyChain } from "@/lib/types";
import { useReveal } from "./useReveal";

/** Names that fit into a narrow container on a phone. The gap list has the full label. */
const SHORT_LABELS: Record<string, string> = {
  emb_codes_tags: "Betriebscode",
  brands: "Marke",
  labels_tags: "Labels",
  ingredients_text: "Zutaten",
  euDeclarationOfConformity: "EU-Konformität",
  wasteBatteryPreventionManagementInfo: "Entsorgung",
  hazardousSubstances: "Gefahrstoffe",
  renewableContentShare: "Erneuer\u00adbar",
};

export interface ScoreItem {
  field: string;
  label: string;
  weight: number;
}

const ROW = 25; // four rows of 25 points

/** Fills rows of 25 points, heaviest first. Both checklists fit without a remainder. */
export function packRows(items: readonly ScoreItem[]): ScoreItem[] {
  const waiting = [...items].sort((a, b) => b.weight - a.weight);
  const packed: ScoreItem[] = [];
  let room = ROW;
  while (waiting.length > 0) {
    const index = waiting.findIndex(({ weight }) => weight <= room);
    if (index === -1) {
      room = ROW;
      continue;
    }
    const [item] = waiting.splice(index, 1);
    packed.push(item);
    room = room === item.weight ? ROW : room - item.weight;
  }
  return packed;
}

function disclosedValue(chain: SupplyChain, field: string): string {
  const { stations, product } = chain;
  const labels = (...roles: string[]) =>
    stations
      .filter(({ role }) => roles.includes(role))
      .map(({ label }) => label)
      .join(", ");
  switch (field) {
    case "origins_tags":
      return labels("origin") || "vorhanden";
    case "manufacturing_places_tags":
    case "manufacturingPlace":
      return labels("processing") || "vorhanden";
    case "brands":
    case "manufacturerIdentification":
      return product.brand ?? "vorhanden";
    default:
      return "vorhanden";
  }
}

/** Every container is one piece of information, its width is its weight. Gaps stay empty. */
export function ScoreCard({ chain }: { chain: SupplyChain }) {
  const { ref, shown } = useReveal<HTMLUListElement>();
  const { score, dataset, unparsed } = chain;
  const example = dataset === "batterypass-demo";
  const items = packRows(example ? CHECKLIST : SCORE_CRITERIA);
  const rejected = (field: string) =>
    unparsed.filter((entry) => entry.field === field).map(({ value }) => value);
  // "EU" is readable, it is just not a country. It must not say "nicht auswertbar" here.
  const groups =
    chain.originCheck?.status === "group-only" ? groupLabels(chain.originCheck.groups) : [];
  const isGroupOnly = (field: string) => field === "origins_tags" && groups.length > 0;
  const gapFields = new Set(score.gaps.map(({ field }) => field));
  const others = unparsed.filter(({ field }) => !gapFields.has(field));

  return (
    <div className="flex flex-col gap-10">
      <h2 className="title-lg max-w-[13em]">{score.value} von 100 Punkten offengelegt</h2>
      <div>
        <ul
          ref={ref}
          aria-label="Bewertete Angaben"
          className="grid grid-cols-[repeat(25,minmax(0,1fr))] gap-1.5 overflow-hidden pt-1.5"
        >
          {items.map(({ field, label, weight }, index) => {
            const filled = score.fulfilled.includes(field);
            return (
              <li
                key={field}
                className={`flex h-[clamp(5.25rem,13vh,7.5rem)] flex-col justify-between overflow-hidden rounded-[7px] px-2 py-2 text-sm leading-tight sm:px-3 sm:text-base ${
                  filled
                    ? "container-ribs transition-transform duration-500 ease-settle"
                    : "border-[3px] border-dashed border-ink"
                }`}
                style={{
                  gridColumn: `span ${weight}`,
                  transform: filled && !shown ? "translateY(-35rem)" : undefined,
                  transitionDelay: `${(items.length - 1 - index) * 45}ms`,
                }}
              >
                <b className="tracking-[-0.02em]">{SHORT_LABELS[field] ?? label}</b>
                {weight > 5 ? (
                  <span className="line-clamp-2 text-[0.8125rem] sm:text-base">
                    {filled
                      ? disclosedValue(chain, field)
                      : isGroupOnly(field)
                        ? `Nur ${groups.join(" und ")}`
                        : rejected(field).length > 0
                        ? "Nicht auswertbar"
                        : "Keine Angabe"}
                  </span>
                ) : (
                  <span className="sr-only">{filled ? "vorhanden" : "keine Angabe"}</span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-3 h-3 rounded-md bg-ink" />
      </div>

      {score.gaps.length > 0 && (
        <div>
          <h3 className="title-md pb-3">Was fehlt</h3>
          <ul className="flex flex-col gap-3">
            {score.gaps.map(({ field, label, weight }) => (
              <li
                key={field}
                className="flex flex-col gap-x-6 rounded-2xl border-[3px] border-dashed border-ink px-4 py-3 sm:flex-row sm:flex-wrap sm:justify-between"
              >
                <span className="font-semibold">{label}</span>
                <span>{weight} Punkte fehlen</span>
                {isGroupOnly(field) && (
                  <span className="basis-full">
                    Nur grob angegeben: {groups.join(" und ")}. Punkte gibt es erst für ein Land.
                  </span>
                )}
                {!isGroupOnly(field) && rejected(field).length > 0 && (
                  <span className="basis-full break-words">
                    Angabe vorhanden, aber nicht auswertbar: „{rejected(field).join("“, „")}“
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {others.length > 0 && (
        <div>
          <h3 className="title-md pb-3">Nicht ausgewertet</h3>
          <p className="max-w-[40em] pb-3">
            Diese Texte stehen im Original in der Datenbank. OpenTrace kann sie keinem Ort
            zuordnen.
          </p>
          <ul className="flex flex-wrap gap-2">
            {others.map(({ field, value }) => (
              <li
                key={`${field}-${value}`}
                className="max-w-full rounded-lg bg-white px-3 py-1.5 break-words"
              >
                {value}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="max-w-[40em]">
        {example
          ? "Der Score zählt nur öffentliche Pflichtangaben. Ein vollständiger Pass erreicht deshalb immer 100 Punkte. Lebensmittel haben eine andere Checkliste, die Punktzahlen sind nicht direkt vergleichbar."
          : "Der Score misst, was in der Datenbank offengelegt ist, nicht die Qualität der Lieferkette. Eine Lücke kann auch bedeuten, dass die Angabe bei Open Food Facts noch fehlt."}
      </p>
    </div>
  );
}
