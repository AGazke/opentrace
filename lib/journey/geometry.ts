/** Map units: Web Mercator, the world is 4000 units wide. Must match scripts/generate-map.mjs. */
export type Point = [x: number, y: number];
type LonLat = [lon: number, lat: number];

export const WORLD_WIDTH = 4000;
const MAX_LAT = 80; // Mercator grows without limit towards the poles
const rad = (degrees: number) => (degrees * Math.PI) / 180;

export function project([lon, lat]: LonLat): Point {
  const phi = rad(Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)));
  const scale = WORLD_WIDTH / (2 * Math.PI);
  return [
    WORLD_WIDTH / 2 + scale * rad(lon),
    WORLD_WIDTH / 2 - scale * Math.log(Math.tan(Math.PI / 4 + phi / 2)),
  ];
}

/** Moves a point by whole worlds until it is on the short side of the reference. */
export function nearest(point: Point, reference: Point): Point {
  const worlds = Math.round((reference[0] - point[0]) / WORLD_WIDTH);
  return [point[0] + worlds * WORLD_WIDTH, point[1]];
}

export const ROUTE_STEPS = 80;

/**
 * Great circle from a to b as projected points. The x values are continuous,
 * so a route across the date line does not jump to the other side of the map.
 */
export function greatCircle(a: LonLat, b: LonLat): Point[] {
  const vector = ([lon, lat]: LonLat) => [
    Math.cos(rad(lat)) * Math.cos(rad(lon)),
    Math.cos(rad(lat)) * Math.sin(rad(lon)),
    Math.sin(rad(lat)),
  ];
  const [va, vb] = [vector(a), vector(b)];
  const dot = va.reduce((sum, value, i) => sum + value * vb[i], 0);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  const points: Point[] = [];
  for (let step = 0; step <= ROUTE_STEPS; step++) {
    const t = step / ROUTE_STEPS;
    // Nearly identical points: a straight blend avoids dividing by zero.
    const [wa, wb] =
      angle < 1e-6
        ? [1 - t, t]
        : [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
    const [x, y, z] = va.map((value, i) => value * wa + vb[i] * wb);
    const lonLat: LonLat = [
      (Math.atan2(y, x) * 180) / Math.PI,
      (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI,
    ];
    const point = project(lonLat);
    points.push(step === 0 ? point : nearest(point, points[step - 1]));
  }
  return points;
}

/** Moves a whole route by whole worlds so that the given end meets the reference. */
export function shiftRoute(route: Point[], end: "first" | "last", reference: Point): Point[] {
  const anchor = end === "first" ? route[0] : route[route.length - 1];
  const dx = nearest(anchor, reference)[0] - anchor[0];
  return route.map(([x, y]) => [x + dx, y]);
}

/** Point at share t (0 to 1) of the route. */
export function along(route: Point[], t: number): Point {
  const position = Math.max(0, Math.min(1, t)) * (route.length - 1);
  const index = Math.min(route.length - 2, Math.floor(position));
  const rest = position - index;
  const [a, b] = [route[index], route[index + 1]];
  return [a[0] + (b[0] - a[0]) * rest, a[1] + (b[1] - a[1]) * rest];
}
