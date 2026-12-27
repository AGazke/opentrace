// Writes lib/journey/world.json, the outlines for the journey map.
// Only needed if the map itself changes, so the tools are not project dependencies:
//   npm install --no-save world-atlas@2.0.2 topojson-client@3.1.0 d3-geo@3.1.1
//   node scripts/generate-map.mjs
// Source: Natural Earth (public domain), packaged as world-atlas.
import { readFile, writeFile } from "node:fs/promises";
import { geoMercator, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";

const root = new URL("../", import.meta.url);
const atlas = async (name) =>
  JSON.parse(await readFile(new URL(`node_modules/world-atlas/${name}.json`, root), "utf8"));

// Same projection as project() in lib/journey/geometry.ts: Mercator, world 4000 units wide.
const projection = () => geoMercator().scale(4000 / (2 * Math.PI)).translate([2000, 2000]);
const extent = (west, south, east, north) =>
  [projection()([west, north]), projection()([east, south])].map((point) =>
    point.map((value) => Number(value.toFixed(1))),
  );
const path = (clip) => geoPath(projection().clipExtent(clip)).digits(1);

const coarse = await atlas("countries-110m");
const fine = await atlas("countries-50m");
const detailBox = extent(-12, 34, 30, 60);
const world = path(extent(-180, -56, 180, 84));
const detail = path(detailBox);

const map = {
  land: world(feature(coarse, coarse.objects.land)),
  // Central Europe in more detail, because every default route ends in Germany.
  detailBox,
  detailLand: detail(feature(fine, fine.objects.land)),
  borders: detail(mesh(fine, fine.objects.countries, (a, b) => a !== b)),
};
await writeFile(new URL("lib/journey/world.json", root), JSON.stringify(map));
console.log(Object.entries(map).map(([key, value]) => `${key}: ${value.length}`).join(", "));
