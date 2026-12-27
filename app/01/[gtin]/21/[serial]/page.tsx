import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DEMO_LINK, findBatteryPass } from "@/lib/batterypass/demo";
import {
  energyKwh,
  FIELD_LABELS,
  formatDate,
  formatRounded,
  formatValue,
  isPublicField,
} from "@/lib/batterypass/display";
import { CHECKLIST } from "@/lib/batterypass/score";
import { batteryPassToSupplyChain } from "@/lib/batterypass/toSupplyChain";
import type { SupplyChain, TransparencyScore, TransportMode } from "@/lib/types";

// Fully static: unknown GTINs and serials get a real 404 status.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return DEMO_LINK?.serial
    ? [{ gtin: DEMO_LINK.gtin, serial: DEMO_LINK.serial }]
    : [];
}

export const metadata: Metadata = {
  title: "Beispiel-Batteriepass | OpenTrace",
  description:
    "Fiktiver Batteriepass nach dem Battery-Pass-Datenmodell 3.0.0. Alle Werte sind Beispieldaten.",
};

const REGULATION_URL = "https://eur-lex.europa.eu/eli/reg/2023/1542/oj";
const DATA_POINTS_URL =
  "https://single-market-economy.ec.europa.eu/document/download/cd1e5e6c-4a4a-4b99-995a-49eb6916187e_en?filename=Digital+Batteries+Passport+-+data+point+by+category.pdf";
const FAQ_URL =
  "https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/eu-digital-product-passport-faq-batteries_en";
const DATA_MODEL_URL = "https://git.gefeg.com/bp/BatteryPassDataModel";

/** Shown directly. All other mandatory fields are in the expandable lists. */
const HIGHLIGHTS = [
  "manufacturerIdentification",
  "manufacturingPlace",
  "manufacturingDate",
  "batteryChemistry",
  "batteryCapacity",
  "batteryWeight",
  "criticalRawMaterials",
  "expectedLifetimeCyclesRest",
];

export default async function BatteryPassPage({
  params,
}: PageProps<"/01/[gtin]/21/[serial]">) {
  const { gtin, serial } = await params;
  const pass = findBatteryPass(gtin, serial);
  if (!pass) notFound();

  const chain = batteryPassToSupplyChain(pass);
  const { mandatory, later } = pass;
  const plant = chain.stations.find(({ role }) => role === "processing");
  const origins = chain.stations.filter(({ role }) => role === "origin");

  // The country code reads better as a country name.
  const text = (field: string) =>
    field === "manufacturingPlace" && plant
      ? plant.label
      : formatValue(mandatory[field]);
  const rows = (fields: string[]) =>
    fields.map((field): [string, string] => [FIELD_LABELS[field], text(field)]);

  const allFields = Object.keys(FIELD_LABELS);
  const furtherPublic = allFields.filter(
    (field) => isPublicField(field) && !HIGHLIGHTS.includes(field),
  );
  const restricted = allFields.filter((field) => !isPublicField(field));

  // TODO(merge B): replace the local building blocks below with components/
  // (badges, map, leg list, score).
  return (
    <>
      <p
        role="note"
        className="sticky top-0 z-10 bg-amber-300 px-6 py-2 text-center text-sm font-medium text-amber-950"
      >
        Beispieldaten: Batterie, Hersteller und alle Werte sind erfunden.
      </p>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-8">
        <header className="flex flex-col gap-2">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Beispiel-Batteriepass
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">{chain.product.name}</h1>
          <p>{chain.product.brand}</p>
          <p className="text-sm break-words text-zinc-600 dark:text-zinc-400">
            GTIN {gtin}, Seriennummer {serial}
          </p>
        </header>

        <Section title="Was ist ein Batteriepass?">
          <p>
            Ein Batteriepass ist ein digitaler Datensatz zu einer einzelnen Batterie. Ein
            QR-Code auf der Batterie führt dorthin. Der Pass zeigt zum Beispiel, wer die
            Batterie hergestellt hat, was sie enthält und wie sie entsorgt wird.
          </p>
        </Section>

        <Section title="Pflicht ab 18.02.2027">
          {/* TODO(M5): re-check date before launch */}
          <p>
            Ab dem 18.02.2027 brauchen Batterien für Elektrofahrzeuge und leichte
            Verkehrsmittel sowie Industriebatterien über 2 kWh einen digitalen
            Batteriepass. Grundlage ist{" "}
            <ExternalLink href={REGULATION_URL}>
              Artikel 77 der Verordnung (EU) 2023/1542
            </ExternalLink>
            . Die Pflicht gilt für Batterien, die ab diesem Tag auf den Markt kommen. Die
            Beispielbatterie kam schon 2026 auf den Markt und bräuchte noch keinen Pass.
          </p>
          <DataList
            rows={[
              ...rows(HIGHLIGHTS),
              [
                "Energieinhalt (berechnet: Kapazität mal Nennspannung)",
                `${formatValue(energyKwh(mandatory.batteryCapacity.value, mandatory.nominalVoltage.value))} kWh`,
              ],
            ]}
          />
          <Expandable title={`Weitere öffentliche Pflichtangaben (${furtherPublic.length})`}>
            <DataList rows={rows(furtherPublic)} />
          </Expandable>
          <Expandable title={`Pflichtangaben mit beschränktem Zugriff (${restricted.length})`}>
            <p className="pb-3 text-sm">
              Diese Angaben sind Pflicht, aber laut Datenmodell nicht öffentlich. Je
              nach Angabe sehen sie zum Beispiel Käufer, Werkstätten, Recycler oder
              Behörden. Hier sind sie nur sichtbar, weil es Beispieldaten sind.
            </p>
            <DataList rows={rows(restricted)} />
          </Expandable>
        </Section>

        <Section title="Kommt später">
          <p>
            Diese Angaben sind im Datenmodell 3.0.0 noch nicht enthalten, weil sie zum
            Start nicht verlangt werden.
          </p>
          <DataList
            rows={[
              [
                "CO₂-Fußabdruck der Batterie",
                `${formatValue(later.carbonFootprint.valueKgCo2ePerKwh)} kg CO₂e je kWh`,
              ],
              [
                "Recyclinganteil",
                `Kobalt ${formatValue(later.recycledContent.cobaltPercent)} %, ` +
                  `Lithium ${formatValue(later.recycledContent.lithiumPercent)} %, ` +
                  `Nickel ${formatValue(later.recycledContent.nickelPercent)} %`,
              ],
              [
                "Sorgfaltspflichten in der Lieferkette",
                later.dueDiligence.reportTitle,
              ],
            ]}
          />
          {/* TODO(M5): re-check both dates before launch, the Commission's sources disagree */}
          <p>
            Die Sorgfaltspflichten gelten für Unternehmen ab dem{" "}
            {formatDate(later.dueDiligence.companiesFrom)}. Ab wann der Bericht dazu im Pass
            stehen muss, beantwortet die EU-Kommission unterschiedlich: Ihre{" "}
            <ExternalLink href={DATA_POINTS_URL}>Liste der Datenpunkte</ExternalLink> nennt
            den 18.08.2028, ihre <ExternalLink href={FAQ_URL}>FAQ</ExternalLink> den August
            2027.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Der CO₂-Fußabdruck gilt für die Batterie selbst und ist keine
            Transportschätzung von OpenTrace.
          </p>
        </Section>

        <Section title="Herkunft der Rohstoffe" note="Freiwillige Beispielangabe">
          <p>
            Das Datenmodell 3.0.0 hat kein eigenes Feld für das Herkunftsland der
            Rohstoffe. Auch mit Batteriepass kann diese Angabe also fehlen.
          </p>
          <ul className="list-disc pl-5">
            {origins.map(({ id, label }) => (
              <li key={id}>{label}</li>
            ))}
          </ul>
        </Section>

        <Section title="Transportwege" note="Schätzung">
          <p>
            Geschätzter CO₂-Ausstoß je Kilogramm Ware. Verkaufsort ist
            Niederdorla, der Mittelpunkt Deutschlands (Annahme).
          </p>
          <Legs chain={chain} />
          <p>
            Ein Gesamtwert fehlt: Der Beispielpass nennt nicht, wie viel jeder Rohstoff
            zum Gewicht der Batterie beiträgt.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Methode: Luftlinie mal Emissionsfaktor. Innerhalb eines Kontinents wird ein
            Lkw angenommen, sonst ein Containerschiff. Untergrenze heißt: Der echte
            Seeweg ist länger als die Luftlinie. Landwege zum und vom Hafen sind nicht
            eigens berechnet. Länder sind auf ihren Mittelpunkt
            reduziert.
          </p>
        </Section>

        <Section title="Transparenz-Score">
          <Score score={chain.score} />
          <p>
            Zum Vergleich: Von den 100 meistgescannten Produkten mit Deutschlandbezug
            bei Open Food Facts hatten im Dezember 2026 nur 38 einen Eintrag zur
            Herkunft und zum Produktionsort.
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Der Score zählt nur öffentliche Pflichtangaben. Ein vollständiger Pass
            erreicht deshalb immer 100 Punkte. Lebensmittel haben eine andere
            Checkliste, die Punktzahlen sind nicht direkt vergleichbar.
          </p>
        </Section>

        <footer className="border-t border-zinc-300 pt-4 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <p>
            Datenmodell:{" "}
            <ExternalLink href={DATA_MODEL_URL}>Battery-Pass-Datenmodell 3.0.0</ExternalLink>,
            BatteryPass-Ready Consortium,{" "}
            <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
              CC BY 4.0
            </ExternalLink>
            . Die Werte stammen von OpenTrace und sind erfunden.
          </p>
          <p>
            Emissionsfaktoren: GLEC Framework v3.3, Smart Freight Centre. Ländermittelpunkte:
            Natural Earth.
          </p>
        </footer>
      </main>
    </>
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {note && <p className="text-sm font-medium">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function DataList({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <dl className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-x-4 py-2 sm:grid-cols-[2fr_3fr]">
          <dt className="text-sm text-zinc-600 dark:text-zinc-400">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Expandable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary className="cursor-pointer py-2 font-medium">{title}</summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}

const MODE_LABELS: Record<TransportMode, string> = {
  truck: "Lkw",
  ship: "Containerschiff",
  rail: "Bahn",
  air: "Flugzeug",
};

function Legs({ chain }: { chain: SupplyChain }) {
  const label = (id: string) => chain.stations.find((s) => s.id === id)?.label ?? id;
  return (
    <ul className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {chain.legs.map((leg) => (
        <li key={leg.from} className="py-2">
          <p>
            {label(leg.from)} nach {label(leg.to)}
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {formatRounded(leg.distanceKm)} km, {MODE_LABELS[leg.mode]} (Annahme),{" "}
            {formatRounded(leg.co2eGPerKg)} g CO₂e je kg
            {leg.lowerBound && " (Untergrenze)"}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Score({ score }: { score: TransparencyScore }) {
  const fulfilled = CHECKLIST.filter(({ field }) => score.fulfilled.includes(field));
  return (
    <>
      <p className="text-2xl font-semibold">{score.value} von 100 Punkten</p>
      <DataList
        rows={[
          ...fulfilled.map(({ label, weight }): [string, string] => [
            label,
            `vorhanden, ${weight} Punkte`,
          ]),
          ...score.gaps.map(({ label, weight }): [string, string] => [
            label,
            `Lücke, ${weight} Punkte fehlen`,
          ]),
        ]}
      />
    </>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-2">
      {children}
    </a>
  );
}
