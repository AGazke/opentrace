import type { CSSProperties } from "react";
import { COUNTRIES, type Continent } from "@/lib/geo/countries";
import type { SupplyChain } from "@/lib/types";

/** ground: page, deep: map and dark areas, land: countries on the map, accent: the route. */
export interface Palette {
  ground: string;
  deep: string;
  land: string;
  accent: string;
}

/**
 * The colour of a result page is the continent of the first known station.
 * If only "EU" is stated, it is Europe. Otherwise grey: without information there is no colour.
 */
export const PALETTES: Record<Continent | "unknown", Palette> = {
  "South America": { ground: "#ffd8ae", deep: "#451c10", land: "#6d3321", accent: "#ff7a2e" },
  Africa: { ground: "#ffd0dc", deep: "#5e0f35", land: "#8a2453", accent: "#ffb51f" },
  Europe: { ground: "#d9eeb0", deep: "#0f4329", land: "#22684a", accent: "#ff6a45" },
  Asia: { ground: "#cfe2ff", deep: "#14245a", land: "#2b4088", accent: "#ffcb3d" },
  "North America": { ground: "#c5ede6", deep: "#0a3a42", land: "#1d5a63", accent: "#ff8f6b" },
  Oceania: { ground: "#e5d9ff", deep: "#35195e", land: "#55358a", accent: "#ffd13d" },
  unknown: { ground: "#e9e9ec", deep: "#4c4c54", land: "#696972", accent: "#ffffff" },
};

export function paletteFor({
  stations,
  originCheck,
}: Pick<SupplyChain, "stations" | "originCheck">): Palette {
  const known = stations.find(({ role, country }) => role !== "sale" && country);
  const continent = known?.country ? COUNTRIES[known.country]?.continent : undefined;
  const onlyEu = originCheck?.groups.join() === "eu";
  return PALETTES[continent ?? (onlyEu ? "Europe" : "unknown")];
}

/** Sets the CSS variables that app/globals.css maps to Tailwind colours. */
export function paletteStyle({ ground, deep, land, accent }: Palette): CSSProperties {
  return {
    "--ground": ground,
    "--deep": deep,
    "--land": land,
    "--accent": accent,
  } as CSSProperties;
}
