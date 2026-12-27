# Mission

## Welches Problem OpenTrace löst

Wer wissen will, woher ein Lebensmittel kommt, findet auf der Packung oft wenig und kann nicht einschätzen, ob etwas fehlt oder gar nicht dastehen muss. In einer [Befragung für den vzbv](https://www.vzbv.de/pressemitteilungen/aktuelle-studie-unklare-herkunftskennzeichnung-bei-lebensmitteln) (März 2026) fiel es nur 15 % leicht, die Herkunft der Zutaten zu erkennen.

**OpenTrace ist ein Herkunfts-Check für Verbraucher.** Nach dem Scan zeigt die App drei Dinge: was zur Herkunft angegeben ist, was für diese Produktart angegeben sein muss, und was fehlt.

## Für wen

- **Zuerst:** Menschen, die beim Einkauf oder zu Hause wissen wollen, woher ein Produkt kommt.
- **Außerdem:** Fachleute und Interessierte aus Lieferkette und Nachhaltigkeit, die den Aufbau nachvollziehen wollen. OpenTrace bleibt öffentlich und gut erklärt.

## Was OpenTrace anders macht

- **Eine Lücke bekommt einen Grund.** Die App unterscheidet "Pflicht, aber nicht in der Datenbank" von "freiwillig und nicht in der Datenbank".
- **Kein Vorwurf ohne Beleg.** Fehlt eine Angabe in der Datenbank, kann sie trotzdem auf der Packung stehen. Die App bittet dann, dort nachzusehen.
- **Regeln mit Quelle.** Jede Pflicht nennt Rechtsgrundlage und Prüfdatum.
- **Nichts wird erfunden.** Es gilt die Datenregel aus `CLAUDE.md`.

## Warum das in die Zukunft passt

Die EU führt den digitalen Produktpass schrittweise ein, Batterien zuerst (ab 18.02.2027). Auch dort legen Regeln je Produktart und Datum fest, was angegeben sein muss. Dieselbe Logik kann deshalb später Produktpässe prüfen. Der Demo-Batteriepass zeigt das schon heute mit Beispieldaten.

## Ausbaustufen

1. **Grundlage (gebaut):** Scan, Produktdaten von Open Food Facts, Karte, CO₂-Schätzung des Transports, Transparenz-Score, Demo-Batteriepass.
2. **Herkunfts-Check (gebaut für natives Olivenöl und Honig):** Regeln je Produktart, zuerst für wenige Gruppen mit klarer Pflicht. Weitere Gruppen folgen.
3. **Lücken schließen:** Angaben von der Packung bei Open Food Facts ergänzen, vorbereitete Anfrage an den Hersteller. Motivation über den eigenen Fortschritt, siehe SPEC Abschnitt 18.
4. **Produktpässe:** echte Pässe lesen, sobald sie öffentlich abrufbar sind, zuerst Akkus von E-Bikes und Elektroautos.

Einzelheiten in [SPEC.md](SPEC.md) Abschnitt 17.

## Grenzen

- Die App sieht nur, was in der Datenbank steht. Sie stellt keinen Rechtsverstoß fest und ist keine Rechtsberatung.
- Viele Lücken bei verarbeiteten Lebensmitteln lassen sich nicht schließen, weil die Angabe auch auf der Packung fehlt.
- CO₂ nur für den Transport, keine vollständige Lebenszyklusanalyse.

## Vorerst nicht geplant

- Nutzerkonten und eigene Datenbank für Nutzerdaten
- Native App im App Store
- Angebot für Hersteller. Der Hosting-Plan erlaubt nur nicht kommerzielle Nutzung, und Software für Produktpässe gibt es schon viel.

## Geld und Unabhängigkeit

Ziel ist ein vollständiges, nützliches Produkt. Einnahmen sind möglich, aber nicht das Hauptziel (Adrian, 27.12.2026).

- **Scan und Herkunfts-Check bleiben kostenlos.**
- **Kein Geld von Herstellern oder Händlern, deren Produkte die App einordnet.** Sonst ist die Einordnung nicht glaubwürdig.
- **Keine Werbung und kein Verkauf von Nutzerdaten.**
- Mögliche Wege stehen in [SPEC.md](SPEC.md) Abschnitt 18.

## Woran wir Erfolg messen

- Für jede unterstützte Produktgruppe stimmt die Einordnung bei einer Stichprobe von 20 echten Packungen.
- Jemand ohne Vorwissen versteht nach dem Scan in 10 Sekunden, was angegeben ist und was fehlt.
- Adrian kann Datenfluss und Regeln in zwei Minuten erklären.
