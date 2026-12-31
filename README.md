# Funkstille

80er-Mystery-Abenteuer im Browser. Deichhaven, Sommer 1987: Jonas ist nach der Sturmnacht
verschwunden. Seine Schwester Mia und ihre Freunde hören seine Stimme im Funkgerät – sie kommt aus
dem „Drüben“, einer leeren Version der Stadt, die sich nur bei Ebbe im Watt öffnet.

Eigene Geschichte, eigene Welt. Modelle aus dem Repo `3d-lab` (siehe `PLAN.md`).

![Marktplatz](docs/screens/03-markt.png)

| Pfahlkreis bei Ebbe | Im Drüben |
| --- | --- |
| ![Pfahlkreis](docs/screens/04-pfahlkreis.png) | ![Drüben](docs/screens/05-drueben.png) |

## Starten

```sh
npm install
npm run dev        # Entwicklung
npm run build      # statische Seite nach dist/
npm test           # spielt alle 5 Kapitel automatisch durch (nach dem Build)
```

`npm test` braucht Playwright mit Chromium. Ist es global installiert:
`PLAYWRIGHT=$(npm root -g)/playwright npm test`.

Deploy: Der Workflow `.github/workflows/pages.yml` baut bei jedem Push auf `main` und
veröffentlicht `dist/` auf GitHub Pages (in den Repo-Einstellungen unter *Pages* die Quelle
„GitHub Actions“ wählen).

## Steuerung

| | Touch | Tastatur |
| --- | --- | --- |
| Laufen / Fahren | Daumen links (Knüppel) | WASD oder Pfeile |
| Aktion | großer Knopf rechts | E |
| Rad auf/ab | „Rad“ | Leertaste |
| Licht | „Licht“ | F |
| Frequenz | ◀ ▶ oder Regler (⌃) | Y / C |
| Lampe als Köder (Drüben) | „Lampe legen“ | Q |
| Notizbuch / Karte | „Buch“ / „Karte“ | N / M |
| Figur wechseln | Namensknopf oben | Tab |
| Zoom | zwei Finger | Mausrad |
| Menü | ☰ | Esc |

## Stand

Alle fünf Kapitel sind von Anfang bis Ende spielbar (Kurzfassung, je etwa 5–10 Minuten).
Enthalten: Rad/zu Fuß, vier wechselbare Kinder mit eigenen Fähigkeiten, Gezeiten- und Tagesuhr,
Funk mit Frequenzsuche und Signalstärke, zwei Welten auf derselben Karte, Schatten (schleichen,
verstecken, mit Licht ablenken), Notizbuch, Oles Karte, Pinnwand, Werkbank, Svenjas Auto,
drei Spielstände, abschaltbarer Ton.

Offen: mehr Inhalt je Kapitel (Ziel 20–30 Minuten), Nebenaufgaben, Test auf echten Handys.
