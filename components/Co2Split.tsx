"use client";

import { formatRange, formatRounded } from "@/lib/format";
import type { Leg, Station, SupplyChain, TransportMode } from "@/lib/types";
import { useReveal } from "./useReveal";

const MODES: Record<TransportMode, string> = {
  truck: "Lkw",
  ship: "Schiff",
  rail: "Bahn",
  air: "Flugzeug",
};

const percent = (value: number) => (value < 0.5 ? "weniger als 1" : String(Math.round(value)));

/** Which part of the way causes the CO2. Needs a total, otherwise there is nothing to split. */
export function Co2Split({ chain }: { chain: SupplyChain }) {
  const { co2eTotal, stations, legs } = chain;
  if (!co2eTotal) return null;
  const last = legs.find(({ to }) => to === "sale");
  const routes = stations
    .filter(({ role }) => role === "origin")
    .flatMap((station) => {
      const leg = legs.find(({ from }) => from === station.id);
      return leg ? [{ station, leg }] : [];
    });
  if (!last || routes.length === 0) return null;
  const kg = (chain.product.quantityG ?? 0) / 1000;

  return (
    <section className="bg-accent">
      <div className="wrap flex flex-col gap-8 py-[clamp(4rem,11vh,8rem)]">
        {routes.length === 1 ? (
          <SingleRoute first={routes[0].leg} last={last} kg={kg} />
        ) : (
          <SeveralRoutes routes={routes} last={last} kg={kg} chain={chain} />
        )}
        <p className="max-w-[38em]">
          Gerechnet mit Luftlinie mal Emissionsfaktor mal Gewicht. Nur Transport, ohne Herstellung,
          Kühlung und Verpackung.
          {co2eTotal.lowerBound && " Untergrenze, weil der Seeweg länger ist als die Luftlinie."}
        </p>
      </div>
    </section>
  );
}

function SingleRoute({ first, last, kg }: { first: Leg; last: Leg; kg: number }) {
  const distance = first.distanceKm + last.distanceKm;
  const emissions = first.co2eGPerKg + last.co2eGPerKg;
  const truck = [first, last].find(({ mode }) => mode === "truck");
  const mixed = first.mode !== last.mode && truck;
  const names =
    first.mode === last.mode
      ? [`${MODES[first.mode]} 1`, `${MODES[last.mode]} 2`]
      : [MODES[first.mode], MODES[last.mode]];
  if (distance === 0) return <h2 className="title-lg">Kein messbarer Weg.</h2>;
  return (
    <>
      <h2 className="title-lg max-w-[13em]">
        {mixed
          ? `Der Lkw fährt ${percent((truck.distanceKm / distance) * 100)}\u00a0% der Strecke und verursacht ${percent((truck.co2eGPerKg / emissions) * 100)}\u00a0% des CO₂.`
          : `Zwei Fahrten, zusammen ${formatRounded(emissions * kg)}\u00a0g CO₂e.`}
      </h2>
      <Bar
        title="Strecke"
        parts={[first.distanceKm, last.distanceKm]}
        labels={[first, last].map((leg, i) => `${names[i]} ${formatRounded(leg.distanceKm)} km`)}
      />
      <Bar
        title="CO₂e, Schätzung"
        parts={[first.co2eGPerKg, last.co2eGPerKg]}
        labels={[first, last].map(
          (leg, i) => `${names[i]} ${formatRounded(leg.co2eGPerKg * kg)} g`,
        )}
      />
    </>
  );
}

function Bar({ title, parts, labels }: { title: string; parts: number[]; labels: string[] }) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div ref={ref}>
      <p>{title}</p>
      <div
        aria-hidden="true"
        className="my-2 flex h-[clamp(3rem,9vh,5.5rem)] overflow-hidden rounded-[14px]"
      >
        {parts.map((part, i) => (
          <div
            key={labels[i]}
            className={`basis-0 transition-[flex-grow] duration-1000 ease-out ${i === 0 ? "bg-ink" : "bg-white"}`}
            style={{ flexGrow: shown ? part : (parts[0] + parts[1]) / 2 }}
          />
        ))}
      </div>
      <p className="flex flex-wrap justify-between gap-x-4 font-semibold">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </p>
    </div>
  );
}

function SeveralRoutes({
  routes,
  last,
  kg,
  chain,
}: {
  routes: { station: Station; leg: Leg }[];
  last: Leg;
  kg: number;
  chain: SupplyChain;
}) {
  const { ref, shown } = useReveal<HTMLUListElement>();
  const values = routes
    .map(({ station, leg }) => ({ station, grams: (leg.co2eGPerKg + last.co2eGPerKg) * kg }))
    .sort((a, b) => b.grams - a.grams);
  const { minG, maxG } = chain.co2eTotal!;
  return (
    <>
      <h2 className="title-lg max-w-[13em]">
        Je nach Herkunft {formatRange(minG, maxG)}&nbsp;g CO₂e.
      </h2>
      <p className="max-w-[38em]">
        Die Daten nennen {routes.length} Herkunftsländer, aber keine Anteile. Jeder Balken
        rechnet so, als käme die ganze Ware von dort.
      </p>
      <ul ref={ref} className="flex flex-col gap-5">
        {values.map(({ station, grams }) => (
          <li key={station.id}>
            <p className="flex flex-wrap justify-between gap-x-4 pb-1.5 font-semibold">
              <span>{station.label}</span>
              <span>{formatRounded(grams)} g</span>
            </p>
            <div
              aria-hidden="true"
              className="h-9 origin-left rounded-[10px] bg-ink transition-transform duration-1000 ease-out"
              style={{
                width: `${Math.max(1, (grams / maxG) * 100)}%`,
                transform: shown ? undefined : "scaleX(0)",
              }}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
