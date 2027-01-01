# Funkstille – Stand

Stand: 1. Januar 2027 · Arbeitszweig `claude/festive-heisenberg-i8djdw`

## 3D-Spiel (unverändert spielbar)
- Alle 5 Kapitel in Kurzfassung, Speichern in 3 Plätzen, Touch und Tastatur.
- Grafik: Herbst-Dämmerung mit Strukturmaterialien, Regen bei Nacht, flacher Kamera.
- Mias Straße ist als Vorschau ausgebaut (neue Haustypen, Autos, Herbstbäume, Zäune).
- Pixel-Look als Menüoption: aus / fein / mittel / grob.
- Letzter Durchspieltest: bestanden (Stand vor Pixel-Look und weichem Ausblenden).
- Zurückgestellt: Umstieg auf fertige 3D-Modellpakete (Download von hier nicht möglich).

## 2D-Test (neu, eigenständig)
Gemalte Szene in Seitenansicht, unabhängig vom 3D-Spiel.

- Seite: `public/2d-test/index.html` (reines Canvas, keine Abhängigkeiten); nach dem Bauen unter `/2d-test/`.
- Quellbilder: `assets/2d-test/` (`strasse.png`, `strasse_drueben.png`, `mia_rad.png`).
  Zwei weitere hochgeladene Entwürfe mit eingemalter Mia liegen in `assets/2d-test/referenz/`.
- Aufbereitung: `python3 scripts/2d-assets.py` erzeugt die WebP-Dateien in `public/2d-test/` (zusammen rund 1,1 MB).
- Bildschirmfotos: `node scripts/shot2d.mjs` (Handy-Querformat), Ergebnisse in `docs/screens/2d-*.jpg`.

Was die Seite kann:
- Mia fährt per Tasten (Pfeile, A/D) oder Touch-Knöpfen nach links und rechts, fährt sanft an und rollt aus; die Kamera folgt weich.
- Fallende Blätter, ziehender Nebel, flackernde Laterne, flimmernde Fenster, Lichtkegel am Rad, drehende Speichen.
- Funkgerät mit Signalstärke: Am Waldrand (Bildmitte) wird das Signal klar; dort blendet „Funk“ (oder Leertaste) weich ins Drüben und an derselben Stelle zurück.

Prüfung der Bilder:
- `mia_rad.png`: Hintergrund transparent, vier Tretpositionen gleich groß (je 518 × 500) und auf gleicher Grundlinie.
- `strasse_drueben.png` war 2 Pixel schmaler und leicht gestaucht; auf 1944 × 809 gestreckt, jetzt deckungsgleich.
- Räder: grauer Schleier zwischen den Speichen entfernt, Speichen werden stattdessen gezeichnet und drehen sich.
- Mia: für die Dämmerung etwas abgedunkelt, fürs Drüben fahl und blaugrau; beide Fassungen werden überblendet.

Offen:
- Nur eine Szene; keine Geschichte, kein Ton.
- Auf einem echten Handy noch nicht gemessen.
- Die Fensterlichter und die Laterne sind von Hand positioniert und gelten nur für dieses Bild.
