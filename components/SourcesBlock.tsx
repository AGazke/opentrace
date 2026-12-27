import Link from "next/link";
import type { ReactNode } from "react";
import type { SupplyChain } from "@/lib/types";

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="underline underline-offset-4">
      {children}
    </a>
  );
}

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";

export function SourcesBlock({ chain }: { chain: SupplyChain }) {
  const { dataset, product } = chain;
  return (
    <footer className="bg-deep text-white">
      <div className="wrap flex flex-col gap-4 py-16">
        <h2 className="title-md">Quellen und Lizenzen</h2>
        <ul className="flex max-w-[46em] flex-col gap-2 text-base">
          {dataset === "openfoodfacts" ? (
            <li>
              Produktdaten:{" "}
              <ExternalLink href={product.sourceUrl}>
                {product.name ?? product.ean} bei Open Food Facts
              </ExternalLink>
              , Datenbank unter{" "}
              <ExternalLink href="https://opendatacommons.org/licenses/odbl/1-0/">
                ODbL
              </ExternalLink>
              , Inhalte unter{" "}
              <ExternalLink href="https://opendatacommons.org/licenses/dbcl/1-0/">
                DbCL
              </ExternalLink>
              . Angaben ohne Gewähr.
            </li>
          ) : (
            <li>
              Datenmodell:{" "}
              <ExternalLink href="https://git.gefeg.com/bp/BatteryPassDataModel">
                Battery-Pass-Datenmodell 3.0.0
              </ExternalLink>
              , BatteryPass-Ready Consortium, <ExternalLink href={CC_BY}>CC BY 4.0</ExternalLink>
              . Die Werte stammen von OpenTrace und sind erfunden.
            </li>
          )}
          <li>
            Karte und Ländermittelpunkte:{" "}
            <ExternalLink href="https://www.naturalearthdata.com/">Natural Earth</ExternalLink>
            , gemeinfrei
          </li>
          {dataset === "openfoodfacts" && (
            <li>
              Koordinaten einzelner Orte:{" "}
              <ExternalLink href="https://www.geonames.org/">GeoNames</ExternalLink>,{" "}
              <ExternalLink href={CC_BY}>CC BY 4.0</ExternalLink>
            </li>
          )}
          <li>
            Emissionsfaktoren:{" "}
            <ExternalLink href="https://smartfreightcentre.org/page/glec">
              GLEC Framework v3.3
            </ExternalLink>
            , Smart Freight Centre
          </li>
        </ul>
        <Link
          href="/methode"
          className="flex min-h-11 items-center self-start font-semibold underline decoration-2 underline-offset-4"
        >
          So rechnet OpenTrace
        </Link>
      </div>
    </footer>
  );
}
