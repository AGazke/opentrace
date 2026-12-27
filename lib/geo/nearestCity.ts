import cities from "./cities.json";
import { distanceKm } from "./distance";

const MAX_DISTANCE_KM = 25;
/** Assumed radius in km: 3 km for 100,000 people, about 12 km for 1.5 million. */
const RADIUS_FACTOR = 0.3;

/**
 * Name of a town nearby, looked up in a list inside the app. The location is
 * never sent to a place search. Undefined outside Germany, Austria and Switzerland.
 */
export function nearestCity(coords: [number, number]): string | undefined {
  let best: string | undefined;
  let shortest = Infinity;
  for (const [name, lon, lat, thousands] of cities as [string, number, number, number][]) {
    const toCentre = distanceKm(coords, [lon, lat]);
    if (toCentre > MAX_DISTANCE_KM) continue;
    // Measured from the rough edge of the town. Otherwise the middle of Munich,
    // once rounded, would be closer to a small suburb.
    const toEdge = toCentre - RADIUS_FACTOR * Math.sqrt(thousands);
    if (toEdge < shortest) [best, shortest] = [name, toEdge];
  }
  return best;
}
