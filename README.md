# KlausurDrill – Altklausuren auswerten und gezielt üben (Prototyp)

KlausurDrill: Eigene Altklausuren als PDF lokal im Browser auswerten, wiederkehrende Themen und Fragen erkennen und mit Active-Recall-Drills, Prüfungssimulation und Schwachstellen-Modus gezielt üben. Ohne Upload, ohne KI.

> **Hinweis:** Prototyp. Unabhängiges Projekt, kein offizielles Angebot einer Hochschule. Alle Seiten sind per `noindex` von Suchmaschinen ausgeschlossen, solange Impressum und Datenschutz Entwürfe sind.

**Live:** https://www.chouifi.com/klausurdrill/ · **App:** [app.html](https://www.chouifi.com/klausurdrill/app.html) · **Demo-Checkout:** [checkout.html](https://www.chouifi.com/klausurdrill/checkout.html)

## Funktionen

- **PDFs lokal auslesen** – Mehrere Altklausuren per Drag & Drop. Der Text wird direkt im Browser gelesen (pdf.js) – nichts wird hochgeladen.
- **Häufigkeit auf einen Blick** – Themen-Häufigkeit, z. B. „Break-even-Point – in 3 von 3 Klausuren“ (fiktives Beispiel). Ähnliche Fragen aus verschiedenen Klausuren werden zusammengefasst.
- **Active-Recall-Drill** – Frage lesen, Antwort formulieren, aufdecken, ehrlich bewerten: Gewusst / Unsicher / Nicht gewusst.
- **Schwachstellen-Modus** – Nur die Fragen wiederholen, die noch nicht sitzen – häufige Themen zuerst.
- **Prüfungssimulation** – Die häufigsten Fragen mit Timer, danach Selbstbewertung mit deiner Musterlösung. Keine KI-Bewertung.
- **Spickzettel-Export** – Druckbare Zusammenfassung nach Themen mit deinen Stichpunkten – als PDF speichern.

## Preise (geplant)

| Tarif | Preis | Enthalten |
|---|---|---|
| **Free** | 0 € kostenlos | 1 Modul (bis zu 3 PDFs) · Vollständiger Häufigkeits-Report · 10 Drill-Fragen |
| **Semester-Pass** | 7,90 € einmalig (4 Monate) | Bis zu 10 Module · Unbegrenzte Drills & Simulationen · Schwachstellen-Modus · Spickzettel-Export · Kein Abo |
| **Lerngruppen-Pack** | 24 € einmalig (4 Plätze) | 4 × Semester-Pass · 6 € pro Person · Kein Abo |

> Der Checkout (`checkout.html`) ist ein **klar gekennzeichneter Demo-Checkout**: Tarifauswahl + Demo-Erfolgsseite, **keine echte Zahlung, keine Karten- oder Personendatenfelder**. Der gewählte Demo-Tarif wird nur im localStorage gespeichert. In der Demo sind alle Funktionen freigeschaltet; mit „(geplant)“ markierte Punkte sind noch nicht umgesetzt.

## Nutzung

1. **Altklausuren reinziehen** – Eigene PDFs auswählen oder Text einfügen.
2. **Häufigkeit prüfen** – Sehen, welche Themen immer wieder drankommen.
3. **Drillen** – Häufige Fragen aktiv üben und Schwachstellen wiederholen.

## So funktioniert die Auswertung (ohne KI)

- **PDF lesen:** lokal im Browser mit pdf.js – Dateien werden nicht hochgeladen. Gescannte PDFs ohne Textebene → Text manuell einfügen.
- **Fragen erkennen:** Marker wie „Aufgabe 1“, „Frage 2:“, „3.“ / „3)“; Punkteangaben („(10 Punkte)“) werden übernommen. Fallback: Absätze. Alles ist editierbar.
- **Themen & Häufigkeit:** Fachbegriffe (ohne Stoppwörter/Operatoren wie „erläutern“) werden normalisiert; Thema = häufigster Begriff einer Frage (manuell überschreibbar). Angezeigt wird, in wie vielen Klausuren ein Thema vorkommt.
- **Wiederkehrende Fragen:** Fragen aus verschiedenen Klausuren werden zusammengefasst, wenn sie sich stark ähneln (Jaccard ≥ 0,45) oder einen markanten Begriff teilen (in ≥ 2 Klausuren, aber in ≤ 30 % aller Fragen).
- **Drill:** Gewusst / Unsicher / Nicht gewusst → Sicherheitsstufe 0–3; Schwachstelle = Stufe < 2. Reihenfolge: häufige Fragen zuerst.
- **Simulation:** häufigste Fragen (eine pro Cluster) mit Timer, danach Selbstbewertung 0 / ½ / 1 mit eigener Musterlösung.

## Free-Tarif

Laut Preisplan: 1 Modul, bis zu 3 PDFs, vollständiger Häufigkeits-Report, 10 Drill-Fragen. Im Prototyp sind alle Funktionen freigeschaltet.

## Drittanbieter

`vendor/pdfjs/` enthält **pdf.js v4.10.38** (Mozilla, Apache License 2.0, siehe `vendor/pdfjs/LICENSE`). Der Vorbehalt „Alle Rechte vorbehalten“ gilt nur für den eigenen Code und die Inhalte von KlausurDrill.


## Screenshots

![checkout](docs/checkout.png)
![drill](docs/drill.png)
![frequency](docs/frequency.png)
![landing](docs/landing.png)
![mobile](docs/mobile.png)
![mock](docs/mock.png)

## Technik

- Vanilla HTML/CSS/JS, keine Abhängigkeiten, kein Build-Schritt, kein Backend
- Daten ausschließlich im `localStorage` des Browsers (JSON-Backup/Export möglich)
- Mobil-optimiert, Tastaturbedienung, sichtbarer Fokus, ARIA-Labels, Skip-Link
- Deutsche Oberfläche

| Datei | Zweck |
|---|---|
| `index.html` | Landingpage (Hero, Funktionen, Preise, FAQ) |
| `app.html`, `app.js` | Die App |
| `logic.js` | Reine Rechen-/Bewertungslogik (Browser + Node) |
| `checkout.html` | Demo-Checkout |
| `impressum.html`, `datenschutz.html` | Rechtliche Seiten – **ENTWURF** mit Platzhaltern |
| `tests/logic.test.js` | Unit-Tests der Logik |

### Lokal starten & testen

```bash
python3 -m http.server 8000
```

```bash
node tests/logic.test.js
```

## Rechtliches

- Impressum: `impressum.html` – **ENTWURF**, Platzhalter müssen vor Veröffentlichung ausgefüllt werden
- Datenschutz: `datenschutz.html` – **ENTWURF**, vor Veröffentlichung prüfen lassen
- Alle Beispieldaten sind fiktiv. Es gibt keine echten Kund:innen, Bewertungen oder Ergebnisse.

## Lizenz

© 2026 AC-MAD. **Alle Rechte vorbehalten.** Siehe [LICENSE](LICENSE). Der Quellcode ist einsehbar, aber nicht zur Nutzung, Vervielfältigung oder Weiterverbreitung freigegeben.
