# Rosenheim Flight Radar – v0.2-prototype

## Was ist das?

Dies ist ein einfacher, statischer Web-Prototyp für einen späteren Flugtracker auf einem Display am Fenster. Die Radarkarte zeigt den sichtbaren Standortnamen „Zuhause“ und einen Radius von 50 Kilometern. Der Radar ist so ausgerichtet, dass Westen oben liegt.

**Wichtig:** Version 0.2 verwendet ausschließlich erfundene, deutlich markierte Testdaten. Es werden keine echten Flugdaten abgerufen und keine Live-API verwendet. Die Koordinaten bezeichnen nur ungefähr die Rosenheimer Stadtmitte; eine genaue Privatadresse ist nicht enthalten.

## Website lokal öffnen

1. ZIP-Datei entpacken.
2. Den Ordner `rosenheim-flight-radar` öffnen.
3. Auf `index.html` doppelklicken.

Die Seite öffnet sich im normalen Webbrowser. Eine Installation, npm oder ein Build-Schritt sind nicht nötig. Die Flugzeugsymbole können angeklickt werden; rechts erscheinen dann die zugehörigen Testdetails.

Manche Browser erlauben beim direkten Öffnen über `file://` nicht, dass JavaScript die Datei `config.json` lädt. Deshalb enthält `app.js` dieselben sicheren Standardwerte als Rückfalllösung. Die Website funktioniert dann trotzdem. Über einen späteren lokalen Webserver würde `config.json` normal geladen.

## Enthaltene Dateien

- `index.html` – Grundaufbau und Inhalte der Website
- `styles.css` – Farben, Radar-Design und responsive Darstellung
- `app.js` – Testflüge, Klickauswahl, Detailanzeige und laufende Uhr
- `config.json` – einfache Projekt-, Standort- und Demo-Einstellungen
- `README.md` – diese Anleitung

## In ein GitHub-Repository hochladen

1. Bei GitHub anmelden und über „New repository“ ein neues Repository anlegen.
2. Einen Namen vergeben, zum Beispiel `rosenheim-flight-radar`.
3. Im neuen Repository „Add file“ und danach „Upload files“ wählen.
4. Die fünf entpackten Dateien aus dem Projektordner auswählen und hochladen.
5. Unten eine kurze Beschreibung eintragen und mit „Commit changes“ bestätigen.

Die ZIP-Datei selbst sollte nicht einfach als Website hochgeladen werden. GitHub muss die fünf **entpackten** Dateien erhalten. Für GitHub Pages kann anschließend in den Repository-Einstellungen unter „Pages“ die Veröffentlichung vom Hauptzweig aktiviert werden.

## Spätere Version

In einer späteren Version kann eine echte Flugdaten-API angebunden werden. Dafür werden Internetzugang, ein passender Datenanbieter und wahrscheinlich ein kleiner Server oder ein sicher verwahrter API-Schlüssel nötig. Version 0.1 bereitet nur die Benutzeroberfläche vor.
