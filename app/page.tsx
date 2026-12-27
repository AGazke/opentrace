import Link from "next/link";
import { Barcode } from "@/components/Barcode";
import { Belt } from "@/components/Belt";
import { EanForm } from "@/components/EanForm";
import { Scanner } from "@/components/Scanner";
import { SiteHeader } from "@/components/SiteHeader";
import { ExternalLink } from "@/components/SourcesBlock";
import { DEMO_LINK } from "@/lib/batterypass/demo";
import { buildSupplyChain, DEFAULT_SALE } from "@/lib/chain";
import { EXAMPLE_PRODUCTS } from "@/lib/config";
import { formatRounded } from "@/lib/format";
import { PALETTES, paletteStyle, type Palette } from "@/lib/journey/palette";
import jdGross from "@/lib/off/__fixtures__/jd-gross.json";
import { normalizeProduct } from "@/lib/off/product";

/** What each example shows (SPEC.md section 17) and the colour of its result page. */
const EXAMPLES: Record<(typeof EXAMPLE_PRODUCTS)[number]["ean"], { text: string; palette: Palette }> = {
  "20095291": {
    text: "Aus Ecuador übers Meer nach Deutschland",
    palette: PALETTES["South America"],
  },
  "8001250220011": { text: "Als Herkunft steht nur „EU“ da. Reicht das?", palette: PALETTES.Europe },
  "4023300900906": {
    text: "Bei Honig ist die Herkunft Pflicht. Kennt die Datenbank sie?",
    palette: PALETTES.unknown,
  },
  "3017620422003": { text: "Viele Zutaten, viele Lücken", palette: PALETTES.unknown },
};

// The moving text is a real record: Open Food Facts, retrieved on the date in the file.
const heroProduct = normalizeProduct(jdGross.response.product, jdGross.response.code);
const heroChain = buildSupplyChain(heroProduct, DEFAULT_SALE);
const RAW_TEXT = [
  ...heroProduct.originsTags,
  ...heroProduct.manufacturingPlacesTags,
  ...heroProduct.embCodesTags,
  heroProduct.quantity ?? "",
  ...heroProduct.packagingTags.slice(0, 2),
  ...heroProduct.labelsTags.slice(0, 2),
];
const CHAIN_TEXT = [
  ...heroChain.stations
    .filter(({ role }) => role !== "sale")
    .flatMap(({ id, label }) => {
      const leg = heroChain.legs.find(({ from }) => from === id);
      return leg ? [label, `${formatRounded(leg.distanceKm)} km`] : [label];
    }),
  "Regal",
];

const HEADLINE = [
  ["Wo", "war", "das,"],
  ["bevor", "es", "im"],
  ["Regal", "lag?"],
];

export default function Home() {
  return (
    <main style={paletteStyle(PALETTES["South America"])}>
      <section className="flex min-h-svh flex-col overflow-hidden bg-ground">
        <SiteHeader action={false} />
        <div className="wrap flex w-full flex-col items-center pt-[clamp(1.5rem,6vh,4.5rem)] text-center">
          <h1 className="title-xl">
            {HEADLINE.map((line, row) => (
              <span key={row} className="block">
                {line.map((word, i) => (
                  <span
                    key={word}
                    className="inline-block animate-word"
                    style={{ animationDelay: `${(row * 3 + i) * 70}ms` }}
                  >
                    {word}
                    {i < line.length - 1 && "\u00a0"}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className="max-w-[26em] pt-4 text-balance">
            Scanne ein Lebensmittel und sieh, ob seine Herkunft angegeben ist und ob sie es sein
            muss.
          </p>
          <div className="flex w-full flex-col items-center gap-5 pt-[clamp(1rem,3vh,2rem)]">
            <Scanner demo={DEMO_LINK} />
            <EanForm />
          </div>
        </div>
        <Belt ean={heroProduct.ean} raw={RAW_TEXT} chain={CHAIN_TEXT} />
      </section>

      <section className="bg-deep text-white">
        <div className="wrap flex flex-col gap-8 py-[clamp(4rem,11vh,8rem)]">
          <h2 className="title-lg max-w-[12em]">Gerade nichts zur Hand? Nimm eins davon.</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {EXAMPLE_PRODUCTS.map(({ ean, label }) => (
              <li key={ean}>
                <Link
                  href={`/p/${ean}`}
                  className="group flex h-full min-h-64 flex-col justify-between gap-8 overflow-hidden rounded-[2rem] bg-ground p-6 text-ink sm:p-8"
                  style={paletteStyle(EXAMPLES[ean].palette)}
                >
                  <span>
                    <span className="block text-[clamp(1.875rem,4vw,3rem)] leading-none font-bold tracking-[-0.035em]">
                      {label}
                    </span>
                    <span className="block pt-3">{EXAMPLES[ean].text}</span>
                  </span>
                  <Barcode
                    ean={ean}
                    className="h-20 w-40 self-end transition-transform duration-500 ease-settle group-hover:-translate-x-3 group-hover:-rotate-3"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-accent">
        <div className="wrap flex flex-col items-start gap-6 py-[clamp(4rem,11vh,8rem)]">
          <h2 className="title-lg max-w-[13em]">
            Ab 18. Februar 2027 brauchen Batterien für{" "}
            <span className="whitespace-nowrap">E-Autos</span> einen digitalen Produktpass.
          </h2>
          <p className="max-w-[36em]">
            So ein Pass legt offen, was bei Lebensmitteln oft fehlt. Wie das aussieht, zeigt ein
            erfundenes Beispiel.
          </p>
          {DEMO_LINK && (
            <Link
              href={`/01/${DEMO_LINK.gtin}/21/${DEMO_LINK.serial}`}
              className="flex min-h-[3.75rem] items-center rounded-full bg-ink px-7 text-xl font-semibold text-white"
            >
              Beispiel-Batteriepass ansehen
            </Link>
          )}
        </div>
      </section>

      <footer className="bg-ground">
        <div className="wrap flex flex-col gap-4 py-16">
          <p className="max-w-[38em]">
            OpenTrace ist ein Herkunfts-Check für Lebensmittel. Die App sieht nur, was in der
            Datenbank steht, und ist keine Rechtsberatung. Gebaut von Adrian Gazke.
          </p>
          <p className="max-w-[38em] text-base">
            Produktdaten:{" "}
            <ExternalLink href={heroChain.product.sourceUrl}>Open Food Facts</ExternalLink> (
            <ExternalLink href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</ExternalLink>
            ). Der bewegte Text oben ist der Eintrag zu J. D. Gross Zartbitter, abgerufen am{" "}
            {jdGross.retrievedAt.split("-").reverse().join(".")}.
          </p>
          <p className="flex flex-wrap gap-x-6 font-semibold">
            <Link href="/methode" className="flex min-h-11 items-center underline underline-offset-4">
              Methode und Quellen
            </Link>
            <a
              href="https://github.com/AGazke/opentrace"
              className="flex min-h-11 items-center underline underline-offset-4"
            >
              Quellcode
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
