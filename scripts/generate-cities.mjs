// Writes lib/geo/cities.json: names for a shared location in Germany, Austria and Switzerland.
// Only needed if the list changes, so the source is not a project dependency:
//   npm install --no-save --ignore-scripts all-the-cities@3.1.0
//   node scripts/generate-cities.mjs
// Source: GeoNames, CC BY 4.0, https://www.geonames.org/
import { writeFile } from "node:fs/promises";
import cities from "all-the-cities";

const MIN_POPULATION = 15_000;
const DISTRICT_CODES = ["PPLX", "PPLQ", "PPLH"]; // districts, abandoned and historical places
const DISTRICTS = ["Halle Neustadt", "Straßgang", "Neubrück", "Littau"]; // listed as towns in the source
const GERMAN = {
  Munich: "München",
  Vienna: "Wien",
  Genève: "Genf",
  Fribourg: "Freiburg im Üechtland",
};

const list = cities
  .filter(
    ({ name, country, population, featureCode }) =>
      ["DE", "AT", "CH"].includes(country) &&
      population >= MIN_POPULATION &&
      !DISTRICT_CODES.includes(featureCode) &&
      !DISTRICTS.includes(name) &&
      !name.includes("(Kreis"),
  )
  .map(({ name, population, loc: { coordinates } }) => [
    GERMAN[name] ?? name,
    ...coordinates.map((value) => Number(value.toFixed(2))),
    Math.round(population / 1000),
  ])
  .sort(([a], [b]) => a.localeCompare(b, "de"));

await writeFile(new URL("../lib/geo/cities.json", import.meta.url), JSON.stringify(list));
console.log(`${list.length} places`);
