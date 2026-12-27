"use client";

import { useState } from "react";
import { DEFAULT_SALE } from "@/lib/chain";
import { ProvenanceBadge } from "./ProvenanceBadge";
import { setSaleLocation, useSaleLocation } from "./useSaleLocation";

const roundToTenth = (value: number) => Math.round(value * 10) / 10;

export function SaleLocationControl() {
  const sale = useSaleLocation();
  const [status, setStatus] = useState<"idle" | "asking" | "failed">("idle");
  const own = sale.precision === "user";

  function ask() {
    if (!("geolocation" in navigator)) return setStatus("failed");
    setStatus("asking");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Rounded right here, so the exact position never leaves this function.
        setSaleLocation({
          coords: [roundToTenth(coords.longitude), roundToTenth(coords.latitude)],
          precision: "user",
        });
        setStatus("idle");
      },
      () => setStatus("failed"),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 15_000 },
    );
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        Verkaufsort: {own ? "dein Standort" : "Niederdorla, Mitte Deutschlands"}
        {!own && <ProvenanceBadge kind="assumption" />}
      </p>
      <button
        type="button"
        onClick={own ? () => setSaleLocation(DEFAULT_SALE) : ask}
        disabled={status === "asking"}
        className="min-h-11 font-semibold underline decoration-2 underline-offset-4"
      >
        {own
          ? "Standort nicht mehr verwenden"
          : status === "asking"
            ? "Standort wird abgefragt"
            : "Meinen Standort verwenden"}
      </button>
      <p className="max-w-[34em] text-base" role="status">
        {status === "failed"
          ? "Der Standort ist nicht verfügbar oder nicht freigegeben. Es bleibt bei Niederdorla."
          : "Der Standort wird auf etwa 10 km gerundet, bleibt in deinem Browser und wird nicht gespeichert."}
      </p>
    </div>
  );
}
