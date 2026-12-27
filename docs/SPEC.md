# SPEC: OpenTrace

Stand: 27.12.2026 (erste Fassung 18.11.2026). Grundlage: [MISSION.md](MISSION.md), das SPEC-Interview und die Vorschläge zur Auffrischung der Planung vom 26.12.2026. Die Abschnitte 1 bis 14 beschreiben den gebauten Stand (Grundlage), Abschnitt 17 die nächste Stufe. Dieses Dokument ist verbindlich für alle Agenten. Änderungen an Schnittstellen (Abschnitt 5) nur auf `main` und mit Commit.

## 1. Ziel und Zielgruppe

OpenTrace ist ein Herkunfts-Check für Verbraucher (Richtung von Adrian am 27.12.2026 gewählt). Die Grundlage zeigt nach einem Barcode-Scan die Lieferkette eines Produkts auf einer Karte, schätzt das CO₂ des Transports und bewertet mit einem Transparenz-Score, was der Hersteller offenlegt. Ein Demo-Batteriepass zeigt im Vergleich, wie es mit digitalem Produktpass aussieht.

- **Zielgruppe:** Verbraucher, die wissen wollen, woher ein Produkt kommt. Dazu Fachleute aus Lieferkette und Nachhaltigkeit.
- **Sprache:** Oberfläche Deutsch. README und Code Englisch.
- **Name und URL:** OpenTrace, `https://opentrace-scan.vercel.app` (opentrace.vercel.app ist belegt).

## 2. Rahmen und Quellen

Recherchestand 26.12.2026. Vermerk "sekundär" heißt: vor Übernahme in die README gegen die Primärquelle prüfen.

| Thema | Stand | Quelle |
|---|---|---|
| Batteriepass | Pflicht ab 18.02.2027 nach Art. 77 VO (EU) 2023/1542 für Batterien von Elektrofahrzeugen, leichten Verkehrsmitteln (LMT) und Industriebatterien über 2 kWh. Am 27.12.2026 im Wortlaut der Fassung vom 11.11.2026 geprüft. Sorgfaltspflichten in der Lieferkette per VO (EU) 2025/1561 auf 18.08.2027 verschoben. EU-Register für Produktpässe seit 20.07.2026 in Betrieb. | [VO (EU) 2023/1542, Fassung vom 11.11.2026](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A02023R1542-20261111), [VO (EU) 2025/1561](https://eur-lex.europa.eu/eli/reg/2025/1561/oj), [EU-Kommission](https://single-market-economy.ec.europa.eu/single-market/digital-product-passport_en) |
| ESPR und digitaler Produktpass | Arbeitsplan 2025 bis 2030 (COM(2025) 187, April 2025). Erster produktspezifischer delegierter Rechtsakt (Eisen und Stahl) indikativ Q4 2026, Textilien 2027. Pflicht jeweils frühestens 18 Monate nach Inkrafttreten. Eisen und Stahl war laut einem Fachartikel vom 14.12.2026 noch nicht verabschiedet. | [EU-Kommission](https://single-market-economy.ec.europa.eu/single-market/digital-product-passport_en), sekundär: [finboot](https://www.finboot.com/blog/steel-was-meant-to-be-the-eus-first-ecodesign-product-rule-of-2026-where-is-it), [digital-link.com](https://digital-link.com/guides/espr-working-plan-2025-2030/), [renoon](https://www.renoon.com/blog/delegated-acts-for-digital-product-passport-explainer-and-current-status) |
| Battery-Pass-Datenmodell | Version 3.0.0, Lizenz CC BY 4.0, BatteryPass-Ready Consortium, liegt als JSON-Schema vor und folgt den Datenstrukturen des EU-Registers. Laut README noch in Arbeit. CO₂-Fußabdruck, Recyclinganteil und Sorgfaltspflichten sind nicht enthalten, weil sie ab Februar 2027 noch nicht verlangt werden. Vorgänger 1.2.0 wird nicht mehr gepflegt. | [git.gefeg.com/bp/BatteryPassDataModel](https://git.gefeg.com/bp/BatteryPassDataModel), [Änderungsprotokoll 3.0.0](https://git.gefeg.com/bp/BatteryPassDataModel/-/raw/main/AdditionalDocuments/Changelog/changelog_v3.0.0.md) |
| GS1 Digital Link | URI-Syntax Version 1.7.0. | [GS1](https://ref.gs1.org/standards/digital-link/uri-syntax/) |
| Open Food Facts API | API v3, aktuell v3.6: `GET /api/v3.6/product/{ean}.json?fields=...`. v2 gilt als veraltet. v3.6 liefert Produktionsort und Betriebscode nur als Listen (`manufacturing_places_tags`, `emb_codes_tags`), geprüft am 27.12.2026. Eigener User-Agent Pflicht (`App/Version (Kontakt)`). Limit 15 Produktabfragen pro Minute und IP, Suche 10 pro Minute. | [OFF API-Doku](https://openfoodfacts.github.io/openfoodfacts-server/api/) |
| Lizenz Open Food Facts | Datenbank ODbL, Inhalte DbCL, Bilder CC BY-SA. Pflicht: Lizenz nennen, Open Food Facts als Quelle nennen, bei Einzelprodukten auf die Produktseite verlinken. Daten ohne Gewähr. | [OFF Terms of use](https://world.openfoodfacts.org/terms-of-use) |
| Vercel Hobby-Plan | Nur für private oder nicht kommerzielle Nutzung. Passt, solange OpenTrace keine Einnahmen hat (eigene Einschätzung). Mit Einnahmen ist ein bezahlter Plan nötig. | [Vercel Terms](https://vercel.com/legal/terms) |
| GLEC Framework | Version 3.3 vom Oktober 2026 ersetzt v3.1. Methode für Transportemissionen (Grundlage für ISO 14083). Nutzung mit Quellenangabe für nicht kommerzielle Zwecke erlaubt. Die verwendeten Werte stehen in Abschnitt 7. | [GLEC Framework, Smart Freight Centre](https://smartfreightcentre.org/page/glec) |

Befunde aus den Testabrufen:

- Von den 100 meistgescannten Produkten mit Deutschlandbezug haben 56 einen Eintrag zur Herkunft, 55 zum Produktionsort und 38 beides. Viele Einträge sind unsauber, deshalb gelten die Prüfregeln in Abschnitt 6.
- Nutella (EAN 3017620422003) hat bei Open Food Facts leere Felder für Herkunft, Produktionsort und Betriebscode. Das Produkt eignet sich als Gegenbeispiel mit vielen Lücken.

## 3. Nutzerfluss

1. **Startseite `/`:** Kamera-Scan starten, EAN per Hand eingeben, vier Beispielprodukte als Kacheln, Button "Beispiel-Batteriepass ansehen", kurzer Satz zum Projekt.
2. **Scan:** Bei EAN-8 oder EAN-13 Weiterleitung auf `/p/[ean]`. Bei einem QR-Code mit GS1 Digital Link wird der Pfad ausgewertet: eigene Demo-GTIN führt auf `/01/[gtin]/21/[serial]`, andere GTINs werden als EAN behandelt.
3. **Ergebnisseite `/p/[ean]`:**
   - Produktkopf: Name, Marke, Menge, Link zur Produktseite bei Open Food Facts
   - ganz oben der Herkunfts-Check: Status, was angegeben ist, ob es Pflicht ist (mit Rechtsquelle), was fehlt (Abschnitt 17)
   - darunter Transparenz-Score und CO₂-Gesamtwert als Spanne (Abschnitt 7)
   - bewegte Karte mit Stationen und Verbindungslinien (Abschnitt 10, Gestaltung)
   - Liste der Stationen und Abschnitte: von, nach, Distanz, Transportmittel (mit Hinweis "Annahme"), CO₂-Schätzung
   - Angaben, die nicht ausgewertet werden konnten, im Originaltext
   - Transparenz-Score mit erfüllten Feldern und einzeln aufgeführten Lücken
   - Quellen- und Lizenzblock
4. **Standort:** Auf der Ergebnisseite kann man den eigenen Standort per Knopf verwenden. Die Abfrage des Browsers erscheint erst nach dem Klick. Ohne Freigabe gilt der Standardort (Abschnitt 6) mit sichtbarem Hinweis.
5. **Methodenseite `/methode`:** Regeln zur Herkunft, Kettenbildung, CO₂-Methode mit Faktortabelle, Score-Berechnung, Grenzen, Quellen.

## 4. Architektur und Datenfluss

```
Handy-Browser
  │  Scan (barcode-detector) oder Eingabe
  ▼
/p/[ean]  (Client-Komponente)
  │ fetch
  ▼
/api/product/[ean]  (Route Handler, Server)
  │  setzt User-Agent, Antwort 24 h im Vercel-CDN
  ▼
Open Food Facts API ──► normalisiertes Produkt (OffProduct)
  │
  ▼
lib/chain (reines TypeScript, läuft im Browser)
  ├─ lib/geo     Länder-Mittelpunkte und wenige bekannte Orte (statisch)
  ├─ lib/co2     Distanz × GLEC-Faktor, Gesamtwert als Spanne
  ├─ lib/score   gewichtete Checkliste
  └─ lib/rules   Regeltabelle, Status zur Herkunft
  ▼
SupplyChain ──► eigene Karte (Canvas, Natural Earth), Abschnitte, Score
```

- **Warum der Proxy?** Der Server setzt den User-Agent, und das CDN beantwortet wiederholte Abfragen. Das schont das Rate-Limit von Open Food Facts.
- **Warum das CDN und nicht der Next.js Data Cache?** Der eingebaute Speicher bleibt auf Vercel zwischen Anfragen meist nicht erhalten. Erfolgreiche Antworten tragen deshalb `Cache-Control: public, max-age=0, s-maxage=86400`. Fehler werden nicht gespeichert.
- **Warum läuft die Kette im Browser?** OpenTrace muss den Nutzerstandort dafür nicht an den eigenen Server senden. Die Logik ist rein funktional und dadurch leicht zu testen.
- **Warum eine eigene Karte statt MapLibre mit OpenFreeMap?** Geändert mit Paket B. Die meisten Orte sind nur als Land bekannt, eine Straßenkarte würde eine Genauigkeit vortäuschen, die es nicht gibt. Die eigene Karte (Umrisse als Datei im Projekt, gezeichnet auf ein Canvas) braucht kein Zusatzpaket, folgt dem Scrollen und schickt keinen Kartenausschnitt an Dritte. Nachteil: Man kann nicht frei zoomen oder verschieben, und Straßen fehlen.
- **Warum keine Ortssuche im MVP?** Nominatim erlaubt höchstens 1 Anfrage pro Sekunde. Über mehrere Vercel-Instanzen lässt sich das nicht garantieren. Unbekannte Orte erscheinen deshalb nur auf Länderebene.
- **User-Agent (Open Food Facts):** `OpenTrace/0.1 (https://github.com/AGazke/opentrace)`, festgelegt am 19.11.2026. Konstante in `lib/config.ts`, keine private Adresse.
- **Kein Datenbank-Server, keine Nutzerdaten, keine API-Schlüssel.**

### Routen

| Route | Art | Zweck |
|---|---|---|
| `/` | Seite | Start, Scan, Beispiele |
| `/p/[ean]` | Seite | Ergebnis für ein Produkt |
| `/01/[gtin]/21/[serial]` | Seite | GS1-Digital-Link-Auflösung, Demo-Batteriepass |
| `/methode` | Seite | Methode und Quellen |
| `/api/product/[ean]` | Route Handler | Proxy zu Open Food Facts |

### Technik

| Baustein | Wahl | Begründung |
|---|---|---|
| Framework | Next.js (App Router, TypeScript), Tailwind CSS | Seiten und API-Routen in einem Projekt, einfaches Hosting auf Vercel |
| PWA | `app/manifest.ts` mit Icons | installierbar; Offline-Modus im Backlog |
| Scanner | Paket `barcode-detector` (Polyfill auf ZXing-WASM) | iOS Safari hat die native BarcodeDetector-API nicht; gleiche API überall |
| Karte | eigenes Canvas, Umrisse aus Natural Earth (`lib/journey/world.json`, erzeugt mit `scripts/generate-map.mjs`) | kein fremder Dienst, kein Zusatzpaket, passt zur bewegten Darstellung |
| Ortsbestimmung | statische Tabellen für Länder und die Orte der Beispielprodukte | keine fremde Schnittstelle, kein Rate-Limit, ohne Netz testbar |
| Tests | Vitest für `lib/*` | reine Funktionen, schnell |
| Hosting | Vercel, Hobby-Plan | kostenlos, Vorschau pro Branch |

## 5. Datenmodell (Schnittstelle für alle Agenten)

Liegt als `lib/types.ts` auf `main`. Alle Pakete bauen dagegen.

```ts
/** Where a value comes from. Shown as a badge in the UI. */
export type Provenance = "data" | "assumption" | "example" | "ai";

/**
 * When a battery passport value becomes mandatory (SPEC.md section 9).
 * "voluntary" = not required by the data model, shown as an extra.
 */
export type Disclosure = "mandatory-2027" | "later" | "voluntary";

export type StationRole = "origin" | "processing" | "packing" | "sale";

export interface Station {
  id: string;
  role: StationRole;
  label: string; // e.g. "Spanien", "Werk Lüneburg"
  country?: string; // ISO 3166-1 alpha-2
  coords?: [number, number]; // [lon, lat]; missing = cannot be placed
  precision: "country" | "region" | "city" | "user" | "default";
  source: Provenance;
  sourceField?: string; // e.g. "origins_tags"
  disclosure?: Disclosure; // battery passport only
}

export type TransportMode = "truck" | "ship" | "rail" | "air";

export interface Leg {
  from: string; // Station.id
  to: string; // Station.id
  distanceKm: number; // great circle, no detour factor (SPEC.md section 7)
  mode: TransportMode;
  modeSource: Provenance; // "assumption" unless stated in data
  co2eGPerKg: number; // g CO2e per kg of goods
  lowerBound: boolean; // true for ship: the sea route is longer than the great circle
  factorRef: string; // e.g. "GLEC v3.3, table 8, p. 102"
}

/**
 * Total transport estimate as a range over all origin countries.
 * Each end is one complete route (one origin to the point of sale) carrying
 * the full product quantity. Never the sum over all origins.
 */
export interface Co2Range {
  minG: number; // route with the lowest estimate
  maxG: number; // route with the highest estimate; equals minG for one origin
  lowerBound: boolean; // true if any route in the range contains a lower-bound leg
}

/** Source text that no rule understands. Shown as is, marked "nicht ausgewertet". */
export interface UnparsedValue {
  field: string; // e.g. "emb_codes_tags"
  value: string; // original text, e.g. an FSC code
}

export interface Gap {
  field: string; // e.g. "manufacturing_places_tags"
  label: string; // e.g. "Produktionsort"
  weight: number; // points missing
}

export interface TransparencyScore {
  value: number; // 0..100
  fulfilled: string[]; // field keys
  gaps: Gap[];
}

/** What the database says about the origin, seen against the rule (SPEC.md section 17). */
export type OriginStatus =
  | "stated" // at least one country is known
  | "group-only" // only a group of countries such as "EU"
  | "unreadable" // there is an entry, but no rule understands it; original text in `unparsed`
  | "required-missing" // a rule requires the origin, the database has no entry
  | "voluntary-missing" // a checked rule says the origin is voluntary, no entry
  | "unclassified"; // no entry, and no checked rule for this kind of product

/** Groups of countries that a label may name instead of a country. */
export type OriginGroup = "eu" | "non-eu";

export interface LegalSource {
  label: string; // e.g. "Art. 8 VO (EU) 2022/2104"
  url: string;
  checkedOn: string; // ISO date on which the wording was read
}

/** One row of the rule table in lib/rules. Texts are shown in the app, in German. */
export interface OriginRule {
  id: string; // e.g. "honey"
  productGroup: string; // e.g. "Honig"
  obligation: "required" | "voluntary";
  requirement: string; // what has to be stated, in plain words
  /** Is "EU" or "Nicht-EU" enough? "old-stock" = only on packs from before `validFrom`. */
  groupForm: "allowed" | "old-stock" | "not-allowed";
  validFrom: string; // ISO date from which the rule applies in this form
  sources: LegalSource[];
}

/** Never a statement about a breach of law: it only describes the database entry. */
export interface OriginCheck {
  status: OriginStatus;
  countries: string[]; // ISO 3166-1 alpha-2, in source order
  groups: OriginGroup[]; // can be set next to countries: then the list is not complete
  rule?: OriginRule; // missing = no checked rule for this kind of product
}

export interface SupplyChain {
  product: {
    ean: string;
    name?: string;
    brand?: string;
    quantityG?: number;
    sourceUrl: string; // product page at the data source
  };
  stations: Station[];
  legs: Leg[];
  co2eTotal?: Co2Range; // only if the conditions in SPEC.md section 7 hold
  unparsed: UnparsedValue[]; // empty if everything was understood
  score: TransparencyScore;
  originCheck?: OriginCheck; // food only, missing for the battery passport
  dataset: "openfoodfacts" | "batterypass-demo";
}

/** Prepared for phase 2 (AI classification). Not used in the MVP. */
export interface OriginClassification {
  input: string;
  countries: string[]; // ISO alpha-2
  confidence: "high" | "medium" | "low";
  source: "ai";
}
```

`lib/off` liefert zusätzlich `OffProduct` (normalisierte OFF-Felder). Den Typ legt Paket A fest; die Oberfläche nutzt nur `SupplyChain`.

## 6. Kettenbildung

| Station | Quelle | Regel |
|---|---|---|
| Herkunft (`origin`) | `origins_tags` | eine Station je erkanntem Land |
| Verarbeitung (`processing`) | `manufacturing_places_tags` | bekannter Ort aus der Ortstabelle, sonst Land aus dem Text, sonst Lücke |
| Verpacker (`packing`) | `emb_codes_tags` | gültiger Betriebscode (z. B. `DE BY 123 EG`) gibt das Land; nur wenn keine Verarbeitung gefunden wurde |
| Verkauf (`sale`) | Browser-Standort | auf 0,1° gerundet, `precision: "user"`; ohne Freigabe Niederdorla (geografischer Mittelpunkt Deutschlands, 51,16° N, 10,45° O), `precision: "default"` |

**Orte erkennen, ohne Ortssuche:**

- **Ortstabelle** `lib/geo/places.ts`: nur die Orte der Beispielprodukte mit Land, Koordinaten und Quelle: Produktionsorte Peine, Département Gers und Parma, dazu das Anbaugebiet Vallée du Sambirano (Madagaskar). Gers ist eine Region und trägt `precision: "region"`.
- **Ländernamen** kommen in vielen Sprachen vor, zum Beispiel "alemania" oder "Germania". Die Namensliste erzeugt `Intl.DisplayNames` ohne Zusatzpaket.
- Ein unbekannter Ort mit erkennbarem Land ("Musterstadt, Deutschland") steht auf dem Mittelpunkt des Landes, `precision: "country"`. Ohne erkennbares Land gibt es keine Station.
- Bei der Herkunft zählt ein bekannter Ort als sein Land. `en:madagascar` und `fr:Vallée du Sambirano` ergeben zusammen eine Station.
- `manufacturing_places_tags` ist eine Liste ohne feste Reihenfolge, zum Beispiel "Deutschland", "Niedersachsen", "Peine (Landkreis)", "Rausch Schokoladen GmbH". Der genaueste erkannte Eintrag gewinnt, unbekannte Einträge stehen in `unparsed`.
- Nennt `manufacturing_places_tags` mehrere Länder, ist die Verarbeitung nicht eindeutig. Es wird keine Station gebildet, der Text erscheint als nicht ausgewertet.

**Angaben prüfen, bevor sie zählen** (gilt für Kette und Score):

- Platzhalter wie `en:unknown` und `en:unspecified` sowie leere Werte gelten als fehlend.
- Ländergruppen wie `en:european-union` sind kein Herkunftsland. Sie erscheinen als nicht ausgewertet.
- `emb_codes_tags` zählt nur in der Form eines Betriebscodes, also Länderkürzel mit Nummer und EG-Zusatz oder das französische `EMB` mit Nummer. Ein FSC-Code ist kein Betriebscode.
- Texte, die keine Regel versteht, stehen im Original in `unparsed` (Phase 2: KI-Einordnung).

**Verbindungen:**

- Jede Herkunft zur Verarbeitung (oder zum Verpacker), von dort zum Verkauf.
- Fehlt die Verarbeitung, wird keine Linie erfunden. Die Herkunft bleibt als Punkt ohne Linie stehen, und in der Liste erscheint "Weg unbekannt".

## 7. CO₂-Methode (Transport)

```
Distanz [km]       = Großkreisdistanz (Luftlinie)
CO₂e [g/kg]        = Distanz × 0,001 [t/kg] × Faktor(Mode) [g CO₂e/tkm]
Weg einer Herkunft = Summe der Abschnitte von dieser Herkunft bis zum Verkauf [g/kg]
Gesamt [g]         = kleinster bis größter Weg × Menge [kg]
```

- **Warum eine Spanne?** Bei mehreren Herkunftsländern nennt die Quelle keine Anteile. Würde man alle Abschnitte addieren, zählte die Ware mehrfach. Eine Gleichverteilung wäre eine Annahme ohne Datengrundlage. Die Spanne reicht vom günstigsten bis zum ungünstigsten Herkunftsland.
- **Rechenbeispiel (erfundene Zahlen):** Drei Herkunftsländer mit 10, 20 und 30 g/kg bis zum Werk, danach 5 g/kg bis zum Verkauf, Menge 0,2 kg. Ergebnis: (10 + 5) × 0,2 = 3 g bis (30 + 5) × 0,2 = 7 g. Die Summe aller Abschnitte ergäbe fälschlich 13 g.
- **Wann gibt es einen Gesamtwert?** Nur wenn die Menge in Gramm bekannt ist, jeder Herkunftseintrag als Land oder bekannter Ort erkannt ist und jede Herkunft einen vollständigen Weg bis zum Verkauf hat. Sonst bleibt `co2eTotal` leer, und die App nennt den Grund. Mengen in Milliliter werden im MVP nicht umgerechnet.
- **Transportmittel je Abschnitt (Annahme):** beide Punkte auf demselben Kontinent: Lkw. Verschiedene Kontinente: Containerschiff. Luftfracht nur bei ausdrücklicher Angabe in den Daten (bei Open Food Facts nie). Bahn ist im Modell vorgesehen, wird im MVP aber nicht angenommen.
- **Kein eigener Umwegfaktor:** Die GLEC-Standardwerte enthalten schon Zuschläge von 5 % (Lkw) und 15 % (Containerschiff). Ein zweiter GLEC-Umwegfaktor würde sie doppelt zählen.

| Transportmittel | Faktor | Fundstelle in GLEC v3.3 |
|---|---|---|
| Lkw, Sattelzug 34 bis 40 t, gemischte Ladung, Diesel | 101 g CO₂e/tkm, enthält 5 % Zuschlag | Tabelle 8, S. 102 |
| Containerschiff, trocken | je Handelsroute, siehe unten, enthält 15 % Zuschlag | Tabelle 18, S. 113 |

**Containerschiff je Handelsroute** (WTW, geteilt durch 10 t je Container)

| Route | g CO₂e/TEU-km | g CO₂e/tkm |
|---|---|---|
| Europa und Südamerika, mit Mittelamerika | 97,7 | 9,77 |
| Europa und Afrika | 124,4 | 12,44 |
| Europa und Nahost/Indien | 69,5 | 6,95 |
| Europa und Ozeanien | 125,5 | 12,55 |
| Asien und Nordeuropa | 42,9 | 4,29 |
| Asien und Mittelmeer/Schwarzes Meer | 51,4 | 5,14 |
| alle anderen, auch Nordamerika | 73,4 (Durchschnitt) | 7,34 |

- **Warum je Route?** GLEC sieht den Durchschnitt nur für unbekannte Routen vor. OpenTrace kennt beide Enden.
- **Welches Land gehört wohin?** GLEC nennt keine Länder. Die Zuordnung in `lib/co2/lanes.ts` folgt Clean Cargo, von dort stammen die Routendaten: [Carbon Emissions Accounting Methodology](https://www.bsr.org/files/clean-cargo/BSR-CCWG-Carbon-Emissions-Methodology.pdf), Juni 2015, Tabelle 6, S. 20 bis 21. Danach zählen Portugal, die Türkei, Marokko, Tunesien, Algerien und Libyen zum Mittelmeer, Ägypten, Sudan und Dschibuti zu Nahost/Indien.
- **Eigene Zuordnung, wo die Liste nichts sagt:** Länder ohne Küste richten sich nach den Nachbarn mit Küste. Passen Nordeuropa und Mittelmeer (zum Beispiel Frankreich, Österreich, Schweiz), gilt Nordeuropa, weil der niedrigere Wert die Schätzung eine Untergrenze bleiben lässt. Äthiopien zählt zu Nahost/Indien, weil sein Handel fast ganz über Dschibuti läuft.
- **Durchschnitt bleibt:** Nordamerika mit Mexiko (zwei Küsten mit verschiedenen Werten), Karibik, Zentralasien und Wege innerhalb von Europa und Mittelmeer (etwa Türkei nach Deutschland). Für diese Wege steht auf S. 113 kein passender Wert. Ob die Tabelle auf S. 114 weitergeht, ist noch nachzusehen.
- **Von Hand nachgerechnet:** J. D. Gross 14 g (vorher 11 g), Ethiquable 22 g (vorher 17 g). Barilla Pesto fährt nur mit dem Lkw und bleibt gleich.


- **Prüfstatus der Faktoren:** Der Lkw-Wert und alle Schiffswerte sind am 27.12.2026 anhand von Adrians Screenshots aus dem PDF bestätigt. Die 10 t je Container sind der Standardwert von Clean Cargo (selbes Dokument, Abschnitt 3.5, S. 14). Der Abgleich mit GLEC S. 182 steht noch aus. Die Werte liegen in `lib/co2/factors.ts` mit Einheit, Quelle, Version und Seitenzahl.
- **Untergrenze bei Schiffen:** Die Luftlinie zwischen Asien und Europa ist deutlich kürzer als der Seeweg. Schiffsabschnitte tragen `lowerBound: true`, ebenso jede Spanne, die einen solchen Abschnitt enthält.
- **Grenzen:** nur Transport, keine Herstellung, Kühlung, Lagerung oder Verpackung. Vor- und Nachlauf zum Hafen sind nicht modelliert. Länder werden auf ihren Mittelpunkt reduziert. Auch Straßen sind länger als die Luftlinie, der Zuschlag von 5 % gleicht das voraussichtlich nicht ganz aus. Das steht auf `/methode`.
- **Darstellung:** Jeder Wert trägt das Label "Schätzung" und einen Link auf `/methode`. Gerundet auf zwei signifikante Stellen. Spanne als "3 bis 7 g CO₂e", bei gleichen gerundeten Werten nur eine Zahl. Bei `lowerBound` steht "Untergrenze" dabei.

## 8. Transparenz-Score

Gewichtete Checkliste, Summe 100 Punkte. Ein Feld zählt als erfüllt, wenn es nach den Prüfregeln aus Abschnitt 6 einen auswertbaren Wert hat. Platzhalter und falsche Codes geben keine Punkte.

| Feld (OFF) | Bezeichnung in der App | Punkte | Begründung |
|---|---|---|---|
| `origins_tags` (mindestens ein erkanntes Land) | Herkunft der Zutaten | 25 | Kern der Lieferkette |
| `manufacturing_places_tags` (mindestens ein erkannter Ort oder ein erkanntes Land) | Produktionsort | 20 | zweite Station der Kette |
| `emb_codes_tags` (nur gültiger Betriebscode) | Betriebscode / Verpacker | 15 | amtlich prüfbarer Standort |
| `brands` | Hersteller / Marke | 10 | Verantwortlicher ist erkennbar |
| `packaging_tags` | Verpackung | 10 | Material und Entsorgung |
| `labels_tags` | Labels / Zertifikate | 10 | externe Prüfung (Bio, Fairtrade usw.) |
| `ingredients_text` | Zutatenliste | 5 | Grundangabe, meist Pflicht |
| `product_quantity` (Zahl größer 0) | Menge | 5 | nötig für die CO₂-Gesamtschätzung |

- `value = Summe der Punkte erfüllter Felder`.
- Jede Lücke erscheint einzeln mit Bezeichnung und fehlenden Punkten. Gibt es zum selben Feld einen Eintrag in `unparsed`, steht dort "Angabe vorhanden, aber nicht auswertbar" mit dem Originaltext.
- Hinweis in der App: Der Score misst die Offenlegung in der Datenbank, nicht die Qualität der Lieferkette. Eine Lücke kann auch bedeuten, dass die Angabe bei Open Food Facts noch fehlt.
- Für den Demo-Batteriepass gilt eine eigene Checkliste aus den Pflichtangaben des Datenmodells 3.0.0 (Paket C, gleiche Darstellung). Spätere und freiwillige Angaben geben keine Punkte.

## 9. Demo-Batteriepass

- **Batterietyp:** eine Batterie für Elektroautos, weil Fristen je nach Typ abweichen.
- **Daten:** `data/batterypass-demo.json` mit drei getrennten Teilen:

| Teil | Beschriftung in der App | Inhalt |
|---|---|---|
| `mandatory` | Pflicht ab 18.02.2027 | alle Pflichtfelder aus `EV_3.0.0.json`, automatisch gegen dieses JSON-Schema geprüft. Die Seite zeigt davon eine verständliche Auswahl, der Rest ist aufklappbar. |
| `later` | Kommt später | CO₂-Fußabdruck, Recyclinganteil, Sorgfaltspflichten. Nicht in 3.0.0 enthalten. Nur für die Sorgfaltspflichten nennt die App Termine, siehe unten. |
| `voluntary` | Freiwillige Beispielangabe | Herkunftsländer der Rohstoffe (Lithium, Kobalt, Nickel, Graphit) für die Karte. Das Schema 3.0.0 hat dafür kein eigenes Feld. |

- **Warum diese Teilung?** Sie zeigt ehrlich, was der Pass zum Start verlangt und was erst folgt.
- **Sorgfaltspflichten, zwei Termine:** Für Unternehmen gelten sie ab dem 18.08.2027 (Art. 48). Der erste Bericht dazu ist spätestens am 18.08.2028 fällig (Art. 52 Abs. 3). Das steht in einer Änderung (Omnibus IV), die das [Parlament am 24.11.2026](https://data.europarl.europa.eu/distribution/doc/TA-10-2026-0382_en.pdf) und der Rat am 11.12.2026 angenommen haben. Eine Veröffentlichung im Amtsblatt war am 27.12.2026 nicht zu finden, die Änderung ist also noch nicht in Kraft. Dieselbe Änderung hebt die Umsatzgrenze (Art. 47) von 40 auf 200 Mio. Euro an. Die [Liste der Datenpunkte](https://single-market-economy.ec.europa.eu/document/download/cd1e5e6c-4a4a-4b99-995a-49eb6916187e_en?filename=Digital+Batteries+Passport+-+data+point+by+category.pdf) der Kommission (Version 4 vom 19.11.2026, Nr. 19) nennt ebenfalls den 18.08.2028. Ihre ältere [FAQ](https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/eu-digital-product-passport-faq-batteries_en) nennt noch den August 2027.
- **Schema:** 3.0.0 ist noch in Arbeit. Paket C legt `EV_3.0.0.json` mit Quelle, Commit und Abrufdatum im Repo ab, geprüfter Stand ist Commit `7eca232b`. So bleiben die Prüfungen stabil und laufen ohne Netz.
- **Kennzeichnung:** alle Werte `source: "example"`, Banner "Beispieldaten" auf der ganzen Seite. Werte plausibel, aber erkennbar fiktiv (fiktiver Hersteller). Kein echtes Unternehmen.
- **GTIN und Seriennummer:** GTIN `09506000134352` (GS1-Beispiel-GTIN aus der Digital-Link-Dokumentation), Seriennummer `DEMO0001`. URL: `/01/09506000134352/21/DEMO0001`.
- **QR-Code:** `public/batterypass-demo-qr.png`, erzeugt beim Bau, auch auf der Methodenseite zum Abscannen von einem zweiten Gerät.
- **Ansicht:** die beiden Bereiche getrennt und beschriftet, dazu gleiche Karte, gleiche Abschnitte, gleicher Score-Baustein. Dazu ein Vergleichssatz: was der Pass offenlegt, was ein Lebensmittel bei Open Food Facts typischerweise offenlegt.
- **Rechtlicher Kontext auf der Seite:** Pflicht ab 18.02.2027 für EV-, LMT- und Industriebatterien über 2 kWh, mit Link auf Art. 77 VO (EU) 2023/1542.

## 10. Datenregel in der Oberfläche

| Badge | Bedeutung |
|---|---|
| Daten | Wert stammt aus der Datenquelle |
| Annahme | von OpenTrace angenommen (z. B. Transportmittel, Standardort) |
| Schätzung | berechnet nach `/methode` (CO₂) |
| Beispieldaten | fiktive Demo-Daten (Batteriepass) |
| KI-Einordnung | von einem KI-Modell eingeordnet (erst Phase 2) |

Quellen- und Lizenzblock auf jeder Ergebnisseite: Open Food Facts (ODbL, Link zum Produkt), Karte und Ländermittelpunkte Natural Earth (gemeinfrei), Orte GeoNames (CC BY 4.0), Faktoren GLEC Framework v3.3, Battery-Pass-Datenmodell 3.0.0 (BatteryPass-Ready Consortium, CC BY 4.0).

Texte: sachlich, keine Gedankenstriche, keine Werbefloskeln.

### Gestaltung

Vorlage ist der bewegte Entwurf, den Adrian am 27.12.2026 gewählt hat (Vorbild: wisprflow.ai).

- **Idee:** Man fährt den Weg der Ware mit. Beim Scrollen bleibt die Karte stehen, die Kamera folgt der Linie, Kilometer und CO₂ zählen mit.
- **Reihenfolge:** Zuerst der Herkunfts-Check, dann Score und CO₂, dann die Reise, dann alle Details als Text. Alles, was die Karte zeigt, steht auch in der Liste darunter.
- **Farbe:** Große Flächen in vier Tönen (Grund, Dunkel, Land, Akzent). Die Farbe steht für den Kontinent der ersten bekannten Station. Steht nur "EU" da, gilt Europa. Grau heißt: Es ist kein Land bekannt. Tabelle in `lib/journey/palette.ts`.
- **Schrift:** Familjen Grotesk, sehr große Überschriften, beim Bauen eingebunden (kein Abruf bei Google).
- **Score:** Stapel aus Containern. Die Breite ist die Punktzahl, Lücken bleiben als gestrichelte leere Plätze sichtbar.
- **Herkunfts-Check:** Gleiche Bildsprache wie der Score. Jedes Land ist ein Container, eine Lücke ein gestrichelter leerer Platz. Ohne Animation, damit die Antwort sofort dasteht.
- **Fahrzeug:** Lkw oder Schiff. Führt die Luftlinie eines Schiffsabschnitts überwiegend über Land, zeigt die Karte nur einen Container.
- **Mehrere Herkunftsländer:** Alle Linien laufen gleichzeitig zum Werk, die Zähler zeigen eine Spanne.
- **Tempo auf dem Handy:** Die Kamerafahrt ist vorher bekannt. Deshalb zeichnet die App die Umrisse einmal in wenige Bilder (`lib/journey/layers.ts`). Beim Scrollen werden diese Bilder nur verschoben und skaliert, neu gezeichnet werden nur Linien, Punkte und Fahrzeug.
- **Freie Fläche:** Zahlen und Text haben feste Plätze (Handy: oben und unten, breite Bildschirme: links). Die App misst den Rest und legt Stationen und Ortsnamen nur dorthin. Der letzte Abschnitt ist ein stehendes Bild mit beiden Enden.
- **Tempo der Fahrt:** Der Scrollweg ist kurz (knapp zwei Bildschirmhöhen), die Kamera folgt fast ohne Nachlauf. So bleibt die Seite auch im Stromsparmodus des iPhones bedienbar.
- **Weniger Bewegung:** Ist sie im Gerät abgeschaltet, zeigt die Karte den ganzen Weg als stehendes Bild, das Textband steht still.

## 11. Sicherheit, Datenschutz und Kosten

- Keine API-Schlüssel im MVP. Alle genutzten Dienste sind ohne Schlüssel und kostenlos.
- Der Standort wird im Browser gerundet und verarbeitet. OpenTrace speichert ihn nicht und sendet ihn an niemanden. Den Namen einer Stadt in der Nähe sucht sie in einer eigenen Liste (`lib/geo/cities.json`, rund 1.000 Orte ab 15.000 Einwohnern in Deutschland, Österreich und der Schweiz, Quelle GeoNames). Auch die Karte braucht keinen fremden Dienst. Die App sagt das neben dem Knopf für den Standort.
- Keine Cookies, keine Analyse-Tools, keine Nutzerkonten.
- Schutz der fremden Dienste: CDN-Cache vor der Proxy-Route, Eingaben validieren (EAN nur Ziffern, 8 bis 14 Stellen).
- Sicherheits-Header über `next.config`. Die Content-Security-Policy erlaubt nur die eigene Domain und WASM für den Scanner. Skripte im HTML bleiben erlaubt (`'unsafe-inline'`), weil statische Seiten keinen Einmal-Code für die Skripte von Next.js tragen können. Die WASM-Datei des Scanners liegt in `public/`, weil `barcode-detector` sie sonst von jsDelivr lädt. Ein Test prüft, dass sie zur installierten Version passt.

## 12. Arbeitspakete für Threads

**Stand 27.12.2026:** M0 sowie die Pakete A, B und C sind gemergt. Der Abschnitt bleibt als Beschreibung der Aufteilung stehen.

Vorher auf `main`: M0 (Projektgerüst, `lib/types.ts`, leere Seite auf Vercel). Danach bearbeitet je ein Thread ein Paket auf einem eigenen Branch und liefert einen Pull Request. A und C laufen parallel, zuerst wird A gemergt, dann C. B startet erst danach und baut direkt auf den echten Funktionen auf.

| Paket | Umfang | Liefert |
|---|---|---|
| A Datenschicht | `lib/off`, `lib/geo` (Länder- und Ortstabelle), `lib/chain`, `lib/co2`, `lib/score`, `/api/product`, Vitest-Tests | `buildSupplyChain(product, saleLocation): SupplyChain` |
| B Oberfläche | Startseite, Scanner, `/p/[ean]`, Karte, Abschnittsliste, Score-Baustein, Badges, `/methode`, Manifest | Seiten, die eine `SupplyChain` darstellen |
| C Demo-Pass | `data/batterypass-demo.json`, Mapping auf `SupplyChain`, Route `/01/[gtin]/21/[serial]`, Parser für Digital Link, QR-Code | `parseDigitalLink(url)`, `batteryPassToSupplyChain()` |

Regel: Kein Paket ändert `lib/types.ts` im eigenen Branch. Änderungswünsche gehen über `main`.

## 13. Meilensteine

| | Inhalt | Prüfung |
|---|---|---|
| M0 | Gerüst, Typen, Deploy auf Vercel | URL lädt auf dem Handy |
| M1 | EAN-Lookup über Proxy, Rohdaten anzeigen | 4 Beispiel-EANs liefern Daten |
| M2 | Kette und Karte | Stationen und Linien stimmen mit OFF-Feldern überein |
| M3 | CO₂ und Score | Tests grün, Werte von Hand nachgerechnet für ein Produkt, beide GLEC-Faktoren im PDF bestätigt |
| M4 | Demo-Batteriepass | QR-Scan vom zweiten Gerät öffnet den Pass |
| M5 | Beispielprodukte, README (EN), Handytest | Definition of Done erfüllt |

## 14. Definition of Done (MVP)

- Öffentliche URL `opentrace-scan.vercel.app`, auf iOS Safari und Android Chrome nutzbar (Scan und Eingabe)
- Drei echte Beispielprodukte und ein Gegenbeispiel funktionieren (Stand MVP, die heutigen Kacheln stehen in Abschnitt 17):

  | Produkt | EAN | Herkunft | Produktion | Score | Zeigt |
  |---|---|---|---|---|---|
  | J. D. Gross Zartbitter (Lidl) | 20095291 | Ecuador | Peine | 85 | Seeweg und deutsche Produktion; FSC-Code zählt nicht als Betriebscode |
  | Ethiquable 85 % Madagaskar | 3760091722508 | Madagaskar | Gers, Frankreich | 85 | Seeweg, einzelnes Herkunftsland |
  | Barilla Pesto alla Genovese | 8076809513746 | Italien | Parma | 85 | kurzer Weg mit dem Lkw |
  | Nutella (Gegenbeispiel) | 3017620422003 | keine Angabe | keine Angabe | 40 | viele Lücken |

  Angaben aus einem Abruf bei Open Food Facts am 26.12.2026, Score danach von Hand bestimmt. Am 27.12.2026 erneut abgerufen und bestätigt. `lib/score/score.test.ts` prüft, dass der Code dieselben Punktzahlen ergibt.
- Jeder angezeigte Wert trägt die richtige Kennzeichnung (Abschnitt 10)
- Vitest-Tests für `lib/*` grün
- Quellen aus Abschnitt 2 gegen Primärquellen geprüft
- README (Englisch) mit Architektur, Datenquellen, CO₂-Methode, Score und Grenzen
- Adrian kann Datenfluss und Architektur anhand von Abschnitt 4 in zwei Minuten erklären

## 15. Backlog (nach dem MVP)

1. **KI-Einordnung unstrukturierter Herkunftstexte.** Bedingung: keine laufenden Kosten, kein Missbrauchsrisiko. Bevorzugt als Offline-Skript: lokal mit Schlüssel aus `.env.local`, Modell Claude Haiku 5.5 (`claude-haiku-5-5`), strukturierte JSON-Ausgabe nach `OriginClassification`, Ergebnis als JSON im Repo, in der App mit Badge "KI-Einordnung". Eine Live-Variante nur mit Cache pro EAN, Limit pro IP und Ausgabenlimit in der Anthropic Console.
2. Englische Oberfläche
3. Offline-Modus (Service Worker)
4. Ortssuche für unbekannte Produktionsorte (z. B. Nominatim), sobald das Limit von 1 Anfrage pro Sekunde sicher eingehalten werden kann
5. Open Supply Hub für Fabrikstandorte
6. Bahn als angenommenes Transportmittel innerhalb Europas
7. Eigene Domain

## 16. Offene Punkte

- Im PDF von GLEC v3.3 nachsehen: 10 t je Container (S. 182) und ob Tabelle 18 auf S. 114 weitergeht, etwa mit Nordeuropa und Nordamerika oder Mittelmeer.
- Prüfen, ob die Änderung zu den Sorgfaltspflichten (Omnibus IV) im Amtsblatt steht, und dann Abschnitt 9 und die Batteriepass-Seite anpassen. Die übrigen Termine sind am 27.12.2026 geprüft.
- Prüfen, ob die drei Beispielprodukte im Laden erhältlich sind (vor dem Handytest in M5).

## 17. Nächste Stufe: Herkunfts-Check

Die Pakete D (Regeln und Status), E (Oberfläche) und G (CO₂ je Handelsroute) sind gebaut. Es folgt Paket F.

**Warum?** Der Score aus Abschnitt 8 behandelt jede fehlende Herkunft gleich. Eine Stichprobe bei Open Food Facts vom 27.12.2026 zeigt, dass das zu grob ist (je 100 meistgescannte Produkte mit Deutschlandbezug, irgendein Eintrag zur Herkunft vorhanden):

| Gruppe | Herkunft eingetragen | Ist die Angabe Pflicht? |
|---|---|---|
| Olivenöl nativ extra | 50 | ja |
| Honig | 64, viele davon nur "EU" oder "Nicht-EU" | ja |
| Schokolade | 36 | in der Regel nein |
| Kaffee | 13 | in der Regel nein |

### Ergebnis je Produkt

| Status | Bedeutung | Was die App vorschlägt |
|---|---|---|
| Angegeben | mindestens ein Land bekannt | Karte ansehen |
| Nur grob angegeben | nur eine Ländergruppe wie "EU" | erklären, ob das für diese Produktart reicht |
| Nicht lesbar | Eintrag vorhanden, aber keine Regel versteht ihn, etwa ein ganzer Satz auf Italienisch | Originaltext zeigen |
| Pflicht, nicht in der Datenbank | die Regel verlangt die Angabe, der Eintrag fehlt | auf der Packung nachsehen |
| Freiwillig, nicht in der Datenbank | keine Regel verlangt die Angabe | auf der Packung nachsehen, sonst Hersteller fragen |
| Nicht eingeordnet | Produktart unbekannt oder keine geprüfte Regel | Lücke ohne Bewertung zeigen |

"Nicht lesbar" kam am 27.12.2026 mit den Typen dazu. Ohne diesen Status stünde dort "nicht in der Datenbank", obwohl es einen Eintrag gibt. "Freiwillig" vergibt die App nur, wenn eine geprüfte Regel das sagt, sonst gilt "Nicht eingeordnet".

Die App schreibt nie, ein Hersteller verstoße gegen eine Pflicht. Sie kennt nur den Eintrag in der Datenbank.

### Regeltabelle

- Eine Datei `lib/rules/`, je Regel: Produktgruppe (Kategorien von Open Food Facts), verlangte Angabe, zulässige Form, gültig ab, Rechtsquelle, Prüfdatum.
- Die Produktgruppe kommt aus `categories_tags`. Passt keine Regel, gilt "Nicht eingeordnet". Es wird nicht geraten.
- Widersprechen Name, Zutaten oder andere Kategorien der Produktgruppe, gilt ebenfalls keine Regel. Beispiel: Bratöl ist bei Open Food Facts oft als natives Olivenöl eingetragen, enthält aber oft raffiniertes Öl.
- Gemischte und verarbeitete Produkte fallen nicht unter die Regel ihrer Zutat. Honig im Müsli ist kein Honig.
- **Warum eine Tabelle und keine KI?** Jede Aussage zur Pflicht muss nachprüfbar sein und immer gleich ausfallen.

| Startgruppe | Regel | Prüfstand |
|---|---|---|
| Natives Olivenöl und natives Olivenöl extra | Ursprung ist Pflicht. Ein Verweis auf die EU reicht, bei Mischungen auch "Nicht-EU" oder beides. Raffiniertes Olivenöl darf keinen Ursprung nennen (Art. 8 Abs. 2) und fällt nicht unter die Regel. | gebaut, am 27.12.2026 im Wortlaut geprüft: [Art. 8 VO (EU) 2022/2104](https://eur-lex.europa.eu/eli/reg_del/2022/2104/oj/eng) |
| Honig | Ursprungsland ist Pflicht. Bei Mischungen alle Länder absteigend mit Anteil in Prozent, seit 14.06.2026. Was vorher nach den alten Regeln hergestellt und gekennzeichnet wurde, darf bis zum Ende der Bestände verkauft werden, auch mit "EU" oder "Nicht-EU". | gebaut, am 27.12.2026 geprüft: [Art. 1 und 6 Richtlinie (EU) 2024/1438](https://eur-lex.europa.eu/eli/dir/2024/1438/oj) im Wortlaut, [§ 3 und § 6 HonigV](https://www.gesetze-im-internet.de/honigv_2004/BJNR009200004.html) in den maßgeblichen Stellen |
| Eier, frisches Obst und Gemüse, unverarbeitetes Fleisch | Herkunft ist Pflicht, Einzelheiten je Gruppe | sekundär: [Verbraucherzentrale](https://www.verbraucherzentrale.de/wissen/lebensmittel/kennzeichnung-und-inhaltsstoffe/herkunft-von-lebensmitteln-woher-kommen-fleisch-eier-obst-5431), vor dem Bau im Wortlaut prüfen |

**Stichprobe:** `lib/rules/__fixtures__/sample.json` enthält 56 echte Produkte von Open Food Facts, der erwartete Status ist von Hand bestimmt. Die Produktgruppe ließ sich bei 20 von 23 Olivenölen und 22 von 25 Honigen auf Packungsfotos ablesen und stimmte immer. Ob der Eintrag zur Herkunft mit der Packung übereinstimmt, ist damit nicht geprüft. Dafür braucht es 20 echte Packungen je Gruppe.

**Grenze bei Honig:** Open Food Facts speichert Herkunftsländer ohne feste Reihenfolge und meist ohne Anteile. Ob eine Mischung die Anteile nennt, kann die App deshalb nicht sagen.

Offen ist die Regel zur Hauptzutat (Art. 26 Abs. 3 VO (EU) 1169/2011 mit VO (EU) 2018/775): Wirbt eine Packung mit einer Herkunft, kann ein Hinweis zur Hauptzutat nötig sein. Das lässt sich aus den Daten allein nicht erkennen und bleibt vorerst außen vor.

### Folgen für den Score

Abschnitt 8 gilt unverändert. Der Status steht oben, die Punktzahl bleibt als Detail darunter. So muss niemand eine Zahl deuten, um die Antwort zu bekommen. Eine Ländergruppe wie "EU" gibt weiter keine Punkte, steht bei der Lücke aber als "Nur grob angegeben".

### Texte und Beispielprodukte

Die Texte zu jedem Status stehen in `lib/rules/explain.ts`, getrennt von der Darstellung und mit Tests. Die Startseite zeigt je Fall ein Produkt (`EXAMPLE_PRODUCTS` in `lib/config.ts`, Einträge am 27.12.2026 abgerufen):

| Produkt | EAN | Status |
|---|---|---|
| J. D. Gross Zartbitter | 20095291 | Angegeben, keine Regel |
| De Cecco Olivenöl | 8001250220011 | Nur grob angegeben ("EU"), das ist hier zulässig |
| Langnese Wildblütenhonig | 4023300900906 | Pflicht, nicht in der Datenbank |
| Nutella | 3017620422003 | Nicht eingeordnet |

Trägt jemand bei Open Food Facts eine Herkunft nach, ändert sich der Status. Der Text der Honig-Kachel ist deshalb eine Frage.

### Arbeitspakete

| Paket | Umfang | Prüfung |
|---|---|---|
| D Regeln (gebaut) | `lib/rules`, Erkennung der Produktgruppe, Status je Produkt, Tests mit echten Einträgen, neue Felder in `lib/types.ts` (vorher in einem eigenen Pull Request) | 20 echte Packungen je Gruppe stimmen, jede Regel hat eine Quelle im Wortlaut |
| E Oberfläche (gebaut) | Status oben auf der Ergebnisseite, Erklärung der Pflicht mit Quelle, neue Beispielprodukte, Texte der Startseite | verständlich in 10 Sekunden für jemanden ohne Vorwissen |
| F Lücken schließen | Link zum Ergänzen bei Open Food Facts, vorbereitete Anfrage an den Hersteller zum Kopieren, Herkunfts-Sammlung (Abschnitt 18) | keine Konten, Daten der Sammlung nur auf dem Gerät |
| G CO₂ je Handelsroute (gebaut, Abschnitt 7) | `lib/co2`, Faktortabelle, `/methode`, README | jeder Wert mit Fundstelle, Beispielprodukte von Hand nachgerechnet |

D, E und G sind gebaut, F ist als Nächstes dran. Produktpässe folgen, wenn echte Pässe öffentlich abrufbar sind.

**Bekannte Grenze:** Auf Packungsfotos von 31 Produkten ohne Herkunftseintrag war nur einmal das Herkunftsland einer Zutat zu sehen. Die Fotos zeigen meist nur Ausschnitte. Automatisches Auslesen von Fotos lohnt sich deshalb vorerst nicht.

## 18. Motivation und Geschäftsmodell

Entwurf vom 27.12.2026, noch nicht gebaut. Beides soll den Herkunfts-Check stützen und nicht ersetzen.

### Motivation (Gamification)

**Grundsatz:** Belohnt wird Wissen, das dazukommt, nicht das Kaufen oder häufige Scannen.

| Idee | Nutzen | Einordnung |
|---|---|---|
| Herkunfts-Sammlung: eigene Weltkarte, die sich mit jedem gescannten Herkunftsland füllt | nutzt die vorhandene Karte, zeigt den eigenen Einkauf im Überblick | zuerst, in Paket F, gespeichert nur auf dem Gerät |
| Lücke geschlossen: Die App zeigt beim nächsten Scan, dass eine früher fehlende Angabe jetzt vorhanden ist | macht den eigenen Beitrag sichtbar | zuerst, in Paket F |
| Gemeinsames Ziel, zum Beispiel "Herkunft für 100 Olivenöle vervollständigen" | lenkt Beiträge dorthin, wo die Angabe Pflicht ist und auf der Packung stehen muss | danach |
| Punkte und Rangliste | braucht Konten und verleitet zu schnellen, falschen Einträgen | nicht geplant |

Einträge laufen über Open Food Facts mit einem Konto dort. Nur Angaben von der Packung sind erlaubt ([Nutzungsbedingungen](https://world.openfoodfacts.org/terms-of-use)).

### Geschäftsmodell

| Weg | Bewertung |
|---|---|
| Freiwillige Mitgliedschaft mit Zusatzfunktionen, etwa Offline-Modus oder Auswertung der eigenen Sammlung | passt am besten, weil Nutzer zahlen und nicht Hersteller. Vorbild ist [Yuka](https://help.yuka.io/l/en/article/zrgtb8f2ka-yuka-financing). Lohnt sich erst mit vielen Nutzern. |
| Förderung, etwa [Prototype Fund](https://www.prototypefund.de/en/application) | passt zu einem Projekt mit öffentlichem Nutzen. Voraussetzungen vor einer Bewerbung prüfen, darunter eine Open-Source-Lizenz. Das Repo hat bisher keine. |
| Regeltabelle als Schnittstelle für Verbraucherorganisationen oder Medien | möglich, wenn die Regeln geprüft sind und jemand danach fragt |
| Werbung und Kauflinks | nicht geplant. [CodeCheck](https://codecheck-app.com/business-model/) finanziert sich so, für eine neutrale Einordnung ist das ein Interessenkonflikt. |
| Bezahlte Einträge oder Siegel für Hersteller | ausgeschlossen |

**Vor der ersten Einnahme klären:**

- Hosting: Der Hobby-Plan von Vercel erlaubt nur nicht kommerzielle Nutzung.
- Daten: Open Food Facts erlaubt kommerzielle Nutzung mit Quellenangabe. Abgeleitete Datenbanken müssen unter derselben Lizenz (ODbL) geteilt werden. Eigene Zusatzdaten deshalb getrennt halten und die Lizenz vorher genau prüfen.
- GLEC Framework: Die Nutzung ist mit Quellenangabe für nicht kommerzielle Zwecke erlaubt. Für die CO₂-Schätzung wäre dann eine Freigabe oder eine andere Quelle nötig.
- Recht: Impressum, Datenschutzerklärung und Steuer.
