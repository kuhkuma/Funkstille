# Funkstille – Plan

80er-Mystery-Abenteuer im Browser. Eigene Welt: Deichhaven, Sommer 1987.
Technik: Three.js + Vite + TypeScript, keine Engine, statisch deploybar (GitHub Pages).

## Aus dem Repo `3d-lab` übernommen (`src/lab/`)

| Baustein | Verwendung im Spiel |
| --- | --- |
| Gebäude-Generator (20 Typen, Paletten, Varianten) | Rathaus, Café, Bäckerei, Post, Buchladen, Apotheke, Schule, Feuerwache, Kapelle, Wohn- und Fischerhäuser, Lagerhaus, Bootshaus, Werkstatt, Scheune, Mühle, Turm |
| Pflanzen (Kiefer, Birke, Eiche, Strauch, Schilf, Blumen, Felsen …) | Wald „Krähenholz“, Gärten, Deich, Watt |
| Requisiten (Bank, Laterne, Zaun, Steg, Fass, Schild, Marktstand, Karren) | Stadtkern, Hafen |
| Figuren (`outfit`) und Ruderboot (`skiff`) | Kinder, Bewohner, Schatten, Hafenboote |
| Bauklassen `Joinery`/`Forms` | Alles Fehlende im selben Stil |

Selbst nachgebaut (gleicher Stil): BMX-Räder, Svenjas Kleinwagen, Baumhaus, Horchstation
(Bunker, Mast, Schüsseln), Schrott, Maschendrahtzaun, Pfahlkreis, Telefonzelle, Deich/Watt-Gelände.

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
