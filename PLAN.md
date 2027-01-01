# Funkstille – Plan (3D-Spiel)

> Für die Pixel-Fassung gilt `docs/KONZEPT.md`.

80er-Mystery-Abenteuer im Browser. Eigene Welt: Deichhaven, Sommer 1987.
Technik: Three.js + Vite + TypeScript, keine Engine, statisch deploybar (GitHub Pages).

## Grafik: eigener Stil „Sturmlicht“

Die erste Fassung nutzte Modelle aus dem Repo `3d-lab`. Sie wurden vollständig ersetzt;
alles Sichtbare ist jetzt für dieses Spiel gebaut.

- **Stimmung:** verhangener Tag mit tiefem Streiflicht, lange Dämmerung, Nacht aus kaltem Mondlicht
  und warmen Laternen. Bodennebel, dunkle Bildränder, feines Korn.
- **Häuser** (`src/world/houses.ts`): schiefe Backsteinhäuser mit Treppengiebeln, Reetdachkaten,
  geteerte Schuppen, Kapelle, Mühle, Ausguck mit Suchlicht. Fenster leuchten nachts.
- **Pflanzen** (`src/world/flora.ts`): vom Westwind gebeugte Kiefern, knorrige Eichen, fahle Birken.
- **Figuren** (`src/entities/figure.ts`): Kinder in Regenjacken, Schatten als lange, armige Gestalten.
- **Licht** (`src/gfx/materials.ts`): Laternen, Schaufenster und Taschenlampe werden als günstige
  Lichtpunkte direkt im Shader gerechnet, damit es auch auf Handys läuft.
- **Drüben:** dieselbe Stadt, fahl und farblos, alle Lichter tot.

## Module

- `src/core` – Spielzustand, Hauptschleife, Speichern (localStorage, 3 Plätze)
- `src/world` – Gelände, Ortsplan, Szenenaufbau, zwei Welten (Stimmung), Kollision
- `src/entities` – Kinder + Räder, Bewohner, Schatten, Auto
- `src/systems` – Gezeiten/Tageszeit, Funk, Aufgaben, Inventar/Basteln
- `src/story` – Kapitel, Orte der Handlung, Hinweise (reine Daten)
- `src/ui` – HUD, Touch-Steuerung, Notizbuch, Karte, Pinnwand, Menü
- `src/i18n/de.ts` – alle Texte
- `src/audio` – einfache, abschaltbare Soundeffekte (WebAudio, ohne Dateien)

## Meilensteine

1. **Spielbarer Kern** – Rad fahren, Kamera, Touch + Tastatur, Gezeitenuhr, Funk mit
   Signalstärke, Übergang ins Drüben am Pfahlkreis.
2. **Kapitel 1 · Die Sturmnacht** – Tutorial, vier Kinder wechselbar, Notizbuch, Karte,
   Baumhaus (Speichern, Pinnwand), Gespräche.
3. **Kapitel 2 · Die Stimme im Rauschen** – Sammeln und Basteln, erster Übergang,
   Schatten (schleichen, verstecken, mit Licht ablenken).
4. **Kapitel 3 · Die Horchstation** – Svenjas Auto (Schnellreise), Schüssel-Rätsel,
   Wirkung zwischen den Welten.
5. **Kapitel 4 · Flut** – Springflut, Zeitdruck, Sieltor und Leuchtfeuer.
6. **Kapitel 5 · Funkstille** – Finale an zwei Orten zugleich, Rückweg, Abspann.
7. **Feinschliff** – Balance, Spielzeit je Kapitel ausbauen, Leistung auf echten Geräten.

Stand siehe `README.md`.
