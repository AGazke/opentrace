"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { buildSupplyChain, co2TotalBlockers, type TotalBlocker } from "@/lib/chain";
import { PALETTES, paletteFor, paletteStyle, type Palette } from "@/lib/journey/palette";
import type { OffProduct } from "@/lib/off/product";
import { Barcode } from "./Barcode";
import { Co2Split } from "./Co2Split";
import { Co2Total } from "./Co2Total";
import { LegList } from "./LegList";
import { SaleLocationControl } from "./SaleLocationControl";
import { OriginAnswer } from "./OriginAnswer";
import { ScoreCard } from "./ScoreCard";
import { SiteHeader } from "./SiteHeader";
import { ExternalLink, SourcesBlock } from "./SourcesBlock";
import { SupplyChainMap } from "./SupplyChainMap";
import { useSaleLocation } from "./useSaleLocation";

const BLOCKERS: Record<TotalBlocker, string> = {
  "quantity-missing": "Die Menge fehlt.",
  "quantity-not-in-grams": "Die Menge ist nicht in Gramm angegeben.",
  "origin-missing": "Die Herkunft der Zutaten fehlt.",
  "origin-not-recognised": "Nicht jede Herkunftsangabe lässt sich einem Land zuordnen.",
  "processing-missing": "Der Produktionsort fehlt oder ist nicht eindeutig.",
};

type Failure = { code: string; message: string };
type State =
  | { status: "loading" }
  | { status: "found"; product: OffProduct }
  | { status: "failed"; failure: Failure };

const OFFLINE: Failure = {
  code: "network",
  message: "Die Produktdaten konnten nicht geladen werden. Prüfe die Internetverbindung.",
};

async function loadProduct(ean: string, signal: AbortSignal): Promise<State> {
  const response = await fetch(`/api/product/${encodeURIComponent(ean)}`, { signal });
  const body = await response.json();
  return response.ok
    ? { status: "found", product: body as OffProduct }
    : { status: "failed", failure: (body as { error?: Failure }).error ?? OFFLINE };
}

export function ProductResult() {
  const { ean } = useParams<{ ean: string }>();
  return <Lookup key={ean} ean={ean} />;
}

function Lookup({ ean }: { ean: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadProduct(ean, controller.signal)
      .then(setState)
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "failed", failure: OFFLINE });
      });
    return () => controller.abort();
  }, [ean, attempt]);

  if (state.status === "found") return <Result product={state.product} />;
  if (state.status === "loading") return <Loading ean={ean} />;
  const { code, message } = state.failure;
  return (
    <Page palette={PALETTES.unknown}>
      <main className="wrap flex w-full flex-1 flex-col items-start justify-center gap-6 py-16">
        <h1 className="title-lg max-w-[12em]">
          {code === "not-found" ? "Dieses Produkt kennt die Datenbank nicht." : "Das hat nicht geklappt."}
        </h1>
        <p className="max-w-[34em]">{message}</p>
        {code === "not-found" ? (
          <p className="max-w-[34em]">
            Open Food Facts lebt vom Mitmachen. Du kannst das Produkt mit der Nummer {ean} dort{" "}
            <ExternalLink href="https://world.openfoodfacts.org/">selbst eintragen</ExternalLink>.
          </p>
        ) : (
          code !== "invalid-ean" && (
            <button
              type="button"
              onClick={() => {
                setState({ status: "loading" });
                setAttempt(attempt + 1);
              }}
              className="min-h-[3.75rem] rounded-full bg-deep px-8 text-xl font-semibold text-white"
            >
              Noch einmal versuchen
            </button>
          )
        )}
      </main>
    </Page>
  );
}

export function Loading({ ean }: { ean?: string }) {
  return (
    <Page palette={PALETTES.unknown}>
      <main
        role="status"
        className="flex flex-1 flex-col items-center justify-center gap-8 px-5 py-16"
      >
        {ean && <Barcode ean={ean} scanning className="h-28 w-56" />}
        <p className="text-xl font-semibold">Produktdaten werden geladen</p>
      </main>
    </Page>
  );
}

function Page({ palette, children }: { palette: Palette; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-ground" style={paletteStyle(palette)}>
      <SiteHeader />
      {children}
    </div>
  );
}

function Result({ product }: { product: OffProduct }) {
  const sale = useSaleLocation();
  const chain = useMemo(() => buildSupplyChain(product, sale), [product, sale]);
  const reasons = co2TotalBlockers(product).map((blocker) => BLOCKERS[blocker]);
  const { score, originCheck } = chain;
  const details = [product.brands, product.quantity, `EAN ${product.ean}`].filter(Boolean);

  return (
    <Page palette={paletteFor(chain)}>
      <main>
        <div className="wrap flex flex-col gap-10 pt-8 pb-16 sm:pt-12">
          <div>
            <h1 className="title-md max-w-[20em] hyphens-auto">
              {product.name ?? "Produkt ohne Namen"}
            </h1>
            <p className="pt-2 text-base">{details.join(", ")}</p>
          </div>
          {originCheck && <OriginAnswer chain={chain} check={originCheck} />}
          <div className="grid gap-x-12 gap-y-9 border-t-[3px] border-ink pt-6 md:grid-cols-2">
            <div className="flex flex-col items-start gap-2">
              <p>
                <span className="block title-lg font-bold tracking-[-0.045em]">
                  {score.value} von 100
                </span>
                <span className="block pt-1">Punkten im Transparenz-Score</span>
              </p>
              <a
                href="#score"
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                {score.gaps.length === 1 ? "Eine Angabe fehlt" : `${score.gaps.length} Angaben fehlen`}
              </a>
            </div>
            <Co2Total chain={chain} reasons={reasons} compact />
          </div>
          <SaleLocationControl />
        </div>

        <div id="reise">
          <SupplyChainMap chain={chain} />
        </div>
        <section id="stationen" className="bg-ground">
          <div className="wrap flex flex-col gap-10 py-[clamp(4rem,11vh,8rem)]">
            <h2 className="title-lg">Alle Stationen</h2>
            <LegList chain={chain} />
          </div>
        </section>
        <Co2Split chain={chain} />
        <section id="score" className="wrap py-[clamp(4rem,11vh,8rem)]">
          <ScoreCard chain={chain} />
        </section>
      </main>
      <SourcesBlock chain={chain} />
    </Page>
  );
}
