# Paket C: Demo-Batteriepass (`feat/batterypass`)

## Ziel

Ein Beispiel-Batteriepass nach dem Battery-Pass-Datenmodell 3.0.0 für eine E-Auto-Batterie, erreichbar über GS1 Digital Link und QR-Code. Er trennt "Pflicht ab 18.02.2027" von "Kommt später" und zeigt, wie viel ein Produktpass offenlegt, im Vergleich zu einem Lebensmittel bei Open Food Facts.

## Liefert

- `data/batterypass-demo.json` nach SPEC Abschnitt 9, mit den Teilen `mandatory`, `later` und `voluntary`.
- Schemadatei `EV_3.0.0.json` unter `data/schema/batterypass-3.0.0/`, dazu eine kurze Quellendatei mit URL, Commit, Lizenz und Abrufdatum.
- `parseDigitalLink(url: string): { gtin: string; serial?: string } | null` in `lib/gs1/digitalLink.ts`. Erkennt Pfade mit `/01/{gtin}` und optional `/21/{serial}`, auch mit fremder Domain. GTIN mit Prüfziffer validieren.
- `batteryPassToSupplyChain(pass): SupplyChain` in `lib/batterypass/`. Alle Stationen und Werte mit `source: "example"`, `dataset: "batterypass-demo"`. Rohstoffstationen mit `disclosure: "voluntary"`. `unparsed` ist leer. Eigene Score-Checkliste nur aus Pflichtangaben (`mandatory`), gleiche Struktur wie `TransparencyScore`.
- Route `/01/[gtin]/21/[serial]`: lädt den Pass für GTIN `09506000134352` und Seriennummer `DEMO0001`, sonst 404. Vorerst einfache Darstellung (Banner "Beispieldaten", Kopf, Bereich "Pflicht ab 18.02.2027", Bereich "Kommt später", Rohstoffherkunft als freiwillige Beispielangabe, Score). Paket B setzt später die Bausteine aus `components/` ein, Stelle mit `// TODO(merge B)` markieren.
- `public/batterypass-demo-qr.png` mit der URL `https://opentrace-scan.vercel.app/01/09506000134352/21/DEMO0001`, erzeugt durch ein Skript in `scripts/`.
- Vitest-Tests für Parser und Mapping, dazu ein Test, der `mandatory` gegen das JSON-Schema prüft.

## Dateien

`data/batterypass-demo.json`, `data/schema/**`, `lib/gs1/*`, `lib/batterypass/*`, `app/01/**`, `scripts/*`, `public/batterypass-demo-qr.png`, Testdateien `lib/**/*.test.ts`.

## Vorgaben

- **Datenmodell:** Feldnamen wie im Repository [BatteryPassDataModel](https://git.gefeg.com/bp/BatteryPassDataModel) 3.0.0. Datei `JSONSchemaFiles/v3.0.0/EV_3.0.0.json`, Commit `7eca232baa59378946c6615aa540057ab7063754`. 3.0.0 ist laut README noch in Arbeit, deshalb bei diesem Commit bleiben. `mandatory` muss alle Felder aus `required` enthalten, sonst schlägt die Schemaprüfung fehl. Ein eigenes Feld für das Herkunftsland der Rohstoffe gibt es nicht. `manufacturingCountry` nutzt drei Buchstaben (ISO alpha-3), `Station.country` zwei, das Mapping rechnet um.
- **CO₂:** Der CO₂-Fußabdruck im Pass gilt für die Batterie und steht nur im Bereich "Kommt später". Er wird nicht mit der Transportschätzung (`co2eTotal`) vermischt.
- **Abschnitte:** `lib/co2` gehört Paket A, das parallel entsteht. C baut zunächst nur Stationen und lässt `legs` leer und `co2eTotal` weg, markiert mit `// TODO(merge A)`. Nach dem Merge von A nutzt C dessen Funktionen für die Abschnitte.
- **Beispieldaten:** plausibel, aber erkennbar fiktiv. Fiktiver Hersteller, kein echtes Unternehmen, keine echte Fabrikadresse. Rohstoffherkunft als Länder. Ganze Seite trägt sichtbar "Beispieldaten".
- **Rechtlicher Kontext:** Satz zur Pflicht ab 18.02.2027 für EV-, LMT- und Industriebatterien über 2 kWh, mit Link auf Art. 77 VO (EU) 2023/1542. Termin mit `// TODO(M5): re-check date before launch` markieren. Bei "Kommt später" nur für die Sorgfaltspflichten ein Datum nennen (18.08.2027).
- **Abhängigkeiten:** `qrcode` für das Skript und `ajv` für die Schemaprüfung, beide als devDependency. Nichts weiter ohne Rückfrage.
- **Lizenz:** "BatteryPass-Ready Consortium, CC BY 4.0" mit Link auf das Repository auf der Seite nennen.

## Fertig, wenn

- `/01/09506000134352/21/DEMO0001` zeigt den Pass mit Banner "Beispieldaten" und beiden Bereichen in der Vorschau.
- QR-Code mit dem Handy gescannt (Kamera-App) öffnet diese Seite.
- Alle Checks grün, Branch gepusht.
