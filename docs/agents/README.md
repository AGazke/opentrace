# Arbeitspakete für parallele Threads

Grundlage: [SPEC.md](../SPEC.md) Abschnitt 12. Jeder Thread bearbeitet genau ein Paket auf einem eigenen Branch und liefert einen Pull Request.

**Stand 27.12.2026:** Alle drei Pakete sind gemergt. Die Briefings zeigen den Auftrag von damals. Bei Widersprüchen gilt SPEC.md.

| Paket | Briefing |
|---|---|
| A Datenschicht | [A-data.md](A-data.md) |
| B Oberfläche | [B-ui.md](B-ui.md) |
| C Demo-Batteriepass | [C-batterypass.md](C-batterypass.md) |

## Regeln für alle Pakete

- `CLAUDE.md` und `docs/SPEC.md` zuerst lesen. Die Datenregel gilt ohne Ausnahme.
- `lib/types.ts` und `lib/config.ts` nicht ändern. Änderungswünsche als Notiz an Adrian, Änderung nur in einem eigenen Pull Request, nicht im Paket.
- Nur Dateien im eigenen Umfang anlegen oder ändern (siehe Briefing, Abschnitt "Dateien").
- Code, Kommentare und Commits auf Englisch. Texte in der App auf Deutsch, sachlich, ohne Gedankenstriche.
- Kleine Commits. Vor jedem Commit: `npm run typecheck && npm run lint && npm test && npm run build`.
- Branch vom aktuellen `main` anlegen. Den Namen legt der Thread fest, in der Cloud beginnt er mit `claude/`.
- Branch pushen und einen Pull Request nach `main` öffnen. GitHub Actions führt dort dieselben vier Prüfungen aus (`.github/workflows/ci.yml`), Vercel baut eine Vorschau-URL. Nicht selbst nach `main` mergen, das macht Adrian.
- Neue Abhängigkeiten nur, wenn das Briefing sie nennt. Keine API-Schlüssel, keine kostenpflichtigen Dienste.
- Next.js 16 weicht von älteren Versionen ab: vor neuem Next-Code die passende Seite in `node_modules/next/dist/docs/` lesen (siehe `AGENTS.md`).

## Reihenfolge

1. A und C parallel bauen.
2. A mergen, dann C auf den neuen Stand bringen, fertigstellen und mergen.
3. Erst danach B starten.

Konflikte in `package-lock.json` werden mit `npm install` neu erzeugt. Nach jedem Merge prüfen, ob die Checks auf `main` grün sind und die Live-Seite lädt.
