# OpenTrace

Scan a grocery product with your phone and see three things: what is stated about its origin, whether the law requires it, and what is missing. Below that: the supply chain on a map, an estimate of the transport CO₂, and a transparency score.

**Live: [opentrace-scan.vercel.app](https://opentrace-scan.vercel.app)** (interface in German, best on a phone)

<p>
  <img src="docs/images/result.png" width="24%" alt="Result page of a chocolate bar: origin stated, Ecuador">
  <img src="docs/images/map.png" width="24%" alt="Map with the line from Ecuador to Peine, Germany">
  <img src="docs/images/gaps.png" width="24%" alt="Result page of a honey: origin is mandatory but missing in the database, with the legal source">
  <img src="docs/images/battery-passport.png" width="24%" alt="Example battery passport with a banner that marks all values as example data">
</p>

## Why

Most products say little about where they come from. The EU is introducing digital product passports to change that, starting with batteries: from 18 February 2027, batteries for electric vehicles and light means of transport, and industrial batteries above 2 kWh, need a battery passport ([Regulation (EU) 2023/1542, Art. 77](https://eur-lex.europa.eu/eli/reg/2023/1542/oj)).

OpenTrace shows both sides. For groceries it shows what an open database knows today. A fictional battery passport shows what the new rules add.

One rule shapes the whole app: **nothing is invented.** Every value carries a label (data, assumption, estimate or example data), and missing information stays visible as a gap.

## Try it

| Example | EAN | Shows | Score |
|---|---|---|---|
| [J. D. Gross dark chocolate](https://opentrace-scan.vercel.app/p/20095291) | 20095291 | Ecuador to Peine, by sea | 85 |
| [De Cecco olive oil](https://opentrace-scan.vercel.app/p/8001250220011) | 8001250220011 | only "EU" is stated, which the rule for virgin olive oil allows | 40 |
| [Langnese honey](https://opentrace-scan.vercel.app/p/4023300900906) | 4023300900906 | origin is mandatory, but not in the database | 30 |
| [Nutella](https://opentrace-scan.vercel.app/p/3017620422003) | 3017620422003 | no origin and no checked rule, so the gap is shown without a judgement | 40 |
| [Battery passport](https://opentrace-scan.vercel.app/01/09506000134352/21/DEMO0001) | QR code on the [method page](https://opentrace-scan.vercel.app/methode) | fictional passport, all values are example data | own checklist |

Scores as of 27 December 2026. They change when the Open Food Facts entry changes.

## How it works

```
Phone browser: scan (barcode-detector) or type the number
  │
  ▼
/api/product/[ean]   Next.js route: sets the User-Agent, cached 24 h by the CDN
  │
  ▼
Open Food Facts API
  │  normalised product
  ▼
lib/chain            pure TypeScript, runs in the browser
  ├─ lib/off         checks which entries are usable
  ├─ lib/geo         countries, a few known places, distances
  ├─ lib/rules       is the origin mandatory for this kind of product?
  ├─ lib/co2         distance × emission factor
  └─ lib/score       weighted checklist
  │
  ▼
SupplyChain          one type for map, list and score (lib/types.ts)
```

A QR code with a [GS1 Digital Link](https://ref.gs1.org/standards/digital-link/uri-syntax/) is read as well. The battery passport is mapped to the same `SupplyChain` type, so it uses the same map, list and score components.

Design decisions:

- **A proxy in front of Open Food Facts** sets the required User-Agent and lets the CDN answer repeated requests, which protects the rate limit.
- **The chain is built in the browser**, so the user's location never has to reach a server. It is only requested after a tap and rounded to about 10 km.
- **An own map instead of a map service.** Most places are only known as a country. A street map would suggest precision the data does not have.
- **No database, no accounts, no API keys, no cookies.**

## Origin check

`lib/rules` compares the origin entry with a table of legal rules. Each rule names its legal source and the date on which the wording was read. So far there are two:

| Product group | Rule | Source |
|---|---|---|
| Virgin and extra virgin olive oil | origin is mandatory, a reference to the EU is enough | [Regulation (EU) 2022/2104, Art. 8](https://eur-lex.europa.eu/eli/reg_del/2022/2104/oj) |
| Honey | country of origin is mandatory, for blends with shares; older stock may still say "EU" or "non-EU" | [Directive (EU) 2024/1438](https://eur-lex.europa.eu/eli/dir/2024/1438/oj) and the German [HonigV](https://www.gesetze-im-internet.de/honigv_2004/BJNR009200004.html) |

The product group comes from the Open Food Facts categories. If name, ingredients or other categories contradict it, no rule applies and the app says so. A table instead of an AI model, because every statement about a duty has to be verifiable and the same every time.

A missing entry never means that a producer breaks the law: the information can still be on the pack. This is not legal advice.

## CO₂ estimate

```
g CO₂e = great-circle distance [km] × factor [g CO₂e per tonne-km] × weight [t]
```

| Mode | Factor | Assumed when |
|---|---|---|
| Truck, 34 to 40 t, diesel | 101 g CO₂e/tkm | both stations are on the same continent |
| Container ship | 4.3 to 20.1 g CO₂e/tkm, depending on the trade lane | the stations are on different continents |

The factors come from the [GLEC Framework v3.3](https://smartfreightcentre.org/page/glec) of the Smart Freight Centre. The values were checked against the published PDF on 27 December 2026 (table 8, p. 102 and tables 18 and 19, pp. 113-114).

| Trade lane | g CO₂e per container-km (TEU-km) |
|---|---|
| Europe and South or Central America | 97.7 |
| Europe and Africa | 124.4 |
| Europe and Middle East or India | 69.5 |
| Europe and Oceania | 125.5 |
| Asia and North Europe | 42.9 |
| Asia and Mediterranean or Black Sea | 51.4 |
| North Europe and North America or Caribbean | 101.9 |
| Mediterranean and North America | 79.3 |
| Mediterranean and Caribbean | 106.0 |
| North Europe and Mediterranean | 116.1 |
| within the Mediterranean | 201.1 |
| all others | 73.4 (industry average) |

GLEC does not say which country belongs to which lane. OpenTrace follows the country list of [Clean Cargo](https://www.bsr.org/files/clean-cargo/BSR-CCWG-Carbon-Emissions-Methodology.pdf) (2015, pp. 20-21), the group behind the lane data. Landlocked countries are assigned by OpenTrace. Where two lanes fit, as for France or the two coasts of the United States, the lower value applies.

The conversion to tonnes uses 10 t per container, the GLEC value for average cargo (p. 182).

With several countries of origin, the shares are unknown. OpenTrace then shows a range from the lowest to the highest estimate instead of a sum. If the weight, an origin or the production site is missing, there is no total, and the app says why.

## Transparency score

Eight fields add up to 100 points: origin of ingredients (25), production site (20), packer code (15), brand (10), packaging (10), labels (10), ingredients (5) and quantity (5). A field only counts if its content can be used. Placeholders such as "unknown" or a code of the wrong type give no points.

The score measures disclosure in the database, not the quality of the supply chain. The weights are a design choice of this project, not a standard.

## Limits

- Transport only: no production, cooling, storage or packaging.
- Open Food Facts is maintained by volunteers. A gap can also mean that nobody has entered the information yet.
- Sea routes are longer than the great circle, so values with a ship are marked as a lower bound.
- The coast a ship leaves from is unknown for North America, so the lower value applies.
- The transport mode is always an assumption for groceries, because the data does not name it.
- Countries are reduced to their centre. Trips to and from the port are not modelled.
- Without a shared location, the point of sale is assumed to be the centre of Germany.

## Data sources

| Source | Used for | Licence |
|---|---|---|
| [Open Food Facts](https://world.openfoodfacts.org) | product data | ODbL (database), DbCL (contents) |
| [GLEC Framework v3.3](https://smartfreightcentre.org/page/glec) | emission factors | cited with source |
| [Clean Cargo methodology](https://www.bsr.org/files/clean-cargo/BSR-CCWG-Carbon-Emissions-Methodology.pdf) | countries per trade lane | cited with source |
| [Battery Pass data model 3.0.0](https://git.gefeg.com/bp/BatteryPassDataModel) | structure of the example passport | CC BY 4.0, BatteryPass-Ready Consortium |
| [Natural Earth](https://www.naturalearthdata.com) | map outlines, country centres | public domain |
| [GeoNames](https://www.geonames.org) | place names and coordinates | CC BY 4.0 |

The example passport is validated against a pinned copy of the official JSON schema in the test suite.

## Development

Requires Node.js 24 or newer. No environment variables are needed.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest for lib/*
npm run typecheck
npm run lint
npm run build
```

Built with Next.js, TypeScript and Tailwind CSS, hosted on Vercel. GitHub Actions runs typecheck, lint, tests and build on every pull request.

The full specification is in [docs/SPEC.md](docs/SPEC.md) (German).

## About

Built by Adrian Gazke (M.Sc. in technically oriented business administration, focus on supply chain management and AI agents), with Claude Code as coding agent.
