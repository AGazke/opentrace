# Paket A: Datenschicht (`feat/data`)

## Ziel

Aus einer EAN eine `SupplyChain` (siehe `lib/types.ts`) bauen: Produktdaten von Open Food Facts holen, Stationen bilden, Abschnitte mit CO₂-Schätzung berechnen, Transparenz-Score bestimmen. Reine Logik, keine Oberfläche.

## Liefert

- `GET /api/product/[ean]`: Proxy zu Open Food Facts, gibt `OffProduct` zurück (SPEC Abschnitt 4 und 11).
- Ortsbestimmung ohne Netz: Ländertabelle und kleine Ortstabelle (SPEC Abschnitt 6). Keine Ortssuche, kein `/api/geocode`.
- `buildSupplyChain(product: OffProduct, sale: SaleLocation): SupplyChain` in `lib/chain`, synchron und ohne Netzzugriff. `SaleLocation` legt Paket A fest (Koordinaten plus `precision: "user" | "default"`). Für den Standardort `DEFAULT_SALE_LOCATION` aus `lib/config.ts` verwenden.
- Vitest-Tests für alle Module.

## Dateien

`lib/off/*`, `lib/geo/*`, `lib/chain/*`, `lib/co2/*`, `lib/score/*`, `app/api/product/[ean]/route.ts`, Testdateien `lib/**/*.test.ts`, Test-Fixtures unter `lib/**/__fixtures__/`.

## Vorgaben

- **OFF-Abfrage:** `https://world.openfoodfacts.org/api/v3.6/product/{ean}.json?fields=...` nur mit den Feldern, die Kette und Score brauchen (SPEC Abschnitt 6 und 8, dazu `product_name`, `quantity`, `product_quantity_unit`). v3.6 liefert `manufacturing_places_tags` und `emb_codes_tags` als Listen, die Felder ohne `_tags` fehlen. Erfolg steht in `status` und `result.id` (`product_found`). User-Agent `USER_AGENT` aus `lib/config.ts`. Nicht gefunden ergibt 404 mit klarer Fehlermeldung.
- **Cache:** erfolgreiche Antworten mit `Cache-Control: public, max-age=0, s-maxage=86400` für das Vercel-CDN, Fehler mit `no-store`. Nicht auf den Next.js Data Cache verlassen.
- **Eingaben prüfen:** EAN nur Ziffern, 8 bis 14 Stellen. Sonst 400.
- **Ortstabelle:** `lib/geo/places.ts` mit Peine, Département Gers, Parma und Vallée du Sambirano, Land und Koordinaten mit Quelle. Nicht mehr Orte aufnehmen.
- **Ländertabelle:** `lib/geo/countries.ts`, ISO alpha-2, Name auf Deutsch, Mittelpunkt `[lon, lat]`, Kontinent. Mapping der OFF-Tags (`en:spain`) auf ISO. Quelle der Mittelpunkte im Dateikopf nennen. Mindestens alle EU-Länder und die häufigen Herkunftsländer für Lebensmittel.
- **Ländernamen:** Namensliste in mehreren Sprachen mit `Intl.DisplayNames` erzeugen, kein Zusatzpaket.
- **Datenprüfung:** genau nach SPEC Abschnitt 6, einmal umgesetzt und von Kette und Score gemeinsam genutzt. Platzhalter, Ländergruppen und falsche Codes zählen nicht.
- **Kettenbildung:** genau nach SPEC Abschnitt 6. Keine Linie erfinden, wenn die Verarbeitung fehlt. Unverstandene Texte im Original in `unparsed` ablegen.
- **CO₂:** genau nach SPEC Abschnitt 7. Kein Umwegfaktor. Gesamtwert als `Co2Range` über die Wege der einzelnen Herkunftsländer, nie als Summe aller Abschnitte. Schiffsabschnitte mit `lowerBound: true`.
- **Faktoren:** die zwei Werte aus SPEC Abschnitt 7 in `lib/co2/factors.ts` mit Wert, Einheit, Quelle, Version und Seite. Adrian bestätigt sie in M3. Bis dahin jeden mit `// TODO(M3): verify against GLEC v3.3 PDF` und der Seite markieren. Keine Zahl als geprüft ausgeben, die nicht geprüft ist.
- **Score:** genau nach SPEC Abschnitt 8, Gewichte in einer Tabelle, nicht im Code verstreut.
- **Tests:** alle vier Produkte aus `EXAMPLE_PRODUCTS` als gespeicherte OFF-Antworten, dazu Alpro Coconut (5411188116592, laut Abruf vom 26.12.2026 Indonesien, Philippinen und Sri Lanka) für mehrere Herkunftsländer. Fixtures echt von OFF holen und mit Abrufdatum speichern, nichts erfinden. Weicht ein Produkt von der Tabelle in SPEC Abschnitt 14 ab, Adrian melden statt anpassen.
- **Pflichtfälle in den Tests:**
  - Rechenbeispiel aus SPEC Abschnitt 7 ergibt 3 bis 7 g, nicht 13 g
  - Handrechnung für einen CO₂-Abschnitt
  - kein Gesamtwert bei unbekannter Menge, Menge in Milliliter, nicht erkanntem Herkunftseintrag oder fehlender Verarbeitung
  - `en:madagascar` mit `fr:Vallée du Sambirano` ergibt eine Station und einen Gesamtwert
  - FSC-Code (`fsc-c021442`), `en:unspecified` und `en:european-union` geben keine Punkte
  - unbekannter Ort mit Land steht auf Länderebene, ohne Land entsteht keine Station

## Fertig, wenn

- `curl localhost:3000/api/product/3017620422003` liefert normalisierte Daten.
- `buildSupplyChain` für die Fixtures liefert Stationen, Abschnitte, Spanne und Score passend zu SPEC.
- Alle Checks grün, Branch gepusht.
