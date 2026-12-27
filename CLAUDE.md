# OpenTrace (CLAUDE.md)

Herkunfts-Check für Verbraucher: ein Produkt mit dem Handy scannen und sehen, was zur Herkunft angegeben ist, was angegeben sein muss und was fehlt. Dazu die Lieferkette auf einer Karte mit geschätztem CO₂ des Transports. Die Einordnung nach Pflicht ist für natives Olivenöl und Honig in `lib/rules` gebaut, in der Oberfläche aber noch nicht sichtbar (SPEC Abschnitt 17). Gebaut von Adrian Gazke (M.Sc. Technisch orientierte BWL, Schwerpunkt SCM und KI-Agenten) als eigenes Produkt mit öffentlichem Code.

@docs/MISSION.md

## Rolle von Claude

- Du sprichst Deutsch mit Adrian. Code, Commits und Code-Kommentare auf Englisch.
- Adrian muss jede Architekturentscheidung im Interview erklären können. Erkläre Entscheidungen kurz, wähle die einfachere Lösung, wenn zwei gleich gut sind.
- Arbeite in kleinen Schritten: bauen, laufen lassen, prüfen, committen. Keine großen Sprünge ohne laufenden Zwischenstand.

## Datenregel (wichtigste Regel)

- **Nur echte Daten oder klar markierte Beispieldaten.** Nie Herkunft, Fabriken, Zertifikate oder CO₂-Werte erfinden und als echt darstellen.
- Schätzungen (zum Beispiel CO₂ aus Distanz und Transportmittel) sind in der Oberfläche als Schätzung gekennzeichnet, mit Methode und Quelle der Faktoren.
- Fehlende Angaben werden als Lücke gezeigt, nicht aufgefüllt. Die Lücken sind Teil der Aussage.
- Aussagen zu Pflichtangaben nur mit Rechtsquelle und Prüfdatum. Eine Lücke in der Datenbank ist kein Beleg für einen Verstoß des Herstellers, die Texte dürfen das nie nahelegen.
- Demo-Produktpässe (etwa nach dem Battery-Pass-Datenmodell) tragen sichtbar das Label "Beispieldaten".

## Technik

Verbindlich festgelegt in [docs/SPEC.md](docs/SPEC.md) (Projektname OpenTrace, URL opentrace-scan.vercel.app). Kurzfassung:

- Next.js (App Router, TypeScript) + Tailwind als installierbare Web-App (PWA), Hosting auf Vercel
- Scannen im Browser mit `barcode-detector` (EAN und QR mit GS1 Digital Link)
- Karte: eigenes Canvas mit Natural Earth (kein Kartendienst), Orte über statische Länder- und Ortstabelle (keine Ortssuche)
- Datenquellen: Open Food Facts API, GS1 Digital Link, Battery-Pass-Datenmodell 3.0.0
- Schnittstelle für alle Agenten: `lib/types.ts` nach SPEC.md Abschnitt 5
- Claude API (KI-Einordnung) ist noch nicht eingebaut, siehe SPEC.md Backlog. Ergebnis immer als "KI-Einordnung" markieren.
- Keine API-Schlüssel ins Repo. Schlüssel nur in `.env.local`, die in `.gitignore` steht.

## Arbeiten mit Threads

- Ein Thread im Claude Project bearbeitet genau ein Arbeitspaket auf einem eigenen Branch und liefert einen Pull Request. Nie zwei Threads auf demselben Branch.
- Jedes Paket ist klar abgegrenzt und baut gegen die Schnittstelle aus SPEC.md. Ablauf und Regeln: [docs/agents/README.md](docs/agents/README.md).
- GitHub Actions prüft jeden Pull Request mit typecheck, lint, test und build. Gemergt wird nur mit grünen Prüfungen, und nur von Adrian.

## Stil

- Texte in der App: klar und sachlich, keine Gedankenstriche (em-dashes), keine Werbefloskeln.
