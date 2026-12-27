"use client";

import { useState } from "react";
import { DEFAULT_SALE } from "@/lib/chain";
import { ProvenanceBadge } from "./ProvenanceBadge";
import { setSaleLocation, useSaleLocation } from "./useSaleLocation";

type Failure = "denied" | "unavailable" | "timeout" | "unsupported";

const FAILURES: Record<Failure, string> = {
  denied:
    "Der Browser darf den Standort nicht abfragen. iPhone: Einstellungen, Datenschutz & Sicherheit, Ortungsdienste einschalten, dort bei „Safari-Websites“ „Beim Verwenden der App“ wählen. Hilft das nicht: in Safari in den Website-Einstellungen dieser Seite den Standort auf „Fragen“ stellen. Danach neu laden. Android: in den Website-Einstellungen des Browsers den Standort erlauben.",
  unavailable:
    "Dein Gerät kann den Standort gerade nicht ermitteln. Prüfe, ob WLAN oder Mobilfunk an ist, und versuche es noch einmal.",
  timeout: "Die Ortung hat zu lange gedauert. Versuche es noch einmal.",
  unsupported: "Dieser Browser kann keinen Standort ermitteln.",
};

const FAILURE_BY_CODE: Record<number, Failure> = { 1: "denied", 2: "unavailable", 3: "timeout" };

function locate(enableHighAccuracy: boolean): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy,
      maximumAge: 600_000,
      timeout: 20_000,
    }),
  );
}

/** The rough position is enough. If the device has none, GPS gets a try. */
async function locateWithFallback(): Promise<GeolocationPosition> {
  try {
    return await locate(false);
  } catch (error) {
    if ((error as GeolocationPositionError).code === 1) throw error; // not allowed
    return locate(true);
  }
}

const roundToTenth = (value: number) => Math.round(value * 10) / 10;

export function SaleLocationControl() {
  const sale = useSaleLocation();
  const [asking, setAsking] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const own = sale.precision === "user";

  async function ask() {
    if (!("geolocation" in navigator)) return setFailure("unsupported");
    setFailure(undefined);
    setAsking(true);
    try {
      const { coords } = await locateWithFallback();
      // Rounded right here, so the exact position never leaves this function.
      const rounded: [number, number] = [
        roundToTenth(coords.longitude),
        roundToTenth(coords.latitude),
      ];
      const { nearestCity } = await import("@/lib/geo/nearestCity");
      setSaleLocation({ coords: rounded, precision: "user", place: nearestCity(rounded) });
    } catch (error) {
      setFailure(FAILURE_BY_CODE[(error as GeolocationPositionError).code] ?? "unavailable");
    }
    setAsking(false);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        Verkaufsort: {own ? `dein Standort${sale.place ? ` nahe ${sale.place}` : ""}` : "Niederdorla, Mitte Deutschlands"}
        {!own && <ProvenanceBadge kind="assumption" />}
      </p>
      <button
        type="button"
        onClick={own ? () => setSaleLocation(DEFAULT_SALE) : ask}
        disabled={asking}
        className="min-h-11 font-semibold underline decoration-2 underline-offset-4"
      >
        {own
          ? "Standort nicht mehr verwenden"
          : asking
            ? "Standort wird abgefragt"
            : "Meinen Standort verwenden"}
      </button>
      <p className="max-w-[34em] text-base" role="status">
        {failure
          ? `${FAILURES[failure]} Bis dahin rechnet OpenTrace mit Niederdorla.`
          : "Der Standort wird auf etwa 10 km gerundet, bleibt in deinem Browser und wird nicht gespeichert."}
      </p>
    </div>
  );
}
