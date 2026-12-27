import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Co2Total } from "@/components/Co2Total";
import { LegList } from "@/components/LegList";
import { ScoreCard } from "@/components/ScoreCard";
import { SiteHeader } from "@/components/SiteHeader";
import { ExternalLink, SourcesBlock } from "@/components/SourcesBlock";
import { SupplyChainMap } from "@/components/SupplyChainMap";
import { DEMO_LINK, findBatteryPass } from "@/lib/batterypass/demo";
import {
  energyKwh,
  FIELD_LABELS,
  formatDate,
  formatValue,
  isPublicField,
} from "@/lib/batterypass/display";
import { batteryPassToSupplyChain } from "@/lib/batterypass/toSupplyChain";
import { paletteFor, paletteStyle } from "@/lib/journey/palette";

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
/** Omnibus IV, text adopted by Parliament on 24.11.2026 (Article 5 changes Article 52(3)). */
const AMENDMENT_URL = "https://data.europarl.europa.eu/distribution/doc/TA-10-2026-0382_en.pdf";
const DATA_POINTS_URL =
  "https://single-market-economy.ec.europa.eu/document/download/cd1e5e6c-4a4a-4b99-995a-49eb6916187e_en?filename=Digital+Batteries+Passport+-+data+point+by+category.pdf";
const FAQ_URL =
  "https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/eu-digital-product-passport-faq-batteries_en";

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

  return (
    <div className="bg-ground" style={paletteStyle(paletteFor(chain))}>
      <p
        role="note"
        className="sticky top-0 z-10 bg-example px-5 py-2 text-center text-base font-semibold"
      >
        Beispieldaten: Batterie, Hersteller und alle Werte sind erfunden.
      </p>
      <SiteHeader />
      <main>
        <div className="wrap flex flex-col gap-10 pt-8 pb-16 sm:pt-12">
          <header>
            <h1 className="title-lg max-w-[14em]">Beispiel-Batteriepass: {chain.product.name}</h1>
            <p className="pt-4 break-words">
              {chain.product.brand}, GTIN {gtin}, Seriennummer {serial}
            </p>
          </header>
          <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
            <div className="flex flex-col items-start gap-2">
              <p>
                <span className="block text-[clamp(3.25rem,9vw,6.5rem)] leading-[0.95] font-bold tracking-[-0.045em]">
                  {chain.score.value} von 100
                </span>
                <span className="block pt-1">Punkten im Transparenz-Score</span>
              </p>
              <a
                href="#score"
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                Was gezählt wird
              </a>
            </div>
            <Co2Total
              chain={chain}
              reasons={[
                "Der Beispielpass nennt nicht, wie viel jeder Rohstoff zum Gewicht der Batterie beiträgt.",
              ]}
            />
          </div>
          <Section title="Was ist ein Batteriepass?">
            <p>
              Ein Batteriepass ist ein digitaler Datensatz zu einer einzelnen Batterie. Ein
              QR-Code auf der Batterie führt dorthin. Der Pass zeigt zum Beispiel, wer die
              Batterie hergestellt hat, was sie enthält und wie sie entsorgt wird.
            </p>
          </Section>
        </div>

        <SupplyChainMap chain={chain} />

        <div id="stationen" className="wrap flex flex-col gap-16 py-[clamp(4rem,11vh,8rem)]">
          <Section title="Alle Stationen">
            <p>
              Die Herkunft der Rohstoffe ist eine freiwillige Beispielangabe. Das Datenmodell
              3.0.0 hat dafür kein eigenes Feld. Auch mit Batteriepass kann diese Angabe also
              fehlen.
            </p>
            <p>
              Das geschätzte CO₂ gilt je Kilogramm Ware. Verkaufsort ist Niederdorla, die Mitte
              Deutschlands.
            </p>
            <LegList chain={chain} />
          </Section>
          <Section title="Pflicht ab 18.02.2027">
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
              <p className="pb-3 text-base">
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
            <p>
              Die Sorgfaltspflichten gelten für Unternehmen ab dem{" "}
              {formatDate(later.dueDiligence.companiesFrom)}. Der erste Bericht dazu ist
              spätestens am 18.08.2028 fällig. So steht es in einer{" "}
              <ExternalLink href={AMENDMENT_URL}>Änderung der Verordnung</ExternalLink>, die
              Parlament und Rat im November und Dezember 2026 beschlossen haben. In Kraft tritt
              sie erst nach der Veröffentlichung im EU-Amtsblatt (Stand 27.12.2026).
            </p>
            <p className="text-base">
              Die <ExternalLink href={DATA_POINTS_URL}>Liste der Datenpunkte</ExternalLink> der
              EU-Kommission nennt für den Pass ebenfalls den 18.08.2028. Ihre ältere{" "}
              <ExternalLink href={FAQ_URL}>FAQ</ExternalLink> vom September 2026 nennt noch den
              August 2027.
            </p>
            <p className="text-base">
              Der CO₂-Fußabdruck gilt für die Batterie selbst und ist keine
              Transportschätzung von OpenTrace.
            </p>
          </Section>
        </div>

        <section id="score" className="wrap flex flex-col gap-6 pb-[clamp(4rem,11vh,8rem)]">
          <ScoreCard chain={chain} />
          <p className="max-w-[40em]">
            Zum Vergleich: Von den 100 meistgescannten Produkten mit Deutschlandbezug bei Open
            Food Facts hatten im Dezember 2026 nur 38 einen Eintrag zur Herkunft und zum
            Produktionsort.
          </p>
        </section>
      </main>
      <SourcesBlock chain={chain} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex max-w-[44em] flex-col gap-4">
      <h2 className="title-md">{title}</h2>
      {children}
    </section>
  );
}

function DataList({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <dl className="divide-y-2 divide-ink/15 rounded-2xl bg-white px-4">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-x-4 py-3 sm:grid-cols-[2fr_3fr]">
          <dt className="text-base">{label}</dt>
          <dd className="min-w-0 font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Expandable({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">{title}</summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}
