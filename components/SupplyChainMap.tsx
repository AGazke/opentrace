"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { formatRange } from "@/lib/format";
import { along, WORLD_WIDTH, type Point } from "@/lib/journey/geometry";
import {
  buildJourney,
  buildScenes,
  distanceAt,
  frameAt,
  overview,
  type Frame,
  type Journey,
} from "@/lib/journey/journey";
import { paletteFor, type Palette } from "@/lib/journey/palette";
import type { SupplyChain } from "@/lib/types";
import { useReducedMotion } from "./useMediaQuery";

interface World {
  land: Path2D;
  detailLand: Path2D;
  borders: Path2D;
  detailBox: number[][];
}

const STILL_SCENES = ["missing-all", "missing-origin", "unknown-way"];

/** Loaded on demand, so pages without a map stay small. */
async function loadWorld(): Promise<World> {
  const { default: map } = await import("@/lib/journey/world.json");
  return {
    land: new Path2D(map.land),
    detailLand: new Path2D(map.detailLand),
    borders: new Path2D(map.borders),
    detailBox: map.detailBox,
  };
}

/**
 * The way of the goods. The section is much taller than the screen, its content
 * stays in place and the scroll position moves the camera. With reduced motion
 * it is one still picture of the whole way.
 */
export function SupplyChainMap({ chain }: { chain: SupplyChain }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const distance = useRef<HTMLElement>(null);
  const co2 = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [sceneId, setSceneId] = useState("");

  const journey = useMemo(() => buildJourney(chain), [chain]);
  const scenes = useMemo(() => (journey ? buildScenes(journey) : []), [journey]);
  const palette = useMemo(() => paletteFor(chain), [chain]);
  const total = chain.co2eTotal;
  const hasWay = Boolean(journey?.saleRoute);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || !journey) return;
    let world: World | undefined;
    let request = 0;
    let stopped = false;
    let lastKey = "";

    const draw = () => {
      request = 0;
      const box = section.current?.getBoundingClientRect();
      if (!box || !world || box.bottom < 0 || box.top > window.innerHeight) return;
      const [width, height] = [element.clientWidth, element.clientHeight];
      const travel = box.height - height;
      const t = travel > 0 ? Math.max(0, Math.min(1, -box.top / travel)) : 0;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const key = [t, width, height, ratio].join();
      if (key === lastKey) return;
      lastKey = key;
      if (element.width !== Math.round(width * ratio)) element.width = Math.round(width * ratio);
      if (element.height !== Math.round(height * ratio))
        element.height = Math.round(height * ratio);

      const frame = reduced ? overview(journey) : frameAt(journey, t);
      drawMap(context, { width, height, ratio, frame, journey, palette, world });
      setSceneId(frame.scene);

      const done = frame.toSale === 1;
      if (distance.current) {
        const [min, max] = distanceAt(journey, frame);
        distance.current.textContent = `${formatRange(min, max)} km`;
      }
      if (co2.current && total) {
        const [min, max] = done ? [total.minG, total.maxG] : co2At(journey, chain, frame);
        co2.current.textContent =
          (done && total.lowerBound ? "mind. " : "") + `${formatRange(min, max)} g`;
      }
    };
    const schedule = () => {
      if (!request && !stopped) request = requestAnimationFrame(draw);
    };
    const redraw = () => {
      lastKey = "";
      schedule();
    };

    loadWorld().then((loaded) => {
      world = loaded;
      redraw();
    });
    document.fonts.ready.then(redraw);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", redraw);
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", redraw);
    };
  }, [journey, palette, chain, total, reduced]);

  if (!journey) return null;
  // The still picture names the gap if there is one.
  const gap = scenes.find(({ id }) => STILL_SCENES.includes(id));
  const scene = reduced
    ? (gap ?? {
        id: "overview",
        title: "Der ganze Weg",
        text: "Alle Linien zeigen die Luftlinie.",
      })
    : (scenes.find(({ id }) => id === sceneId) ?? scenes[0]);
  const places = [...journey.origins, ...(journey.hub ? [journey.hub] : []), journey.sale];

  return (
    <section
      ref={section}
      aria-label="Weg der Ware auf der Karte"
      className="relative rounded-t-[clamp(2rem,6vw,5rem)] bg-deep text-white"
      style={{ height: reduced ? "100svh" : hasWay && journey.origins.length ? "480svh" : "340svh" }}
    >
      <div
        className="sticky top-0 overflow-hidden rounded-[inherit]"
        style={{ height: reduced ? "100%" : "100lvh" }}
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Karte mit ${places.map(({ station }) => station.label).join("; ")}. Alle Angaben stehen auch in der Liste darunter.`}
          className="absolute inset-0 size-full"
        />
        {hasWay && (
          <div
            aria-hidden="true"
            className={`absolute right-[max(1.25rem,5vw)] text-right tabular-nums ${
              // The example data banner of the battery pass stays on top of the map.
              chain.dataset === "batterypass-demo" ? "top-24" : "top-[max(1.75rem,4vh)]"
            }`}
          >
            <b
              ref={distance}
              className="block text-[clamp(2rem,4.6vw,3.75rem)] leading-none tracking-[-0.035em]"
            />
            <span className="block pt-1 pb-3 text-base">Luftlinie</span>
            {total && (
              <>
                <b
                  ref={co2}
                  className="block text-[clamp(2rem,4.6vw,3.75rem)] leading-none tracking-[-0.035em]"
                />
                <span className="block pt-1 text-base">CO₂e, Schätzung</span>
              </>
            )}
          </div>
        )}
        {/* Keeps the text readable when a line runs behind it. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-linear-to-t from-deep from-30% to-transparent min-[801px]:inset-y-0 min-[801px]:right-1/2 min-[801px]:h-auto min-[801px]:bg-linear-to-r min-[801px]:from-0%"
        />
        <div
          className="pointer-events-none absolute left-[max(1.25rem,5vw)] w-[min(35rem,calc(100%-2.5rem))]"
          style={{ bottom: reduced ? "5rem" : "calc(100lvh - 100svh + 5rem)" }}
        >
          <div key={scene.id} className="animate-scene">
            <h2 className="text-[clamp(2.5rem,7vw,6rem)] leading-[0.94]">{scene.title}</h2>
            <p className="max-w-[27em] pt-3 leading-[1.4]">{scene.text}</p>
          </div>
        </div>
        <a
          href="#stationen"
          className="absolute left-[max(1.25rem,5vw)] flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4"
          style={{ bottom: reduced ? "1rem" : "calc(100lvh - 100svh + 1rem)" }}
        >
          Alle Stationen als Liste
        </a>
      </div>
    </section>
  );
}

function co2At(journey: Journey, chain: SupplyChain, { toHub, toSale }: Frame): [number, number] {
  const kg = (chain.product.quantityG ?? 0) / 1000;
  const last = (journey.saleLeg?.co2eGPerKg ?? 0) * toSale;
  const values = journey.origins.flatMap(({ leg }) =>
    leg ? [(leg.co2eGPerKg * toHub + last) * kg] : [],
  );
  return values.length ? [Math.min(...values), Math.max(...values)] : [last * kg, last * kg];
}

interface Scene {
  width: number;
  height: number;
  ratio: number;
  frame: Frame;
  journey: Journey;
  palette: Palette;
  world: World;
}

const share = (value: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));

function drawMap(context: CanvasRenderingContext2D, scene: Scene) {
  const { width, height, ratio, frame, journey, palette, world } = scene;
  const wide = width > 800;
  const scale = Math.min(width, height) / frame.span;
  const centerX = width * (wide ? 0.68 : 0.5);
  const centerY = height * (wide ? 0.54 : 0.42);
  const toScreen = ([x, y]: Point): Point => [
    (x - frame.center[0]) * scale + centerX,
    (y - frame.center[1]) * scale + centerY,
  ];

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = palette.deep;
  context.fillRect(0, 0, width * ratio, height * ratio);

  // The world repeats to the left and right, so a route across the date line has land under it.
  const left = frame.center[0] - centerX / scale;
  const right = left + width / scale;
  for (let copy = Math.floor(left / WORLD_WIDTH); copy <= Math.floor(right / WORLD_WIDTH); copy++) {
    const offsetX = copy * WORLD_WIDTH;
    context.setTransform(
      scale * ratio,
      0,
      0,
      scale * ratio,
      (centerX - (frame.center[0] - offsetX) * scale) * ratio,
      (centerY - frame.center[1] * scale) * ratio,
    );
    context.fillStyle = palette.land;
    context.fill(world.land);
    const [[boxLeft, boxTop], [boxRight, boxBottom]] = world.detailBox;
    if (boxRight + offsetX < left || boxLeft + offsetX > right) continue;
    context.fillStyle = palette.deep;
    context.fillRect(boxLeft, boxTop, boxRight - boxLeft, boxBottom - boxTop);
    context.fillStyle = palette.land;
    context.fill(world.detailLand);
    const opacity = share(scale, 1, 3);
    if (opacity > 0) {
      context.globalAlpha = opacity;
      context.strokeStyle = palette.deep;
      context.lineWidth = 1.6 / scale;
      context.stroke(world.borders);
      context.globalAlpha = 1;
    }
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.lineCap = "round";
  context.lineJoin = "round";
  drawRoutes(context, scene, toScreen);
  drawStops(context, scene, toScreen, scale);

  // One vehicle at the tip of the line. Several origins move at once, there it would hide the way.
  const single = journey.origins.length === 1 ? journey.origins[0] : undefined;
  const size = wide ? 1.7 : 1.35;
  if (frame.scene === "to-hub" && single?.route && single.leg) {
    const mode =
      single.leg.mode === "ship" && !isMostlySea(context, single.route, world)
        ? "container"
        : single.leg.mode;
    drawVehicle(context, mode, single.route, toScreen(along(single.route, frame.toHub)), size, palette);
  }
  if (frame.scene === "to-sale" && journey.saleRoute && journey.saleLeg) {
    const mode =
      journey.saleLeg.mode === "ship" && !isMostlySea(context, journey.saleRoute, world)
        ? "container"
        : journey.saleLeg.mode;
    const tip = toScreen(along(journey.saleRoute, frame.toSale));
    drawVehicle(context, mode, journey.saleRoute, tip, size, palette);
  }
}

function drawRoutes(
  context: CanvasRenderingContext2D,
  { journey, frame, palette }: Scene,
  toScreen: (point: Point) => Point,
) {
  const stroke = (route: Point[], progress: number) => {
    context.beginPath();
    const steps = progress * (route.length - 1);
    for (let i = 0; i <= Math.floor(steps); i++) {
      const [x, y] = toScreen(route[i]);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.lineTo(...toScreen(along(route, progress)));
    context.stroke();
  };
  const toHub = journey.origins.flatMap(({ route }) => (route ? [route] : []));
  const toSale = journey.saleRoute ? [journey.saleRoute] : [];

  context.setLineDash([2, 12]);
  context.strokeStyle = "rgba(255,255,255,.55)";
  context.lineWidth = 4;
  for (const route of [...toHub, ...toSale]) stroke(route, 1);
  context.setLineDash([]);
  context.strokeStyle = palette.accent;
  context.lineWidth = toHub.length > 3 ? 5 : 8;
  if (frame.toHub > 0) for (const route of toHub) stroke(route, frame.toHub);
  context.lineWidth = 8;
  if (frame.toSale > 0) for (const route of toSale) stroke(route, frame.toSale);
}

function drawStops(
  context: CanvasRenderingContext2D,
  { journey, frame, palette, width }: Scene,
  toScreen: (point: Point) => Point,
  scale: number,
) {
  const { origins, hub, sale } = journey;
  const font = getComputedStyle(context.canvas).fontFamily;
  context.font = `600 18px ${font}`;
  context.textAlign = "center";
  const taken: { x: number; y: number; half: number }[] = [];
  const dots = [...origins, ...(hub ? [hub] : []), sale].map(({ point }) => toScreen(point));

  const stop = (point: Point, label?: string) => {
    const [x, y] = toScreen(point);
    context.fillStyle = "#fff";
    context.beginPath();
    context.arc(x, y, 9, 0, 2 * Math.PI);
    context.fill();
    context.fillStyle = palette.deep;
    context.beginPath();
    context.arc(x, y, 4, 0, 2 * Math.PI);
    context.fill();
    if (!label) return;
    const half = context.measureText(label).width / 2;
    // Below the point, else above it, else no label: the list has every name.
    const labelY = [y + 32, y - 18].find(
      (candidate) =>
        taken.every(
          (other) =>
            Math.abs(other.x - x) > other.half + half || Math.abs(other.y - candidate) > 22,
        ) &&
        dots.every(
          ([dotX, dotY]) =>
            (dotX === x && dotY === y) ||
            Math.abs(dotX - x) > half + 9 ||
            Math.abs(dotY - (candidate - 6)) > 18,
        ),
    );
    if (labelY === undefined) return;
    const labelX = half * 2 < width - 16 ? Math.max(half + 8, Math.min(width - half - 8, x)) : x;
    if (Math.abs(labelX - x) > half + 20) return; // the point is off screen
    taken.push({ x: labelX, y: labelY, half });
    context.lineWidth = 6;
    context.strokeStyle = palette.deep;
    context.strokeText(label, labelX, labelY);
    context.fillStyle = "#fff";
    context.fillText(label, labelX, labelY);
  };

  // The gap is visible: a dashed circle where a station is missing.
  if (!hub && origins.length === 0) {
    const [x, y] = toScreen(sale.point);
    context.setLineDash([3, 11]);
    context.strokeStyle = "#fff";
    context.lineWidth = 4;
    context.beginPath();
    context.arc(x, y, Math.max(26, Math.min(150, 9 * scale)), 0, 2 * Math.PI);
    context.stroke();
    context.setLineDash([]);
  }

  const near = frame.span < 260;
  const all = frame.scene === "overview";
  const saleLabel = sale.station.precision === "user" ? "Dein Standort" : "Niederdorla";
  if (hub && (origins.length !== 1 || frame.toHub > 0.3)) {
    const settled = all || (near && frame.toHub === 1) || (origins.length > 1 && frame.toHub < 1);
    stop(hub.point, settled ? shortLabel(hub.station.label) : undefined);
  }
  if (!hub || frame.toHub === 1) {
    stop(sale.point, near || (!hub && frame.span < 1200) ? saleLabel : undefined);
  }
  for (const { station, point } of origins) stop(point, shortLabel(station.label));
}

/** "Kobalt, Kongo-Kinshasa" gives "Kobalt": the scene text has the full name. */
const shortLabel = (label: string) => label.split(",")[0].replace("Département ", "");

/**
 * The great circle to Europe can lead across a whole continent. A ship on land
 * would look wrong, so such a route shows only the container.
 */
function isMostlySea(context: CanvasRenderingContext2D, route: Point[], world: World): boolean {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  const samples = Array.from({ length: 17 }, (_, i) => along(route, 0.1 + i * 0.05));
  const onLand = samples.filter(([x, y]) => {
    const wrapped = ((x % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
    return context.isPointInPath(world.land, wrapped, y);
  });
  context.restore();
  return onLand.length < samples.length * 0.4;
}

function drawVehicle(
  context: CanvasRenderingContext2D,
  mode: "truck" | "ship" | "rail" | "air" | "container",
  route: Point[],
  [x, y]: Point,
  size: number,
  { deep, accent }: Palette,
) {
  const goesWest = route[route.length - 1][0] < route[0][0] - 3;
  const box = (color: string, left: number, top: number, width: number, height: number) => {
    context.fillStyle = color;
    context.fillRect(left, top, width, height);
  };
  const shape = (color: string, trace: () => void) => {
    context.fillStyle = color;
    context.beginPath();
    trace();
    context.fill();
  };
  context.save();
  context.translate(x, y - 24);
  context.scale(goesWest && mode !== "container" ? -size : size, size);
  if (mode === "ship") {
    shape("#fff", () => {
      context.moveTo(-34, 0);
      context.lineTo(36, 0);
      context.quadraticCurveTo(33, 15, 24, 16);
      context.lineTo(-29, 16);
      context.closePath();
    });
    box("#fff", -31, -22, 11, 22);
    box(accent, -17, -10, 14, 9);
    box("#fff", -2, -10, 14, 9);
    box(accent, 13, -10, 14, 9);
    box("#fff", -17, -20, 14, 9);
    box(accent, -2, -20, 14, 9);
    box(deep, -28, -18, 6, 4);
  } else if (mode === "truck") {
    box(accent, -32, -22, 42, 28);
    shape("#fff", () => {
      context.moveTo(13, -15);
      context.lineTo(24, -15);
      context.lineTo(32, -4);
      context.lineTo(32, 6);
      context.lineTo(13, 6);
      context.closePath();
    });
    box("#fff", -32, 6, 64, 3);
    for (const wheel of [-22, -10, 23]) {
      shape("#fff", () => context.arc(wheel, 10, 6.5, 0, 2 * Math.PI));
      shape(deep, () => context.arc(wheel, 10, 2.8, 0, 2 * Math.PI));
    }
  } else {
    // A plain container, also for rail and air, which the MVP never assumes.
    box(accent, -32, -16, 64, 30);
    for (let rib = -26; rib < 30; rib += 8) box(deep, rib, -11, 2.5, 20);
    context.strokeStyle = "#fff";
    context.lineWidth = 3;
    context.strokeRect(-32, -16, 64, 30);
  }
  context.restore();
}
