/**
 * Countries used by the demo pass. The passport uses ISO alpha-3 codes,
 * `Station.country` uses alpha-2. Coordinates are approximate country centers.
 */
// TODO(merge A): take label and coordinates from lib/geo, keep only alpha-3 to alpha-2.
export interface Country {
  alpha2: string;
  label: string;
  coords: [number, number]; // [lon, lat]
}

const COUNTRIES: Record<string, Country> = {
  AUT: { alpha2: "AT", label: "Österreich", coords: [13.3, 47.3] },
  CHL: { alpha2: "CL", label: "Chile", coords: [-71, -30] },
  CHN: { alpha2: "CN", label: "China", coords: [105, 35] },
  COD: { alpha2: "CD", label: "Demokratische Republik Kongo", coords: [25, 0] },
  IDN: { alpha2: "ID", label: "Indonesien", coords: [120, -5] },
};

export function countryByAlpha3(code: string): Country | undefined {
  return COUNTRIES[code];
}
