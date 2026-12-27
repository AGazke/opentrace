# Paket B: Oberfläche (`feat/ui`)

## Ziel

Alle Seiten und Bausteine, die eine `SupplyChain` (siehe `lib/types.ts`) darstellen, dazu Scanner, Startseite, Methodenseite und PWA-Manifest.

**Start erst, wenn A und C auf `main` sind.** So entfallen Testdaten und spätere Umbauten.

## Liefert

- Startseite `/` nach SPEC Abschnitt 3: Kamera-Scan, EAN-Eingabe, vier Beispielkacheln aus `EXAMPLE_PRODUCTS` in `lib/config.ts`, Button "Beispiel-Batteriepass ansehen" auf `/01/09506000134352/21/DEMO0001`.
- Scanner mit `barcode-detector`: EAN-8 und EAN-13 leiten auf `/p/[ean]`. QR-Codes: URL an `parseDigitalLink` aus Paket C übergeben.
- Ergebnisseite `/p/[ean]`: Produktkopf, Karte, Abschnittsliste, Score-Baustein, Quellen- und Lizenzblock (SPEC Abschnitt 3 und 10). Standortabfrage nach SPEC Abschnitt 3.4, Standort auf 0,1° runden, nicht speichern, nicht an den eigenen Server senden. Bei der Abfrage nennen, dass der Kartendienst den ungefähren Ausschnitt erfährt (SPEC Abschnitt 11).
- Wiederverwendbare Bausteine in `components/`: `SupplyChainMap`, `LegList`, `Co2Total`, `ScoreCard`, `ProvenanceBadge`, `SourcesBlock`. Sie bekommen nur eine `SupplyChain` als Eingabe, damit sie auch auf der Batteriepass-Seite funktionieren. B setzt sie dort an den Stellen `// TODO(merge B)` ein.
- Methodenseite `/methode` nach SPEC Abschnitt 3.5. Faktortabelle aus `lib/co2/factors.ts`.
- `app/manifest.ts` mit Icons, Sicherheits-Header in `next.config.ts` (SPEC Abschnitt 11). CSP so, dass OpenFreeMap, die eigene API-Route, die OFF-Produktbilder, WASM und der Worker der Karte funktionieren.

## Dateien

`app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/p/**`, `app/methode/**`, `app/manifest.ts`, `app/icon*`, `components/**`, `app/01/**` (nur Bausteine einsetzen), `public/icons/**`, `public/*.wasm`, `next.config.ts`.

## Vorgaben

- **Abhängigkeiten:** `maplibre-gl`, `barcode-detector`. Nichts weiter ohne Rückfrage.
- **Scanner:** `barcode-detector` lädt seine WASM-Datei standardmäßig von jsDelivr. Die Datei stattdessen in `public/` ablegen und von dort laden, passend zur installierten Paketversion.
- **Karte:** MapLibre 6 (nur noch als ES-Modul) mit OpenFreeMap-Style (`https://tiles.openfreemap.org/styles/liberty`), OSM-Attribution sichtbar. Stationen ohne `coords` erscheinen nur in der Liste, mit Hinweis "Ort unbekannt". Bei `precision: "country"` und `"region"` steht dabei, dass der Punkt nur den Mittelpunkt zeigt.
- **CO₂-Gesamtwert:** Spanne, Einzelwert und "Untergrenze" nach SPEC Abschnitt 7 darstellen. Fehlt `co2eTotal`, den Grund nennen, keine Null zeigen.
- **Nicht ausgewertet:** Einträge aus `unparsed` im Originaltext zeigen, bei der passenden Lücke nach SPEC Abschnitt 8.
- **Badges:** genau die fünf aus SPEC Abschnitt 10. Jede CO₂-Zahl mit "Schätzung" und Link auf `/methode`, auf zwei signifikante Stellen gerundet.
- **Lücken:** jede `Gap` einzeln mit Bezeichnung und fehlenden Punkten. Hinweis zum Score aus SPEC Abschnitt 8 wörtlich sinngemäß übernehmen.
- **Mobil zuerst:** iOS Safari und Android Chrome, Kamera nur nach Klick starten, Fallback auf Eingabe, wenn keine Kamera erlaubt ist.
- **Anbindung an A:** Die Seite ruft `/api/product/[ean]` und `buildSupplyChain` auf.

## Fertig, wenn

- Vorschau-URL zeigt Startseite, Ergebnisse der vier Beispielprodukte mit Karte, Spanne, Score und Lücken, Methodenseite und Batteriepass mit den gemeinsamen Bausteinen.
- Scan einer EAN mit dem Handy führt auf `/p/[ean]`.
- Alle Checks grün, Branch gepusht.
