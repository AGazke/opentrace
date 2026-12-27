import { formatRounded } from "@/lib/format";
import type { Leg, Station, SupplyChain } from "@/lib/types";
import { along, greatCircle, nearest, project, shiftRoute, type Point } from "./geometry";

/**
 * Turns a SupplyChain into the scroll journey: points and routes on the map,
 * a camera for every scroll position and the text of each scene.
 * Pure functions, the drawing itself is in components/SupplyChainMap.tsx.
 */
export interface Stop {
  station: Station;
  point: Point;
}

export interface Journey {
  origins: (Stop & { leg?: Leg; route?: Point[] })[];
  hub?: Stop; // processing site or packer
  sale: Stop;
  saleLeg?: Leg;
  saleRoute?: Point[];
}

type Placed = Station & { coords: [number, number] };
const isPlaced = (station?: Station): station is Placed => station?.coords !== undefined;

/** Undefined only if there is no point of sale, which no data source produces. */
export function buildJourney({ stations, legs }: SupplyChain): Journey | undefined {
  const sale = stations.find(({ role }) => role === "sale");
  if (!isPlaced(sale)) return undefined;
  const hub = stations.find(({ role }) => role === "processing" || role === "packing");
  const origins = stations.filter(({ role }) => role === "origin").filter(isPlaced);

  if (!isPlaced(hub)) {
    const point = project(sale.coords);
    return {
      origins: origins.map((station) => ({
        station,
        point: nearest(project(station.coords), point),
      })),
      sale: { station: sale, point },
    };
  }

  // Everything is placed relative to the hub, so the map never breaks at the date line.
  const hubPoint = project(hub.coords);
  const saleLeg = legs.find(({ from, to }) => from === hub.id && to === sale.id);
  const saleRoute = shiftRoute(greatCircle(hub.coords, sale.coords), "first", hubPoint);
  return {
    origins: origins.map((station) => {
      const leg = legs.find(({ from, to }) => from === station.id && to === hub.id);
      const route = shiftRoute(greatCircle(station.coords, hub.coords), "last", hubPoint);
      return leg
        ? { station, leg, route, point: route[0] }
        : { station, point: nearest(project(station.coords), hubPoint) };
    }),
    hub: { station: hub, point: hubPoint },
    sale: { station: sale, point: saleRoute[saleRoute.length - 1] },
    saleLeg,
    saleRoute: saleLeg && saleRoute,
  };
}

/** True if both ends are only known as the same country, so the distance says nothing. */
export function isWithinCountry(from: Station, to: Station): boolean {
  return (
    from.country !== undefined &&
    from.country === to.country &&
    from.precision === "country" &&
    to.precision === "country"
  );
}

const MODE_TEXT = { truck: "Lkw", ship: "Schiff", rail: "Bahn", air: "Flugzeug" } as const;
const MODE_ARTICLE = { truck: "Der", ship: "Das", rail: "Die", air: "Das" } as const;

export interface Scene {
  id: string;
  title: string;
  text: string;
}

const EXAMPLE = "Beispieldaten, frei erfunden. ";

function midpointNote({ precision }: Station): string {
  if (precision === "country") return " Der Punkt zeigt nur die Landesmitte.";
  if (precision === "region") return " Der Punkt zeigt nur die Mitte der Region.";
  return "";
}

function saleScene({ station }: Stop): Scene {
  return {
    id: "sale",
    title: "Im Regal",
    text:
      station.precision === "user"
        ? `${station.label}, auf etwa 10 km gerundet.`
        : "Niederdorla, die Mitte Deutschlands. Das ist eine Annahme, weil kein Standort freigegeben ist.",
  };
}

function hubScene({ station }: Stop): Scene {
  const what =
    station.role === "packing"
      ? "Hier wird das Produkt laut Betriebscode verpackt."
      : "Hier wird das Produkt hergestellt.";
  return {
    id: "hub",
    title: station.label,
    text: (station.source === "example" ? EXAMPLE : "") + what + midpointNote(station),
  };
}

function legScene(id: string, leg: Leg, from: Station, to: Station): Scene {
  if (isWithinCountry(from, to)) {
    return {
      id,
      title: `Innerhalb von ${from.label}`,
      text: "Beide Orte sind nur als Land bekannt. Die Strecke dazwischen lässt sich nicht schätzen.",
    };
  }
  const mode = MODE_TEXT[leg.mode];
  const assumption = leg.modeSource === "assumption";
  return {
    id,
    title: `${formatRounded(leg.distanceKm)} km per ${mode}`,
    text:
      (leg.mode === "ship"
        ? "Gezeigt ist die Luftlinie, der echte Seeweg ist länger."
        : "Gezeigt ist die Luftlinie.") +
      (assumption ? ` ${MODE_ARTICLE[leg.mode]} ${mode} ist eine Annahme.` : ""),
  };
}

/** Scenes in scroll order. The camera uses the same ids. */
export function buildScenes(journey: Journey): Scene[] {
  const { origins, hub, sale, saleLeg } = journey;
  const example = origins[0]?.station.source === "example";
  const single = origins.length === 1 ? origins[0] : undefined;

  const originScene: Scene | undefined = single
    ? {
        id: "origin",
        title: single.station.label,
        text: `Herkunft der Zutaten laut Produktdaten.${midpointNote(single.station)}`,
      }
    : origins.length > 1
      ? {
          id: "origin",
          title: `${origins.length} Herkunftsländer`,
          text:
            (example ? EXAMPLE : "") +
            `${origins.map(({ station }) => station.label).join("; ")}.` +
            " Die Punkte zeigen nur die Landesmitte.",
        }
      : undefined;

  if (!hub) {
    if (!originScene) {
      return [
        saleScene(sale),
        {
          id: "missing-place",
          title: "Und davor?",
          text: "In den Daten steht kein auswertbarer Produktionsort.",
        },
        {
          id: "missing-all",
          title: "Keine Spur.",
          text: "Auch die Herkunft fehlt. Deshalb zeichnet OpenTrace keine Linie und schätzt kein CO₂.",
        },
      ];
    }
    return [
      originScene,
      {
        id: "unknown-way",
        title: "Weg unbekannt",
        text: "Der Produktionsort fehlt. Deshalb zeichnet OpenTrace keine Linie.",
      },
      saleScene(sale),
    ];
  }

  const lastLeg = saleLeg && legScene("to-sale", saleLeg, hub.station, sale.station);
  const rest = [hubScene(hub), ...(lastLeg ? [lastLeg] : []), saleScene(sale)];
  if (!originScene) {
    return [
      {
        id: "missing-origin",
        title: "Woher?",
        text: "Die Herkunft der Zutaten fehlt oder lässt sich nicht auswerten.",
      },
      ...rest,
    ];
  }

  const distances = origins.flatMap(({ leg }) => (leg ? [leg.distanceKm] : []));
  const toHub: Scene =
    single?.leg !== undefined
      ? legScene("to-hub", single.leg, single.station, hub.station)
      : {
          id: "to-hub",
          title: `${origins.length} Wege, ein Ziel`,
          text:
            `Zwischen ${formatRounded(Math.min(...distances))} und ` +
            `${formatRounded(Math.max(...distances))} km Luftlinie. ` +
            "Wie viel woher kommt, steht nicht in den Daten.",
        };
  return [originScene, toHub, ...rest];
}

export interface Frame {
  center: Point;
  /** Map units that fit into the shorter side of the free map area, see layers.ts. */
  span: number;
  /** Progress on the routes to the hub and to the point of sale, 0 to 1. */
  toHub: number;
  toSale: number;
  scene: string;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPoint = (a: Point, b: Point, t: number): Point => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
];

const CLOSE = 110; // about the size of Germany and its neighbours
const FAR = 2300;

function length(route: Point[]): number {
  const [a, b] = [route[0], route[route.length - 1]];
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Smallest frame around all points, with room for labels and the text on top. */
export function fit(points: Point[], smallest = CLOSE): { center: Point; span: number } {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return {
    center: [(left + right) / 2, (top + bottom) / 2],
    span: Math.max(smallest, Math.max(right - left, bottom - top) * 1.35),
  };
}

/** The whole way in one picture. Used if the user has switched off motion. */
export function overview(journey: Journey): Frame {
  const { origins, hub, sale } = journey;
  const points = [...origins.map(({ point }) => point), ...(hub ? [hub.point] : []), sale.point];
  return { ...fit(points), toHub: 1, toSale: 1, scene: "overview" };
}

/** Camera and progress for a scroll position t between 0 and 1. */
export function frameAt(journey: Journey, t: number): Frame {
  const { origins, hub, sale, saleRoute } = journey;

  if (!hub) {
    if (origins.length === 0) {
      const zoom = ease(part(t, 0.12, 0.95));
      return {
        center: sale.point,
        span: Math.exp(mix(Math.log(CLOSE), Math.log(FAR), zoom)),
        toHub: 0,
        toSale: 0,
        scene: t < 0.3 ? "sale" : t < 0.66 ? "missing-place" : "missing-all",
      };
    }
    const start = fit(origins.map(({ point }) => point));
    const all = overview(journey);
    const out = ease(part(t, 0.2, 0.55));
    const close = ease(part(t, 0.68, 0.95));
    const wide = {
      center: mixPoint(start.center, all.center, out),
      span: mix(Math.max(start.span, 300), all.span, out),
    };
    return {
      center: mixPoint(wide.center, sale.point, close),
      span: Math.exp(mix(Math.log(wide.span), Math.log(CLOSE), close)),
      toHub: 0,
      toSale: 0,
      scene: t < 0.25 ? "origin" : t < 0.75 ? "unknown-way" : "sale",
    };
  }

  const hasOrigin = origins.length > 0;
  // Without an origin the journey is shorter: gap, hub, last leg, sale.
  const [startHub, endHub, startSale, endSale] = hasOrigin
    ? [0.13, 0.56, 0.68, 0.9]
    : [0, 0.25, 0.5, 0.85];
  const toHub = hasOrigin ? ease(part(t, startHub, endHub)) : 1;
  const toSale = saleRoute ? ease(part(t, startSale, endSale)) : 0;
  const scene =
    t < startHub
      ? "origin"
      : t < endHub
        ? hasOrigin
          ? "to-hub"
          : "missing-origin"
        : t < startSale || !saleRoute
          ? "hub"
          : t < endSale
            ? "to-sale"
            : "sale";

  // The last leg is one fixed picture with both ends, only the line and the vehicle move.
  const lastLeg = fit([hub.point, sale.point], 75);
  if (!hasOrigin || toHub === 1) return { ...lastLeg, toHub, toSale, scene };

  const route = origins.length === 1 ? origins[0].route : undefined;
  if (route) {
    // Follow the vehicle: close at both ends, far enough out in between to see the way.
    const distance = length(route);
    const startSpan = Math.min(420, Math.max(distance * 1.5, 170));
    const [a, b] = [Math.log(startSpan), Math.log(lastLeg.span)];
    const lift = Math.max(0, Math.log(Math.max(1, distance * 0.95)) - (a + b) / 2);
    return {
      center: mixPoint(along(route, toHub), lastLeg.center, ease(part(toHub, 0.6, 1))),
      span: Math.exp(mix(a, b, toHub) + Math.sin(Math.PI * toHub) * lift),
      toHub,
      toSale,
      scene,
    };
  }
  // Several origins: show all of them until the lines have nearly met, then move in.
  const all = fit([...origins.map(({ point }) => point), hub.point]);
  const closeIn = ease(part(toHub, 0.6, 1));
  return {
    center: mixPoint(all.center, lastLeg.center, closeIn),
    span: Math.exp(mix(Math.log(all.span), Math.log(lastLeg.span), closeIn)),
    toHub,
    toSale,
    scene,
  };
}

/** Distance covered so far, as a range over all origins. */
export function distanceAt(journey: Journey, { toHub, toSale }: Frame): [number, number] {
  const last = (journey.saleLeg?.distanceKm ?? 0) * toSale;
  const first = journey.origins.flatMap(({ leg }) => (leg ? [leg.distanceKm * toHub] : []));
  if (first.length === 0) return [last, last];
  return [Math.min(...first) + last, Math.max(...first) + last];
}
