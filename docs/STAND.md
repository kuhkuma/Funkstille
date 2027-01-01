# Funkstille – Stand

- **Kategorie:** Spiel (Browser, Mystery-Abenteuer)
- **Kurzbeschreibung:** Küstendorf an der Nordsee, 1987. Mia sucht ihren verschwundenen Bruder Jonas per Funk und wechselt bei Ebbe ins Drüben.
- **Letzte Aktualisierung:** 1. Januar 2027
- **Entwicklungsversion:** Pixel-Testszene im Zweig `claude/festive-heisenberg-i8djdw`
- **Veröffentlichte Version:** 3D-Spiel im Zweig `main`
- **Produktions-URL:** GitHub Pages, hier nicht geprüft
- **Test-URL:** privates Claude-Artefakt „Funkstille – Pixel-Test“
- **Veröffentlichungsstatus:** Pixel-Test nicht veröffentlicht

## Richtung
Norddeutsches Küstendorf als 2D-Pixel-Art, schräg von oben, aus ganzen gemalten Schauplätzen. US-Vorstadt und Seitenansicht werden nicht weiterverfolgt.

## Pixel-Test (neu)
- Seite `pixel.html`, Code in `src/pixel/`, Gezeiten aus dem Hauptspiel (`src/systems/tide.ts`).
- Quellbilder in `assets/pixel-test/`, Aufbereitung mit `python3 scripts/pixel-assets.py` (Ergebnis in `public/pixel-test/`, rund 1,4 MB).
- Mia fährt frei über Straße und Wege (Touch-Stick, Pfeiltasten, WASD), Ansicht seitlich, von vorn und von hinten.
- Dächer, Hecken, Mauern und Laterne verdecken sie richtig.
- Am Deichtor wird das Signal klar; bei Ebbe wechselt „Funken“ ins Drüben und zurück. Kommt die Flut, kehrt Mia von selbst zurück.
- Tippen auf die Gezeitenanzeige wartet bis zur Ebbe. Das Watt läuft sichtbar voll.
- Prüfung: `npm run build`, dann `node scripts/shotpixel.mjs` (Bilder `docs/screens/pixel-*.jpg`).

Bekannte Einschränkungen:
- Nur eine Szene, keine Nachbarorte, kein Ton, kein Speichern.
- Auf einem echten Handy noch nicht gemessen.
- Fahrfläche, Fenster und Masken sind für dieses Bild von Hand gesetzt.

Nächste Schritte: Handytest, zweiter Schauplatz (Hafen) mit Übergang, danach Story und Rätsel aus dem 3D-Spiel übernehmen.

## 3D-Spiel (unverändert spielbar)
- Alle 5 Kapitel in Kurzfassung, Speichern in 3 Plätzen, Touch und Tastatur.
- Grafik: Herbst-Dämmerung mit Strukturmaterialien, Regen bei Nacht, flacher Kamera.
- Mias Straße ist als Vorschau ausgebaut (neue Haustypen, Autos, Herbstbäume, Zäune).
- Pixel-Look als Menüoption: aus / fein / mittel / grob.
- Letzter Durchspieltest: bestanden (Stand vor Pixel-Look und weichem Ausblenden).
- Zurückgestellt: Umstieg auf fertige 3D-Modellpakete (Download von hier nicht möglich).

## 2D-Test in Seitenansicht (abgelöst)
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
