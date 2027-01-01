# Funkstille – Stand

- **Kategorie:** Spiel (Browser, Mystery-Abenteuer)
- **Kurzbeschreibung:** Küstendorf an der Nordsee, 1987. Mia sucht ihren verschwundenen Bruder Jonas per Funk und wechselt bei Ebbe ins Drüben.
- **Letzte Aktualisierung:** 2. Januar 2027
- **Entwicklungsversion:** Pixel-Fassung mit sechs Orten im Zweig `claude/festive-heisenberg-i8djdw`
- **Veröffentlichte Version:** Pixel-Fassung, Kapitel 1 und 2 (seit 2. Januar 2027)
- **Produktions-URL:** https://kuhkuma.github.io/Funkstille/ (Pixel-Fassung), `/3d.html` (3D-Spiel)
- **Test-URL:** keine eigene; das alte private Claude-Artefakt ist überholt
- **Veröffentlichungsstatus:** öffentlich; jeder Push auf den Arbeitszweig veröffentlicht automatisch

## Richtung
Norddeutsches Küstendorf als 2D-Pixel-Art, schräg von oben, aus ganzen gemalten Schauplätzen. US-Vorstadt und Seitenansicht werden nicht weiterverfolgt.

## Pixel-Fassung
- Seite `pixel.html`, Code in `src/pixel/` (Orte in `scene.ts`), Gezeiten aus dem Hauptspiel (`src/systems/tide.ts`).
- Quellbilder in `assets/pixel-test/`, Aufbereitung mit `python3 scripts/pixel-assets.py` (Ergebnis in `public/pixel-test/`).
- **Kapitel 2 ist komplett spielbar** (`chapter2.ts`): Marktplatz, Krähenholz und Schrottplatz, jeweils auch im Drüben. Vier spielbare Kinder, Wechsel über das Bild unter dem Buch. Tobi repariert, Karla klettert, Ole findet Verstecktes.
- Ablauf Kapitel 2: Freunde treffen, Karla überzeugen, Oles Karte holen, vier Antennenteile sammeln, von drei Stellen peilen, Ziel auf der Karte bestimmen.
- Neue Rätsel: Radioröhren (Nachbarn schalten mit), Peilen mit der Richtantenne, Karte mit drei Linien. Zwei Schatten auf dem Schrottplatz im Drüben, Deckung hinter dem Schrott.
- **Kapitel 1 ist komplett spielbar.** Drei Orte (Dorfstraße, Hafen, Deichvorland), jeweils auch im Drüben.
- Mia fährt frei (Touch-Stick, Pfeiltasten, WASD). Große Taste oder Leertaste: Aktion. F Licht, Q Öllampe, N Buch.
- Gespräche mit Mama, Brodersen, Jonas und Tobi (`story.ts`), Notizbuch mit Gegenständen und Hinweisen, Zielanzeige.
- Rätsel: Netzschuppen drüben öffnen, Öllampe hier holen, Schlüssel von Brodersen, Spule vom Kutter.
- Funkorte zum Wechseln: Deichtor, Stegende (nach dem ersten Übergang), Ruderboot im Vorland.
- Ausbau (`extras.ts`): Frequenzen selbst einstellen, Kran-Rätsel mit Laufbrücke, Rufanlage mit zwei Fundstücken, sechs versteckte Funkspuren mit Geheimnis, Dinge zum Ansehen, zweistufige Tipps im Buch, Spielzeit am Kapitelende.
- Drei Schatten im Vorland (`ghosts.ts`): Lampe ausschalten, im Schilf verstecken oder mit der Öllampe weglocken. Wer erwischt wird, steht wieder am Deich.
- Geräusche komplett im Browser erzeugt (`audio.ts`), abschaltbar im Buch. Keine Musik.
- Automatisches Speichern; ältere Spielstände werden übernommen.

Letzte Änderungen: Kapitel 2 mit Figurenwechsel, Fähigkeiten, Aufgaben und eigenem Ende; Bilder von Tobi, Karla und Ole eingebaut.

Bekannte Einschränkungen:
- Auf einem echten Handy noch nicht gemessen; Klang nur technisch geprüft, nicht angehört.
- Schwierigkeit und Spielzeit nach dem Ausbau sind noch nicht mit Menschen getestet.
- Fahrflächen, Lichter und Masken sind je Bild von Hand gesetzt.
- Frau Lührs und Hinnerk sprechen noch ohne Bild und sind in der Szene nicht zu sehen.
- Klettern und Graben laufen nur als Text, ohne eigene Bewegung.
- Der Weg aufs Schiff ist nur als Abblende mit Text gelöst.

Prüfung: `npm run build`, dann `node scripts/shotpixel.mjs` (Kapitel 1, Bilder `docs/screens/pixel-*.jpg`) und `node scripts/shotkapitel2.mjs` (Kapitel 2, Bilder `k2-*.jpg`). Letzter Lauf: bestanden.

Nächste Schritte: Rückmeldung zur Spielzeit beider Kapitel, Bilder von Frau Lührs und Hinnerk, dann Kapitel 3.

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
