import type { ReactNode } from "react";
import { formatRounded } from "@/lib/format";
import { isWithinCountry } from "@/lib/journey/journey";
import type { Leg, Station, StationRole, SupplyChain, TransportMode } from "@/lib/types";
import { MethodLink } from "./Co2Total";
import { ProvenanceBadge } from "./ProvenanceBadge";

const MODE_LABELS: Record<TransportMode, string> = {
  truck: "Lkw",
  ship: "Containerschiff",
  rail: "Bahn",
  air: "Flugzeug",
};

const ROLE_LABELS: Record<StationRole, string> = {
  origin: "Herkunft",
  processing: "Herstellung",
  packing: "Verpackung, laut Betriebscode",
  sale: "Verkauf",
};

function placeNote({ coords, precision }: Station): string | undefined {
  if (!coords) return "Ort unbekannt, deshalb nicht auf der Karte.";
  if (precision === "country") return "Nur das Land ist bekannt. Der Punkt zeigt die Landesmitte.";
  if (precision === "region") return "Der Punkt zeigt die Mitte der Region.";
  if (precision === "user") return "Auf etwa 10 km gerundet.";
  return undefined;
}

/** All stations and legs as text. Holds everything that the moving map shows. */
export function LegList({ chain }: { chain: SupplyChain }) {
  const { stations, legs, product, co2eTotal } = chain;
  const originCount = stations.filter(({ role }) => role === "origin").length;
  const find = (id: string) => stations.find((station) => station.id === id);
  return (
    <ol className="flex flex-col">
      {stations.map((station, index) => {
        const leg = legs.find(({ from }) => from === station.id);
        const target = leg && find(leg.to);
        const note = placeNote(station);
        // With several origins the shares are unknown, so grams per kg is the only honest unit.
        const perPack = co2eTotal && (station.role !== "origin" || originCount === 1);
        const isLast = station.role === "sale";
        // Several origins are no chain: only the last one is drawn as connected to the next stop.
        const isConnected = leg !== undefined && stations[index + 1]?.id === leg.to;
        return (
          <li key={station.id} className="relative pb-8 pl-9 last:pb-0">
            {!isLast && (isConnected || !leg) && (
              <span
                aria-hidden="true"
                className={`absolute top-3 -bottom-3 left-[9px] border-l-4 ${isConnected ? "border-ink" : "border-dotted border-ink/50"}`}
              />
            )}
            <span
              aria-hidden="true"
              className="absolute top-1.5 left-0 size-[22px] rounded-full border-[6px] border-ink bg-white"
            />
            <h3 className="title-md">{station.label}</h3>
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1.5">
              {ROLE_LABELS[station.role]} <ProvenanceBadge kind={station.source} />
            </p>
            {note && <p className="text-base">{note}</p>}
            {leg && target && (
              <LegRow leg={leg} from={station} to={target} quantityG={perPack ? product.quantityG : undefined} />
            )}
            {!leg && !isLast && <p className="pt-3 font-semibold">Weg unbekannt</p>}
          </li>
        );
      })}
    </ol>
  );
}

function LegRow({
  leg,
  from,
  to,
  quantityG,
}: {
  leg: Leg;
  from: Station;
  to: Station;
  quantityG?: number; // missing = show the estimate per kg
}) {
  if (isWithinCountry(from, to)) {
    return (
      <Box>
        <p>Weg innerhalb von {from.label}. Die Strecke lässt sich nicht schätzen.</p>
      </Box>
    );
  }
  const perKg = quantityG === undefined;
  const amount = perKg ? leg.co2eGPerKg : (leg.co2eGPerKg * quantityG) / 1000;
  return (
    <Box>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="font-semibold">
          {formatRounded(leg.distanceKm)} km bis {to.precision === "user" ? "zu deinem Standort" : to.label}
        </span>
      </p>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {MODE_LABELS[leg.mode]} <ProvenanceBadge kind={leg.modeSource} />
      </p>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {formatRounded(amount)} g CO₂e{perKg && " je kg Ware"}
        {leg.lowerBound && ", Untergrenze"} <ProvenanceBadge kind="estimate" /> <MethodLink />
      </p>
    </Box>
  );
}

function Box({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 flex flex-col gap-1.5 rounded-2xl bg-white px-4 py-3">{children}</div>
  );
}
