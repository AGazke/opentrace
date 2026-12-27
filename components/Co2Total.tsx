import Link from "next/link";
import { formatRange } from "@/lib/format";
import { isWithinCountry } from "@/lib/journey/journey";
import type { SupplyChain } from "@/lib/types";
import { ProvenanceBadge } from "./ProvenanceBadge";

/** The number for the top of the page. Without a total it names the reasons, never a zero. */
export function Co2Total({
  chain,
  reasons,
  compact = false,
}: {
  chain: SupplyChain;
  reasons: string[];
  compact?: boolean; // smaller number, for pages where another answer comes first
}) {
  const { co2eTotal, legs, stations } = chain;
  if (!co2eTotal) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="title-md font-bold tracking-[-0.035em]">Keine CO₂-Schätzung möglich</p>
        <ul>
          {reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <MethodLink />
      </div>
    );
  }

  const find = (id: string) => stations.find((station) => station.id === id);
  const partlyUnknown = legs.some(({ from, to }) => {
    const [a, b] = [find(from), find(to)];
    return a && b && isWithinCountry(a, b);
  });
  return (
    <div className="flex flex-col items-start gap-2">
      <p>
        <span
          className={`block font-bold tracking-[-0.045em] ${compact ? "title-lg" : "text-[clamp(3.25rem,9vw,6.5rem)] leading-[0.95]"}`}
        >
          {formatRange(co2eTotal.minG, co2eTotal.maxG)} g
        </span>
        <span className="block pt-1">CO₂e für den Transport{chain.product.quantityG ? ` von ${new Intl.NumberFormat("de-DE").format(chain.product.quantityG)} g Ware` : ""}</span>
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <ProvenanceBadge kind="estimate" />
        {co2eTotal.lowerBound && <span className="font-semibold">Untergrenze</span>}
        <MethodLink />
      </p>
      {co2eTotal.lowerBound && (
        <p className="max-w-[30em] text-base">
          Der echte Seeweg ist länger als die gerechnete Luftlinie.
        </p>
      )}
      {partlyUnknown && (
        <p className="max-w-[30em] text-base">
          Wege innerhalb eines Landes fehlen in der Schätzung, wenn nur das Land bekannt ist.
        </p>
      )}
    </div>
  );
}

export function MethodLink() {
  return (
    <Link
      href="/methode#co2"
      className="inline-flex min-h-11 items-center underline underline-offset-4"
    >
      Methode
    </Link>
  );
}
