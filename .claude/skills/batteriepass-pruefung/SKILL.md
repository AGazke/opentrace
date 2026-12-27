---
name: batteriepass-pruefung
description: Prüfanleitung für den Demo-Batteriepass von OpenTrace. Nutzen, wenn der Batteriepass, seine Seite, sein QR-Code oder seine Aussagen zu Recht und Terminen kontrolliert werden sollen.
---

# Batteriepass prüfen

Ein Batteriepass ist ein digitaler Steckbrief für eine einzelne Batterie. Man öffnet ihn über einen QR-Code. Die EU schreibt ihn für bestimmte Batterien vor. OpenTrace zeigt einen erfundenen Pass als Beispiel. Er darf erfundene Werte enthalten, aber keine falschen Aussagen über Regeln, Termine oder die Bedeutung eines Feldes.

## Was geprüft wird

| Datei | Inhalt |
|---|---|
| `data/batterypass-demo.json` | der Pass: `mandatory`, `later`, `voluntary` |
| `data/schema/batterypass-3.0.0/` | Kopie des offiziellen Schemas mit Quellenangabe |
| `lib/batterypass/`, `lib/gs1/` | Beschriftungen, Score, Transportwege, Lesen der Adresse |
| `app/01/[gtin]/21/[serial]/page.tsx` | die Seite |
| `public/batterypass-demo-qr.png` | der QR-Code |

Maßstab im Repository: `docs/SPEC.md`, vor allem die Abschnitte 7 bis 10, und die Datenregel in `CLAUDE.md`. Auch die Spezifikation kann falsch sein. Widerspricht sie einer EU-Quelle, ist das ein Befund.

## Quellen, die beste zuerst

1. Verordnung (EU) 2023/1542, Artikel 77 und Anhang XIII, geänderte Fassung: <https://eur-lex.europa.eu/eli/reg/2023/1542/oj>
2. Batterieseite der EU-Kommission: <https://single-market-economy.ec.europa.eu/single-market/digital-product-passport/batteries_en>. Dort ist das PDF "Digital Batteries Passport, data point by category" verlinkt. Es nennt je Angabe, ob sie Pflicht ist, wer sie sehen darf und ab wann sie gilt. Version und Datum notieren.
3. Datenmodell: <https://git.gefeg.com/bp/BatteryPassDataModel>, README und Änderungsprotokoll zu 3.0.0
4. Fachartikel und Blogs: nur als Hinweis, nie als alleiniger Beleg. Im Bericht "sekundär" dazuschreiben.

EUR-Lex liefert bei automatischem Abruf manchmal eine leere Seite oder nur das Inhaltsverzeichnis des Amtsblatts. Dann zuerst die konsolidierte Fassung direkt laden (`curl -L "https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A02023R1542-20261111"`, das Datum am Ende ist der Stand). Klappt das nicht, gilt der Wortlaut als "nicht prüfbar", auch wenn Quelle 2 den Termin bestätigt.

## Ablauf

1. **Stand festhalten.** Commit notieren. `npm ci`, dann `npm run typecheck`, `npm run lint`, `npm test` und `npm run build`.
2. **Rechenprüfung.** `node .claude/skills/batteriepass-pruefung/scripts/check-pass.mjs <Ordner>`. Das Skript nutzt keinen Code des Projekts. `FAIL` ist ein Befund, `INFO` musst du selbst beurteilen.
3. **Schema-Kopie.** Datei im angegebenen Commit bei der Quelle laden und mit der Kopie vergleichen.
4. **Bedeutung der Felder.** Jede deutsche Beschriftung in `display.ts` mit der Bedeutung in Quelle 2 und 3 vergleichen. Ein Wert kann zum Schema passen und trotzdem falsch beschriftet sein. Ähnliche Feldnamen einzeln nachschlagen. Lässt sich die Bedeutung nicht belegen, ist das ein Befund.
5. **Pflicht, später, freiwillig.** Steht jede Angabe im richtigen Teil? Jedes genannte Datum einzeln gegen Quelle 1 oder 2 prüfen. Unterscheide den Termin, ab dem eine Pflicht für Unternehmen gilt, von dem Termin, ab dem die Angabe im Pass stehen muss.
6. **Plausibilität.** Passen Werte zu einer Batterie für Elektroautos und zueinander? Passen Herstellungsdatum, Nutzungsdauer und Terminaussagen zusammen?
7. **CO₂ und Score.** Mindestens einen Abschnitt von Hand nachrechnen. CO₂-Fußabdruck der Batterie und Transportschätzung dürfen nicht vermischt sein. Schätzungen, Annahmen und Untergrenzen müssen so heißen. Der Score darf nur zählen, was die Spezifikation erlaubt.
8. **Seite ansehen.** `npx next start` und die Seite in Handybreite (390 px) als Bild und als Text lesen, aufklappbare Teile geöffnet. Hinweis "Beispieldaten" immer sichtbar? Kein echter Hersteller? Falsche Seriennummer ergibt Status 404?
9. **QR-Code.** Bild maschinell lesen oder neu erzeugen und vergleichen. Die Adresse muss genau zur Seite führen. Ob sie im Internet erreichbar ist, getrennt prüfen.
10. **Verständlichkeit.** Lies die Seite wie jemand, der das Wort Batteriepass noch nie gehört hat. Wird erklärt, was das ist? Welche Begriffe bleiben unerklärt?

## Schweregrade

- **Blockiert:** falsche Aussage zu Recht, Termin oder Bedeutung, erfundene Angabe ohne Kennzeichnung, QR-Code oder Seite defekt. Erst beheben, dann mergen.
- **Sollte:** irreführend oder schwer verständlich, aber nicht falsch.
- **Kann:** Verbesserung ohne Risiko.

Sind sich zwei belastbare Quellen uneins, beide nennen und nicht selbst entscheiden.

## Bericht

```
# Prüfbericht Batteriepass
Geprüfter Stand: <Commit>, <Datum>

## Kurz gesagt
<Mergen: ja / erst nach Korrektur / nein. Zwei bis vier Sätze ohne Fachwörter.>

## Befunde
### 1. [Blockiert|Sollte|Kann] <Titel in Alltagssprache>
Was ist falsch: ...
Warum ist das wichtig: ...
Beleg: <Datei:Zeile und Quelle mit Link und Stand>
Vorschlag: ...

## Geprüft und in Ordnung
<eine Zeile je Punkt, mit dem, was dafür getan wurde>

## Nicht prüfbar
<Punkt, Grund, wer es wie nachholen kann>
```

Gibt es keine Befunde, steht das so da. Keine Befunde erfinden, um gründlich zu wirken.
