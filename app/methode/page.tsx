import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProvenanceBadge } from "@/components/ProvenanceBadge";
import { SiteHeader } from "@/components/SiteHeader";
import { ExternalLink } from "@/components/SourcesBlock";
import { DEMO_LINK } from "@/lib/batterypass/demo";
import {
  GLEC_VERSION,
  SHIP_FACTORS,
  shipGPerTkm,
  TONNES_PER_TEU,
  TRUCK_G_PER_TKM,
} from "@/lib/co2/factors";
import type { TradeLane } from "@/lib/co2/lanes";
import { formatIsoDate } from "@/lib/format";
import { PALETTES, paletteStyle } from "@/lib/journey/palette";
import { ORIGIN_RULES } from "@/lib/rules";
import { SCORE_CRITERIA } from "@/lib/score";
import qrCode from "@/public/batterypass-demo-qr.png";

export const metadata: Metadata = {
  title: "Methode und Quellen | OpenTrace",
  description: "Wie OpenTrace die Herkunft einordnet, Stationen findet, CO₂ schätzt und den Transparenz-Score berechnet.",
};

const LANE_NAMES: Record<TradeLane, string> = {
  "europe-south-america": "Europa und Süd- oder Mittelamerika",
  "europe-africa": "Europa und Afrika",
  "europe-middle-east-india": "Europa und Nahost oder Indien",
  "europe-oceania": "Europa und Ozeanien",
  "asia-north-europe": "Asien und Nordeuropa",
  "asia-mediterranean": "Asien und Mittelmeer oder Schwarzes Meer",
  "north-europe-north-america-east": "Nordeuropa und Nordamerika oder Karibik",
  "mediterranean-north-america-west": "Mittelmeer und Nordamerika",
  "mediterranean-north-america-east": "Mittelmeer und Karibik",
  "north-europe-mediterranean": "Nordeuropa und Mittelmeer",
  "intra-mediterranean": "Innerhalb des Mittelmeers",
  average: "Alle anderen, Durchschnitt",
};

const formatShipFactor = (lane: TradeLane) =>
  shipGPerTkm(lane).toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const REASONS: Record<string, string> = {
  origins_tags: "Kern der Lieferkette",
  manufacturing_places_tags: "Zweite Station der Kette",
  emb_codes_tags: "Amtlich prüfbarer Standort",
  brands: "Zeigt, wer verantwortlich ist",
  packaging_tags: "Material und Entsorgung",
  labels_tags: "Externe Prüfung, zum Beispiel Bio oder Fairtrade",
  ingredients_text: "Grundangabe, meist Pflicht",
  product_quantity: "Nötig für die CO₂-Schätzung",
};

export default function MethodPage() {
  return (
    <div className="bg-ground" style={paletteStyle(PALETTES.Europe)}>
      <SiteHeader />
      <main>
        <div className="wrap pt-8 pb-16 sm:pt-12">
          <h1 className="title-xl max-w-[9em]">So rechnet OpenTrace</h1>
          <p className="max-w-[34em] pt-6 text-xl">
            OpenTrace zeigt nur, was in den Daten steht. Was angenommen oder geschätzt ist, trägt
            ein Etikett. Was fehlt, bleibt als Lücke sichtbar.
          </p>
        </div>

        <div className="wrap flex flex-col gap-16 pb-[clamp(4rem,11vh,8rem)]">
          <Section title="Was die Etiketten bedeuten">
            <dl className="grid gap-x-5 gap-y-3 sm:grid-cols-[auto_1fr]">
              <dt><ProvenanceBadge kind="data" /></dt>
              <dd>Der Wert stammt aus der Datenquelle.</dd>
              <dt><ProvenanceBadge kind="assumption" /></dt>
              <dd>Von OpenTrace angenommen, zum Beispiel das Transportmittel.</dd>
              <dt><ProvenanceBadge kind="estimate" /></dt>
              <dd>Nach der Methode auf dieser Seite berechnet.</dd>
              <dt><ProvenanceBadge kind="example" /></dt>
              <dd>Erfundene Werte im Beispiel-Batteriepass.</dd>
            </dl>
          </Section>

          <Section title="Wann die Herkunft Pflicht ist">
            <p>
              Ob die Herkunft auf der Packung stehen muss, hängt von der Produktart ab. OpenTrace
              liest sie aus den Kategorien bei Open Food Facts und vergleicht den Eintrag mit einer
              Regel. Die Regeln sind im Gesetzestext nachgelesen, keine KI entscheidet mit.
            </p>
            <ul className="divide-y-2 divide-ink/15 rounded-2xl bg-white px-4">
              {ORIGIN_RULES.map(({ rule }) => (
                <li key={rule.id} className="flex flex-col gap-1 py-3">
                  <span className="font-semibold">{rule.productGroup}</span>
                  <span>{rule.requirement}</span>
                  {rule.sources.map(({ label, url, checkedOn }) => (
                    <span key={url} className="text-base">
                      <ExternalLink href={url}>{label}</ExternalLink>, geprüft am{" "}
                      {formatIsoDate(checkedOn)}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <p>
              Alle anderen Produkte zeigt OpenTrace als „Nicht eingeordnet“. Das gilt auch, wenn Name
              oder Zutaten nicht zur Kategorie passen, und für Mischprodukte wie Müsli mit Honig.
            </p>
            <p>
              Fehlt eine Pflichtangabe in der Datenbank, kann sie trotzdem auf der Packung stehen.
              OpenTrace stellt keinen Rechtsverstoß fest und ist keine Rechtsberatung.
            </p>
          </Section>

          <Section title="Vom Strichcode zur Kette">
            <p>
              Die Nummer unter dem Strichcode führt zum Eintrag bei Open Food Facts, einer offenen
              Datenbank. Jedes erkannte Herkunftsland der Zutaten wird eine Station, dann folgt der
              Produktionsort. Fehlt er, zählt das Land aus einem gültigen Betriebscode. Letzte
              Station ist der Verkauf.
            </p>
            <p>
              Platzhalter wie „unknown“ zählen als fehlend. Ländergruppen wie „EU“ sind kein
              Herkunftsland. Texte, die OpenTrace keinem Ort zuordnen kann, stehen im Original auf
              der Ergebnisseite.
            </p>
            <p>
              Ist nur das Land bekannt, liegt der Punkt in der Landesmitte. Fehlt der
              Produktionsort, zeichnet OpenTrace keine Linie.
            </p>
            <p>
              Die Farbe einer Ergebnisseite steht für den Kontinent der ersten bekannten Station.
              Steht dort nur
              „EU“, gilt Europa. Grau heißt: Es ist kein Land bekannt.
            </p>
          </Section>
        </div>

        <section id="co2" className="bg-accent">
          <div className="wrap flex flex-col gap-6 py-[clamp(4rem,11vh,8rem)]">
            <h2 className="title-lg max-w-[12em]">CO₂ des Transports</h2>
            <p className="max-w-[40em] rounded-2xl bg-ink px-5 py-4 text-xl font-semibold text-white">
              Luftlinie in km × Emissionsfaktor × Gewicht in Tonnen
            </p>
            <ul className="grid items-start gap-4 md:grid-cols-2">
              <li className="rounded-2xl bg-white p-5">
                <h3 className="title-md">Lkw</h3>
                <p className="pt-2 text-xl font-semibold">
                  {TRUCK_G_PER_TKM} g CO₂e je Tonne und Kilometer
                </p>
                <p className="pt-2">
                  Sattelzug 34 bis 40 t, gemischte Ladung, Diesel. Enthält 5 % Zuschlag auf die
                  Strecke.
                </p>
                <p className="pt-2 text-base">
                  GLEC Framework v{GLEC_VERSION}, Tabelle 8, S. 102
                </p>
              </li>
              <li className="rounded-2xl bg-white p-5">
                <h3 className="title-md">Containerschiff</h3>
                <table className="mt-2 w-full">
                  <caption className="pb-2 text-left text-base">
                    g CO₂e je Tonne und Kilometer, nach Handelsroute
                  </caption>
                  <tbody className="divide-y-2 divide-ink/15">
                    {(Object.keys(SHIP_FACTORS) as TradeLane[]).map((lane) => (
                      <tr key={lane}>
                        <th scope="row" className="py-2 pr-4 text-left font-normal">
                          {LANE_NAMES[lane]}
                        </th>
                        <td className="py-2 text-right font-semibold tabular-nums">
                          {formatShipFactor(lane)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="pt-3">
                  Trockencontainer, gerechnet mit {TONNES_PER_TEU}&nbsp;t Ware je Container. Enthält
                  15 % Zuschlag auf die Strecke.
                </p>
                <p className="pt-2 text-base">
                  GLEC Framework v{GLEC_VERSION}, Tabellen 18 und 19, S. 113 bis 114. Ware je Container:
                  S. 182.
                </p>
              </li>
            </ul>
            <div className="flex max-w-[40em] flex-col gap-4">
              <p>
                Die Daten nennen nie ein Transportmittel. OpenTrace nimmt deshalb an: innerhalb
                eines Kontinents ein Lkw, zwischen Kontinenten ein Containerschiff.
              </p>
              <p>
                Welches Land zu welcher Handelsroute gehört, folgt der Liste von Clean Cargo. Ägypten
                zählt dort zu Nahost, die Türkei und Marokko zum Mittelmeer. Länder ohne Küste ordnet
                OpenTrace selbst zu. Passen zwei Routen, etwa bei
                Frankreich mit zwei Küsten oder bei den USA, gilt der niedrigere Wert.
              </p>
              <p>
                Bei mehreren Herkunftsländern fehlen die Anteile. Statt einer Summe steht dort eine
                Spanne vom niedrigsten bis zum höchsten Wert. Jedes Ende rechnet so, als käme die
                ganze Ware aus einem Land.
              </p>
              <p>
                Einen Gesamtwert gibt es nur, wenn das Gewicht, alle Herkunftsländer und der
                Produktionsort bekannt sind. Sonst nennt die App den Grund.
              </p>
            </div>
          </div>
        </section>

        <div className="wrap flex flex-col gap-16 py-[clamp(4rem,11vh,8rem)]">
          <Section title="Was die Schätzung nicht kann">
            <ul className="flex list-disc flex-col gap-2 pl-5">
              <li>Sie gilt nur für den Transport, nicht für Herstellung, Kühlung oder Verpackung.</li>
              <li>
                Der echte Seeweg ist länger als die Luftlinie. Werte mit Schiff sind deshalb eine
                Untergrenze.
              </li>
              <li>Auch Straßen sind länger als die Luftlinie. Der Zuschlag gleicht das wohl nicht ganz aus.</li>
              <li>Der Weg zum Hafen und vom Hafen weg ist nicht eigens berechnet.</li>
              <li>Länder sind auf ihren Mittelpunkt reduziert.</li>
            </ul>
          </Section>

          <Section title="Transparenz-Score">
            <p>
              Für jede ausgefüllte und auswertbare Angabe gibt es Punkte, zusammen 100. Der Score
              misst, was in der Datenbank offengelegt ist, nicht die Qualität der Lieferkette.
            </p>
            <ul className="divide-y-2 divide-ink/15 rounded-2xl bg-white px-4">
              {SCORE_CRITERIA.map(({ field, label, weight }) => (
                <li key={field} className="grid grid-cols-[1fr_auto] gap-x-4 py-3">
                  <span className="font-semibold">{label}</span>
                  <span className="font-semibold tabular-nums">{weight}</span>
                  <span className="text-base">{REASONS[field]}</span>
                </li>
              ))}
            </ul>
            <p>Der Beispiel-Batteriepass hat eine eigene Liste aus öffentlichen Pflichtangaben.</p>
          </Section>

          <Section title="Dein Standort">
            <p>
              OpenTrace fragt nur, wenn du es möchtest. Der Standort wird im Browser auf etwa 10 km
              gerundet, nicht gespeichert und an niemanden gesendet. Den Namen der nächsten Stadt
              findet die App in einer eigenen Liste für Deutschland, Österreich und die Schweiz. Auch die Karte kommt ohne
              fremden Kartendienst aus. Es gibt keine Cookies und keine Analyse-Tools.
            </p>
          </Section>

          {DEMO_LINK && (
            <Section title="Batteriepass zum Scannen">
              <p>
                Öffne OpenTrace auf dem Handy und scanne diesen Code von einem zweiten Bildschirm.
                Er führt zum{" "}
                <Link
                  href={`/01/${DEMO_LINK.gtin}/21/${DEMO_LINK.serial}`}
                  className="underline underline-offset-4"
                >
                  Beispiel-Batteriepass
                </Link>
                .
              </p>
              <Image
                src={qrCode}
                alt="QR-Code zum Beispiel-Batteriepass"
                className="w-60 rounded-2xl"
                unoptimized
              />
            </Section>
          )}

          <Section title="Quellen">
            <ul className="flex flex-col gap-2">
              <li>
                <ExternalLink href="https://world.openfoodfacts.org/">Open Food Facts</ExternalLink>
                , Datenbank unter ODbL, Inhalte unter DbCL
              </li>
              <li>
                <ExternalLink href="https://smartfreightcentre.org/page/glec">
                  GLEC Framework v3.3
                </ExternalLink>
                , Smart Freight Centre
              </li>
              <li>
                <ExternalLink href="https://www.bsr.org/files/clean-cargo/BSR-CCWG-Carbon-Emissions-Methodology.pdf">
                  Clean Cargo, Carbon Emissions Accounting Methodology
                </ExternalLink>
                , 2015, Länder je Handelsroute (S. 20 bis 21)
              </li>
              <li>
                <ExternalLink href="https://www.naturalearthdata.com/">Natural Earth</ExternalLink>,
                Karte und Ländermittelpunkte, gemeinfrei
              </li>
              <li>
                <ExternalLink href="https://www.geonames.org/">GeoNames</ExternalLink>, Ortsnamen
                und Koordinaten, CC BY 4.0
              </li>
              <li>
                <ExternalLink href="https://git.gefeg.com/bp/BatteryPassDataModel">
                  Battery-Pass-Datenmodell 3.0.0
                </ExternalLink>
                , BatteryPass-Ready Consortium, CC BY 4.0
              </li>
            </ul>
          </Section>
        </div>
      </main>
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
