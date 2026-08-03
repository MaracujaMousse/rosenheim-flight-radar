# Flight Radar – v0.5-location

## Was ist das?

Die Website zeigt öffentliche Flugzeugpositionen innerhalb von 50 Kilometern um „Mein Standort“. Als Standard werden weiterhin nur ungefähre Koordinaten der Rosenheimer Stadtmitte verwendet. Westen liegt beim ersten Öffnen oben.

Mit „Aktuellen Standort verwenden“ kann der Browser nach ausdrücklicher Freigabe den Gerätestandort als Radarzentrum übernehmen. Die Koordinaten werden nur lokal im Browser gespeichert und für die Flugzeugabfrage an den eigenen Cloudflare Worker sowie ADSB.lol übertragen. GitHub speichert den individuellen Standort nicht. „Standardstandort“ entfernt die lokale Auswahl wieder.

Die Pfeiltasten drehen die Radarkarte in Schritten von 45 Grad. Positionen, Himmelsrichtungen und Flugzeugsymbole werden gemeinsam angepasst. Die Ausrichtung wird lokal im Browser gespeichert.

Bei vorhandener Registrierung führt der Button in den Flugdetails direkt zur passenden Fotogalerie bei Planespotters.net. Die Bilder werden nicht in dieser Website gespeichert, sondern auf der externen Seite geöffnet.

Start- und Zielflughafen sind anklickbar und öffnen eine dynamische Ortssuche in Google Maps. Dafür wird kein zusätzlicher API-Schlüssel benötigt.

## Datenquellen

- ADSB.lol liefert aktuelle Positionen, Höhe, Geschwindigkeit, Richtung und technische Flugzeugangaben.
- ADSBDB ergänzt nach Möglichkeit Registrierung, Modell, Fluggesellschaft, Start und Ziel.
- Wenn ADSBDB keine Route kennt, versucht die Anwendung zusätzlich die freie Routensuche von ADSB.lol.
- Alle Browserabfragen laufen über einen eigenen Cloudflare Worker, damit sie nicht durch CORS blockiert werden.

Die Angaben stammen aus offenen, gemeinschaftlich gepflegten Quellen. Einzelne Informationen können fehlen, verspätet oder falsch sein. Die Anwendung ist kein sicherheitskritisches Luftfahrtinstrument.

## Live-, Offline- und Demo-Modus

- **Live-Daten:** Die aktuellen Internetabfragen funktionieren.
- **Verbindung unterbrochen:** Zuletzt empfangene Live-Daten bleiben sichtbar.
- **Demo/Testdaten:** Beim ersten Start konnte keine Live-Verbindung aufgebaut werden oder der Browser blockiert den direkten Zugriff.

Testdaten sind immer deutlich gekennzeichnet. Es werden niemals erfundene Werte als Live-Daten ausgegeben.

## Lokal öffnen

Beim einfachen Doppelklick auf `index.html` kann der Browser `config.json` oder Internetabfragen blockieren. Die sicherste lokale Prüfung erfolgt über einen kleinen lokalen Webserver. Für den späteren Alltag ist die Veröffentlichung über GitHub Pages vorgesehen.

## Enthaltene Dateien

- `index.html` – Aufbau der Website
- `styles.css` – Radar-Design und responsive Darstellung
- `app.js` – Live-Abfrage, Datenverarbeitung, Modellerkennung, Klickauswahl und Demo-Rückfall
- `config.json` – Standort, Radius, Aktualisierungsintervall und Datenquellen
- `README.md` – diese Anleitung

## Vor der GitHub-Veröffentlichung

Zuerst den Cloudflare Worker aus dem separaten Worker-Paket bereitstellen. Danach dessen vollständige HTTPS-Adresse in `config.json` eintragen:

```json
"proxyApi": "https://rosenheim-flight-radar-api.DEIN-NAME.workers.dev"
```

Keinen Schrägstrich `/` an das Ende setzen. Erst danach die Website-Dateien zu GitHub hochladen.

## GitHub Pages veröffentlichen

1. Ein öffentliches GitHub-Repository öffnen oder erstellen.
2. Diese fünf **entpackten** Dateien in die oberste Ebene des Repositorys hochladen.
3. In GitHub `Settings` öffnen.
4. Links `Pages` auswählen.
5. Unter `Build and deployment` die Quelle `Deploy from a branch` wählen.
6. Branch `main` und Ordner `/ (root)` auswählen und speichern.
7. Einige Minuten warten und anschließend den angezeigten GitHub-Pages-Link öffnen.

Nicht die ZIP-Datei allein hochladen. GitHub Pages benötigt die fünf entpackten Dateien.

## Datenschutz

Die genaue Privatadresse ist nicht enthalten. Verwendet werden nur ungefähre Koordinaten der Rosenheimer Stadtmitte. Bei einer Veröffentlichung über GitHub Pages sind Quellcode und Website öffentlich sichtbar. Es sind keine Passwörter oder API-Schlüssel hinterlegt.

## Technische Grenze

GitHub Pages stellt ausschließlich statische Dateien bereit. Der Cloudflare Worker übernimmt deshalb die serverseitigen API-Abfragen, CORS-Freigabe und Zwischenspeicherung.
