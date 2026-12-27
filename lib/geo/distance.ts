import { COUNTRIES, type Continent } from "./countries";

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
 * Continent of a point, taken from the nearest country midpoint. Needed because
 * the browser location comes without a country. An approximation: it is
 * reliable in Germany, but can be wrong close to the edge of a continent.
 */
export function continentAt(coords: [number, number]): Continent {
  const nearest = Object.values(COUNTRIES).reduce((best, country) =>
    distanceKm(coords, country.coords) < distanceKm(coords, best.coords) ? country : best,
  );
  return nearest.continent;
}
