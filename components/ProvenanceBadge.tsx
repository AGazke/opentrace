import type { Provenance } from "@/lib/types";

/** The five labels of SPEC.md section 10. "estimate" is for calculated CO2 values. */
const BADGES: Record<Provenance | "estimate", { label: string; className: string }> = {
  data: { label: "Daten", className: "bg-ink text-white" },
  assumption: { label: "Annahme", className: "border-2 border-dashed border-current" },
  estimate: { label: "Schätzung", className: "border-2 border-current" },
  example: { label: "Beispieldaten", className: "bg-example text-ink" },
  ai: { label: "KI-Einordnung", className: "border-2 border-dotted border-current" },
};

export function ProvenanceBadge({ kind }: { kind: Provenance | "estimate" }) {
  const { label, className } = BADGES[kind];
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-md px-2 text-sm leading-none font-semibold whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}
