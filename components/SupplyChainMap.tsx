"use client";

import { useEffect, useMemo, useRef, useState, type Ref } from "react";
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
import { covers, planLayers, viewOf, type Stage, type View } from "@/lib/journey/layers";
import { paletteFor, type Palette } from "@/lib/journey/palette";
import type { Leg, SupplyChain, TransportMode } from "@/lib/types";
import { useReducedMotion } from "./useMediaQuery";

interface World {
  land: Path2D;
  detailLand: Path2D;
  borders: Path2D;
  detailBox: number[][];
}

/** Same condition as the variant "beside" in app/globals.css. */
const SIDE_BY_SIDE = "(min-width: 1024px) or (min-aspect-ratio: 4/3)";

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
  const ground = useRef<HTMLDivElement>(null);
  const numbers = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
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
    const pictures = ground.current;
    const context = element?.getContext("2d");
    if (!element || !pictures || !context || !journey) return;
    const font = getComputedStyle(element).fontFamily;
    let world: World | undefined;
    let painter: Painter | undefined;
    let layers: Layer[] = [];
    let request = 0;
    let preparing: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let stage: Stage | undefined;
    let ratio = 1;
    let position: number | undefined; // where the camera is, follows the scroll position
    let lastTime = 0;
    let drawn: number | undefined;

    const frameOf = (t: number) => (reduced ? overview(journey) : frameAt(journey, t));

    const draw = (time: number) => {
      request = 0;
      const box = section.current?.getBoundingClientRect();
      if (!box || !painter || !stage) return;
      if (box.bottom < 0 || box.top > window.innerHeight) {
        position = undefined; // off screen: no need to catch up later
        return;
      }
      const travel = box.height - stage.height;
      const target = travel > 0 ? Math.max(0, Math.min(1, -box.top / travel)) : 0;
      // Glide to the scroll position. Phones report scrolling in uneven steps.
      const elapsed = Math.min(50, time - lastTime);
      lastTime = time;
      const t: number =
        position === undefined || Math.abs(target - position) < 0.0004
          ? target
          : position + (target - position) * (1 - Math.exp(-elapsed / 35));
      position = t;
      if (t !== target) schedule();

      if (t === drawn) return;
      drawn = t;
      const frame = frameOf(t);
      painter.draw(frame, layers);
      setSceneId(frame.scene);

      const done = frame.toSale === 1;
      if (distance.current) {
        setText(distance.current, `${formatRange(...distanceAt(journey, frame))} km`);
      }
      if (co2.current && total) {
        const [min, max] = done ? [total.minG, total.maxG] : co2At(journey, chain, frame);
        setText(co2.current, (done && total.lowerBound ? "mind. " : "") + `${formatRange(min, max)} g`);
      }
    };
    const schedule = () => {
      if (!request && !stopped) request = requestAnimationFrame(draw);
    };

    const discard = () => {
      for (const { picture } of layers) {
        picture.width = picture.height = 0; // Safari frees the memory late otherwise
        picture.remove();
      }
      layers = [];
    };

    /** Draws the map pictures one after the other, so the page stays responsive. */
    const prepare = () => {
      clearTimeout(preparing);
      discard();
      if (!world || !stage) return;
      const [loaded, target] = [world, stage];
      const views = reduced
        ? [viewOf(overview(journey), target)]
        : planLayers((t) => frameAt(journey, t), target);
      const pixels = views.reduce(
        (sum, { scale, left, top, right, bottom }) =>
          sum + (right - left) * (bottom - top) * scale ** 2,
        0,
      );
      const sharpness = Math.min(ratio, 1.5, Math.sqrt(MAX_LAYER_PIXELS / pixels));
      const next = () => {
        const view = views[layers.length];
        if (stopped || !view) return;
        const layer = renderLayer(view, sharpness, palette, loaded);
        pictures.append(layer.picture);
        layers.push(layer);
        drawn = undefined;
        schedule();
        preparing = setTimeout(next, 16);
      };
      next();
    };
    const resize = () => {
      const newRatio = Math.min(2, window.devicePixelRatio || 1);
      const next = measureStage(element, numbers.current, words.current);
      if (JSON.stringify(next) === JSON.stringify(stage) && newRatio === ratio) {
        return; // Safari also reports a resize when its address bar moves
      }
      [stage, ratio] = [next, newRatio];
      element.width = Math.round(next.width * ratio);
      element.height = Math.round(next.height * ratio);
      if (!world) return;
      painter = createPainter(context, { stage, ratio, font, journey, palette, world });
      prepare();
    };

    Promise.all([loadWorld(), document.fonts.ready]).then(([loaded]) => {
      if (stopped) return;
      world = loaded;
      stage = undefined; // forces the first layout
      resize();
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      stopped = true;
      clearTimeout(preparing);
      cancelAnimationFrame(request);
      discard();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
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
      className="relative bg-deep text-white"
      style={{ height: reduced ? "100svh" : hasWay && journey.origins.length ? "280svh" : "230svh" }}
    >
      {/* Rounded corners as two small shapes. Clipping the moving map would cost time in every frame. */}
      <i
        aria-hidden="true"
        className="absolute top-0 left-0 z-1 size-[clamp(2rem,6vw,5rem)] bg-[radial-gradient(circle_at_100%_100%,transparent_calc(100%/1.4142),var(--ground)_calc(100%/1.4142+0.5px))]"
      />
      <i
        aria-hidden="true"
        className="absolute top-0 right-0 z-1 size-[clamp(2rem,6vw,5rem)] bg-[radial-gradient(circle_at_0%_100%,transparent_calc(100%/1.4142),var(--ground)_calc(100%/1.4142+0.5px))]"
      />
      <div
        className="sticky top-0 overflow-hidden"
        style={{ height: reduced ? "100%" : "100lvh" }}
      >
        <div ref={ground} aria-hidden="true" className="absolute inset-0" />
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Karte mit ${places.map(({ station }) => station.label).join("; ")}. Alle Angaben stehen auch in der Liste darunter.`}
          className="absolute inset-0 size-full"
        />
        {/* Dark area behind the text beside the map. On phones the blocks bring their own. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-[52%] bg-linear-to-r from-deep from-70% to-transparent beside:block"
        />
        {hasWay && (
          <div
            ref={numbers}
            aria-hidden="true"
            className={`absolute inset-x-0 top-0 px-[max(1.25rem,5vw)] pb-3 tabular-nums beside:right-auto beside:w-[48%] ${
              // The example data banner of the battery pass stays on top of the map.
              chain.dataset === "batterypass-demo" ? "pt-20" : "pt-[max(1.5rem,3svh)]"
            } ${journey.origins.length > 1 ? "flex flex-col gap-1" : "flex justify-between gap-4"}`}
          >
            {/* A layer of its own: the running numbers must not repaint it. */}
            <i
              aria-hidden="true"
              className="absolute inset-x-0 top-0 -bottom-6 bg-linear-to-b from-deep from-[calc(100%-2.5rem)] to-transparent will-change-transform beside:hidden"
            />
            <Counter ref={distance} label="Luftlinie" inline={journey.origins.length > 1} />
            {total && (
              <Counter ref={co2} label="CO₂e, Schätzung" inline={journey.origins.length > 1} />
            )}
          </div>
        )}
        {/* All scenes share one cell, so the block keeps the height of the longest text. */}
        <div
          ref={words}
          className="pointer-events-none absolute left-[max(1.25rem,5vw)] grid w-[calc(100%-2*max(1.25rem,5vw))] items-end beside:w-[min(35rem,40vw)]"
          style={{ bottom: reduced ? "4.5rem" : "calc(100lvh - 100svh + 4.5rem)" }}
        >
          <i
            aria-hidden="true"
            className="absolute -inset-x-[100vw] -top-10 -bottom-[50vh] bg-linear-to-b from-transparent to-deep to-[2.5rem] will-change-transform beside:hidden"
          />
          {(reduced ? [scene] : scenes).map(({ id, title, text }) => (
            <div
              key={id}
              className={`relative [grid-area:1/1] ${id === scene.id ? "animate-scene" : "invisible"}`}
            >
              <h2 className="text-[clamp(2.25rem,min(9vw,13svh),3.25rem)] leading-[0.96] beside:text-[clamp(2rem,min(5.4vw,13svh),5.5rem)]">
                {title}
              </h2>
              <p className="max-w-[27em] pt-2.5 leading-[1.4]">{text}</p>
            </div>
          ))}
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

function Counter({
  ref,
  label,
  inline,
}: {
  ref: Ref<HTMLElement>;
  label: string;
  inline: boolean; // ranges are long, their label goes beside the number
}) {
  return (
    <p className={`relative [contain:layout_paint] ${inline ? "flex flex-wrap items-baseline justify-between gap-x-3" : ""}`}>
      <b
        ref={ref}
        className={`block leading-none tracking-[-0.035em] whitespace-nowrap ${
          inline ? "text-[clamp(1.5rem,3vw,2.75rem)]" : "text-[clamp(1.625rem,min(8vw,12svh),2.25rem)]"
        } beside:text-[clamp(1.5rem,3vw,2.75rem)]`}
      >
        {"\u00a0"}
      </b>
      <span className="block pt-1 text-base">{label}</span>
    </p>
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

/** The numbers and the text are laid out by the browser. The map gets the room that is left. */
function measureStage(
  canvas: HTMLCanvasElement,
  numbers: HTMLElement | null,
  words: HTMLElement | null,
): Stage {
  const [width, height] = [canvas.clientWidth, canvas.clientHeight];
  const origin = canvas.getBoundingClientRect();
  const wordsBox = words?.getBoundingClientRect();
  if (window.matchMedia(SIDE_BY_SIDE).matches) {
    const left = wordsBox ? wordsBox.right - origin.left + 16 : 0;
    return { width, height, free: { left, top: 0, width: width - left, height } };
  }
  const top = numbers ? numbers.getBoundingClientRect().bottom - origin.top + 12 : 60;
  const bottom = wordsBox ? wordsBox.top - origin.top - 24 : height;
  return { width, height, free: { left: 0, top, width, height: Math.max(120, bottom - top) } };
}

/** Upper limit for all map pictures together, about 80 MB. Safari on phones allows little more. */
const MAX_LAYER_PIXELS = 20_000_000;

interface Layer {
  view: View;
  picture: HTMLCanvasElement;
}

const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

const share = (value: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));

function renderLayer(view: View, sharpness: number, palette: Palette, world: World): Layer {
  const picture = document.createElement("canvas");
  const scale = view.scale * sharpness;
  picture.width = Math.ceil((view.right - view.left) * scale);
  picture.height = Math.ceil((view.bottom - view.top) * scale);
  const css = picture.style;
  css.cssText = "position:absolute;top:0;left:0;max-width:none;transform-origin:0 0;visibility:hidden";
  css.width = `${(view.right - view.left) * view.scale}px`;
  css.height = `${(view.bottom - view.top) * view.scale}px`;
  css.willChange = "transform";
  const context = picture.getContext("2d", { alpha: false });
  if (context) drawLand(context, view, scale, palette, world);
  return { view, picture };
}

function drawLand(
  context: CanvasRenderingContext2D,
  { left, top, right, scale }: View,
  pixels: number, // canvas pixels per map unit
  palette: Palette,
  world: World,
) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = palette.deep;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  // The world repeats to the left and right, so a route across the date line has land under it.
  for (let copy = Math.floor(left / WORLD_WIDTH); copy <= Math.floor(right / WORLD_WIDTH); copy++) {
    const offsetX = copy * WORLD_WIDTH;
    context.setTransform(pixels, 0, 0, pixels, (offsetX - left) * pixels, -top * pixels);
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
}

interface Setup {
  stage: Stage;
  ratio: number;
  font: string;
  journey: Journey;
  palette: Palette;
  world: World;
}

type Vehicle = TransportMode | "container";

interface Scene extends Setup {
  frame: Frame;
  drawLabel: (text: string, x: number, y: number) => void;
}

interface Painter {
  draw: (frame: Frame, layers: Layer[]) => void;
}

/** Everything that does not change from frame to frame is worked out once in here. */
function createPainter(context: CanvasRenderingContext2D, setup: Setup): Painter {
  const { stage, ratio, journey, palette, world } = setup;
  const single = journey.origins.length === 1 ? journey.origins[0] : undefined;
  const vehicleFor = (leg?: Leg, route?: Point[]): Vehicle | undefined =>
    leg && route && leg.mode === "ship" && !isMostlySea(context, route, world)
      ? "container"
      : leg?.mode;
  const toHubVehicle = vehicleFor(single?.leg, single?.route);
  const toSaleVehicle = vehicleFor(journey.saleLeg, journey.saleRoute);
  const drawLabel = createLabels(context, setup);
  const size = Math.min(stage.free.width, stage.free.height) > 500 ? 1.7 : 1.25;

  const draw = (frame: Frame, layers: Layer[]) => {
    const view = viewOf(frame, stage);
    const { scale, left, top } = view;
    // The sharpest picture that covers the view. Until it is ready, any that is.
    const layer =
      layers
        .filter((candidate) => covers(candidate.view, view))
        .sort((a, b) => fitness(a.view, view) - fitness(b.view, view))[0] ?? layers[0];
    for (const { picture } of layers) {
      const visibility = picture === layer?.picture ? "visible" : "hidden";
      if (picture.style.visibility !== visibility) picture.style.visibility = visibility;
    }
    if (layer) {
      // Only moves and scales the finished picture, which the graphics chip does by itself.
      const { view: area, picture } = layer;
      const [x, y] = [(area.left - left) * scale, (area.top - top) * scale];
      picture.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale / area.scale})`;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, stage.width, stage.height);

    const toScreen = ([x, y]: Point): Point => [(x - left) * scale, (y - top) * scale];
    const scene: Scene = { ...setup, frame, drawLabel };
    context.lineCap = "round";
    context.lineJoin = "round";
    drawRoutes(context, scene, toScreen);
    drawStops(context, scene, toScreen, scale);

    // One vehicle at the tip of the line. Several origins move at once, there it would hide the way.
    if (frame.scene === "to-hub" && single?.route && toHubVehicle) {
      const tip = toScreen(along(single.route, frame.toHub));
      drawVehicle(context, toHubVehicle, single.route, tip, size, palette);
    }
    if (frame.scene === "to-sale" && journey.saleRoute && toSaleVehicle) {
      const tip = toScreen(along(journey.saleRoute, frame.toSale));
      drawVehicle(context, toSaleVehicle, journey.saleRoute, tip, size, palette);
    }
  };
  return { draw };
}

/** Prefers a picture that is at least as sharp as the view and not much larger. */
const fitness = (layer: View, view: View) => {
  const zoom = layer.scale / view.scale;
  return zoom >= 0.99 ? zoom : 100 / zoom;
};

/** Outlined text is slow to draw, so every label becomes a small picture on first use. */
function createLabels(target: CanvasRenderingContext2D, { font, ratio, palette }: Setup) {
  const pictures = new Map<string, HTMLCanvasElement>();
  const height = 32;
  return (text: string, x: number, y: number) => {
    let picture = pictures.get(text);
    if (!picture) {
      target.font = `600 18px ${font}`;
      picture = document.createElement("canvas");
      picture.width = Math.ceil((target.measureText(text).width + 12) * ratio);
      picture.height = height * ratio;
      const context = picture.getContext("2d");
      if (!context) return;
      context.scale(ratio, ratio);
      context.font = `600 18px ${font}`;
      context.lineJoin = "round";
      context.lineWidth = 6;
      context.strokeStyle = palette.deep;
      context.strokeText(text, 6, 22);
      context.fillStyle = "#fff";
      context.fillText(text, 6, 22);
      pictures.set(text, picture);
    }
    const width = picture.width / ratio;
    target.drawImage(picture, x - width / 2, y - 22, width, height);
  };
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
  { journey, frame, palette, stage: { width, free }, font, drawLabel }: Scene,
  toScreen: (point: Point) => Point,
  scale: number,
) {
  const { origins, hub, sale } = journey;
  context.font = `600 18px ${font}`;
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
    // Below the point, else above it, never under the numbers or the text. The list has every name.
    const labelY = [y + 32, y - 18].find(
      (candidate) =>
        candidate > free.top + 18 &&
        candidate < free.top + free.height &&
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
    const labelX = Math.max(free.left + half + 8, Math.min(width - half - 8, x));
    if (Math.abs(labelX - x) > half + 20) return; // the point is off screen
    taken.push({ x: labelX, y: labelY, half });
    drawLabel(label, labelX, labelY);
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
  const saleLabel =
    sale.station.precision === "user"
      ? sale.station.label.replace("Dein Standort nahe", "Nahe")
      : "Niederdorla";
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
  mode: Vehicle,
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
