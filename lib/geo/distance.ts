import { COUNTRIES } from "./countries";

const EARTH_RADIUS_KM = 6371; // mean radius
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance (haversine) between two [lon, lat] points. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const [lonA, latA] = a.map(toRadians);
  const [lonB, latB] = b.map(toRadians);
  const h =
    Math.sin((latB - latA) / 2) ** 2 +
    Math.cos(latA) * Math.cos(latB) * Math.sin((lonB - lonA) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * ISO code of the country whose midpoint is nearest. Needed because the browser
 * location comes without a country. An approximation: close to a border it can be
 * the neighbour. In Germany the continent and the trade lane are still right.
 */
export function nearestCountry(coords: [number, number]): string {
  return Object.keys(COUNTRIES).reduce((best, code) =>
    distanceKm(coords, COUNTRIES[code].coords) < distanceKm(coords, COUNTRIES[best].coords)
      ? code
      : best,
  );
}
