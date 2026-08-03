"use strict";

const defaults = {
  projectName: "Rosenheim Flight Radar",
  version: "v0.5-location",
  center: { name: "Mein Standort", latitude: 47.856, longitude: 12.128 },
  radiusKm: 50,
  updateIntervalSeconds: 15,
  demoMode: false,
  accentColor: "#f7d54a",
  proxyApi: "HIER-CLOUDFLARE-WORKER-URL-EINTRAGEN"
};

const demoFlights = [
  { id:"demo-1", hex:"D00001", callsign:"LH-DMO 417", airline:"Lufthansa (Test)", originCode:"MUC", originName:"München · Teststrecke", destinationCode:"VIE", destinationName:"Wien · Teststrecke", model:"Airbus A320", registration:"D-DEMO", distance:12.4, altitude:7340, speed:648, heading:112, bearing:58, updatedAt:null, status:"TESTDATEN" },
  { id:"demo-2", hex:"D00002", callsign:"OS-TST 204", airline:"Austrian Airlines (Test)", originCode:"VIE", originName:"Wien · Teststrecke", destinationCode:"ZRH", destinationName:"Zürich · Teststrecke", model:"Embraer E195", registration:"OE-TST1", distance:27.8, altitude:9140, speed:721, heading:251, bearing:308, updatedAt:null, status:"TESTDATEN" },
  { id:"demo-3", hex:"D00003", callsign:"EW-DMO 88", airline:"Eurowings (Test)", originCode:"HAM", originName:"Hamburg · Teststrecke", destinationCode:"SZG", destinationName:"Salzburg · Teststrecke", model:"Airbus A321", registration:"D-TST2", distance:36.5, altitude:10670, speed:786, heading:146, bearing:135, updatedAt:null, status:"TESTDATEN" },
  { id:"demo-4", hex:"D00004", callsign:"EZY-TST 61", airline:"easyJet (Test)", originCode:"BER", originName:"Berlin · Teststrecke", destinationCode:"INN", destinationName:"Innsbruck · Teststrecke", model:"Boeing 737-800", registration:"G-DM03", distance:43.1, altitude:11890, speed:803, heading:224, bearing:232, updatedAt:null, status:"TESTDATEN" }
];

let config = defaults;
let flights = [];
let selectedId = null;
let currentMode = "loading";
let hasReceivedLiveData = false;
let mapOrientation = 270;
let standardCenter = { ...defaults.center };
const enrichmentCache = new Map();
const byId = id => document.getElementById(id);
const setText = (id, value) => { const element = byId(id); if (element) element.textContent = value; };
const valueOrFallback = (value, fallback = "Nicht verfügbar") => value === null || value === undefined || String(value).trim() === "" ? fallback : value;

async function loadConfig() {
  try {
    const response = await fetch("config.json", { cache: "no-store" });
    if (response.ok) config = mergeConfig(defaults, await response.json());
  } catch (_) { config = defaults; }
  standardCenter = { ...config.center, name:"Mein Standort" };
  restoreLocalPreferences();
  document.documentElement.style.setProperty("--accent", config.accentColor || defaults.accentColor);
}

function restoreLocalPreferences() {
  try {
    const savedOrientationRaw = localStorage.getItem("flightRadar.orientation");
    const savedOrientation = Number(savedOrientationRaw);
    if (savedOrientationRaw !== null && Number.isFinite(savedOrientation) && savedOrientation % 45 === 0) mapOrientation = ((savedOrientation % 360) + 360) % 360;
    const savedCenter = JSON.parse(localStorage.getItem("flightRadar.center") || "null");
    if (Number.isFinite(savedCenter?.latitude) && Number.isFinite(savedCenter?.longitude)) {
      config.center = { name:"Mein Standort", latitude:savedCenter.latitude, longitude:savedCenter.longitude };
      setText("location-message", "AKTUELLER STANDORT LOKAL GESPEICHERT");
    }
  } catch (_) { /* Browser-Speicherung ist optional */ }
}

function mergeConfig(base, custom) {
  return { ...base, ...custom, center: { ...base.center, ...(custom.center || {}) } };
}

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat("de-DE", { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false }).format(date);
}

function toRadians(value) { return value * Math.PI / 180; }

function distanceKm(lat1, lon1, lat2, lon2) {
  const earth = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return earth * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function bearingDegrees(lat1, lon1, lat2, lon2) {
  const firstLat = toRadians(lat1);
  const secondLat = toRadians(lat2);
  const dLon = toRadians(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(secondLat);
  const x = Math.cos(firstLat) * Math.sin(secondLat) - Math.sin(firstLat) * Math.cos(secondLat) * Math.cos(dLon);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function modelName(rawModel) {
  if (!rawModel) return null;
  const original = String(rawModel).trim();
  const code = original.toUpperCase().replaceAll("_", " ").trim();
  const names = {
    A318:"Airbus A318", A319:"Airbus A319", A320:"Airbus A320", A20N:"Airbus A320neo", A321:"Airbus A321", A21N:"Airbus A321neo",
    A332:"Airbus A330-200", A333:"Airbus A330-300", A338:"Airbus A330-800neo", A339:"Airbus A330-900neo", A343:"Airbus A340-300", A346:"Airbus A340-600",
    A359:"Airbus A350-900", A35K:"Airbus A350-1000", A388:"Airbus A380-800", B737:"Boeing 737-700", B738:"Boeing 737-800", B739:"Boeing 737-900",
    B37M:"Boeing 737 MAX 7", B38M:"Boeing 737 MAX 8", B39M:"Boeing 737 MAX 9", B3XM:"Boeing 737 MAX 10", B744:"Boeing 747-400", B748:"Boeing 747-8",
    B752:"Boeing 757-200", B753:"Boeing 757-300", B763:"Boeing 767-300", B77W:"Boeing 777-300ER", B788:"Boeing 787-8", B789:"Boeing 787-9", B78X:"Boeing 787-10",
    E170:"Embraer E170", E175:"Embraer E175", E190:"Embraer E190", E195:"Embraer E195", E290:"Embraer E190-E2", E295:"Embraer E195-E2",
    CRJ2:"Bombardier CRJ200", CRJ7:"Bombardier CRJ700", CRJ9:"Bombardier CRJ900", CRJX:"Bombardier CRJ1000",
    DH8A:"De Havilland Canada Dash 8-100", DH8B:"De Havilland Canada Dash 8-200", DH8C:"De Havilland Canada Dash 8-300", DH8D:"De Havilland Canada Dash 8-400",
    AT72:"ATR 72-200/500", AT75:"ATR 72-500", AT76:"ATR 72-600", C172:"Cessna 172 Skyhawk", C182:"Cessna 182 Skylane", C208:"Cessna 208 Caravan", PC12:"Pilatus PC-12",
    GLID:"Segelflugzeug", BALL:"Ballon", SHIP:"Luftschiff", ULAC:"Ultraleichtflugzeug"
  };
  if (names[code]) return names[code];
  let match = code.match(/^A(\d{3})\s+(\d{3})$/);
  if (match) return `Airbus A${match[1]}-${match[2]}`;
  match = code.match(/^AIRBUS\s+A-?(\d{3})(?:-(\d{3}))?$/);
  if (match) return match[2] ? `Airbus A${match[1]}-${match[2]}` : `Airbus A${match[1]}`;
  return original;
}

function airportParts(airport) {
  if (!airport) return { code:null, name:null };
  return { code: airport.iata_code || airport.iata || airport.icao_code || airport.icao || null, name: airport.municipality || airport.location || airport.name || null };
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, { cache:"no-store", headers:{ Accept:"application/json" }, ...options });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function enrichAircraft(base) {
  const key = `${base.hex}:${base.callsign || ""}`;
  if (enrichmentCache.has(key)) return enrichmentCache.get(key);
  const result = { registration:base.registration, model:base.model, airline:base.airline, origin:null, destination:null, routeSource:null };

  if (/^[0-9a-f]{6}$/i.test(base.hex)) {
    try {
      const data = await fetchJson(`${config.proxyApi}/aircraft/${encodeURIComponent(base.hex)}`);
      const aircraft = data?.response?.aircraft;
      if (aircraft) {
        result.registration = aircraft.registration || result.registration;
        result.model = aircraft.type || result.model;
      }
    } catch (_) { /* fehlende Flugzeugdaten sind erlaubt */ }
  }

  if (base.callsign) {
    try {
      const data = await fetchJson(`${config.proxyApi}/callsign/${encodeURIComponent(base.callsign)}`);
      const route = data?.response?.flightroute;
      if (route) {
        result.origin = route.origin || null;
        result.destination = route.destination || null;
        result.airline = route.airline?.name || result.airline;
        result.routeSource = "ADSBDB";
      }
    } catch (_) { /* danach folgt die ADSB.lol-Routensuche */ }

    if (!result.origin || !result.destination) {
      try {
        const data = await fetchJson(`${config.proxyApi}/routeset`, {
          method:"POST",
          headers:{ Accept:"application/json", "Content-Type":"application/json" },
          body:JSON.stringify({ planes:[{ callsign:base.callsign, lat:base.latitude, lng:base.longitude }] })
        });
        const route = Array.isArray(data) ? data[0] : null;
        const airports = Array.isArray(route?._airports) ? route._airports : [];
        if (airports.length >= 2) {
          result.origin = airports[0];
          result.destination = airports[airports.length - 1];
          result.routeSource = "ADSB.lol routeset";
        }
      } catch (_) { /* Route bleibt nicht verfügbar */ }
    }

    if (!result.airline) {
      const airlineCode = base.callsign.match(/^([A-Za-z]{3})/)?.[1]?.toUpperCase();
      if (airlineCode) {
        try {
          const data = await fetchJson(`${config.proxyApi}/airline/${encodeURIComponent(airlineCode)}`);
          const airlines = data?.response?.airline || data?.response?.airlines;
          const first = Array.isArray(airlines) ? airlines[0] : airlines;
          result.airline = first?.name || result.airline;
        } catch (_) { /* Airline bleibt nicht verfügbar */ }
      }
    }
  }

  enrichmentCache.set(key, result);
  return result;
}

function normalizeLiveAircraft(item) {
  if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) return null;
  const distance = distanceKm(config.center.latitude, config.center.longitude, item.lat, item.lon);
  if (distance > config.radiusKm) return null;
  const altitudeFeet = typeof item.alt_baro === "number" ? item.alt_baro : typeof item.alt_geom === "number" ? item.alt_geom : null;
  const speedKnots = typeof item.gs === "number" ? item.gs : null;
  const heading = firstNumber(item.track, item.true_heading, item.mag_heading) ?? 0;
  return {
    id:String(item.hex || item.flight || `${item.lat}:${item.lon}`),
    hex:String(item.hex || "").replace(/^~/, "").toUpperCase(),
    callsign:String(item.flight || "").trim() || null,
    latitude:item.lat, longitude:item.lon, distance,
    bearing:bearingDegrees(config.center.latitude, config.center.longitude, item.lat, item.lon),
    altitude:altitudeFeet === null ? null : Math.round(altitudeFeet * 0.3048),
    speed:speedKnots === null ? null : Math.round(speedKnots * 1.852),
    heading, registration:item.r || null, model:item.t || item.desc || null,
    airline:item.ownOp || null,
    updatedAt:new Date(Date.now() - (Number(item.seen) || 0) * 1000),
    status:"LIVE"
  };
}

function firstNumber(...values) { return values.find(value => Number.isFinite(value)); }

async function fetchLiveFlights() {
  if (!/^https:\/\/.+/.test(config.proxyApi) || config.proxyApi.includes("HIER-")) {
    throw new Error("Cloudflare Worker URL fehlt in config.json");
  }
  const radiusNm = Math.ceil(config.radiusKm / 1.852);
  const url = `${config.proxyApi}/live?lat=${encodeURIComponent(config.center.latitude)}&lon=${encodeURIComponent(config.center.longitude)}&radius=${radiusNm}`;
  const data = await fetchJson(url);
  const baseFlights = (Array.isArray(data.ac) ? data.ac : []).map(normalizeLiveAircraft).filter(Boolean);
  const enriched = await Promise.all(baseFlights.map(async flight => {
    const extra = await enrichAircraft(flight);
    const origin = airportParts(extra.origin);
    const destination = airportParts(extra.destination);
    return {
      ...flight,
      registration:extra.registration || flight.registration,
      model:modelName(extra.model || flight.model),
      airline:extra.airline || flight.airline,
      originCode:origin.code, originName:origin.name,
      destinationCode:destination.code, destinationName:destination.name,
      routeSource:extra.routeSource
    };
  }));
  return enriched.sort((a, b) => a.distance - b.distance);
}

function positionForRadar(flight) {
  if (Number.isFinite(flight.bearing)) {
    const radius = Math.min(flight.distance / config.radiusKm, 1) * 42;
    const angle = toRadians(flight.bearing - mapOrientation - 90);
    return { x:50 + Math.cos(angle) * radius, y:50 + Math.sin(angle) * radius };
  }
  return { x:50, y:50 };
}

function renderAircraft() {
  const layer = byId("aircraft-layer");
  layer.replaceChildren();
  flights.forEach(flight => {
    const position = positionForRadar(flight);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "aircraft";
    button.dataset.id = flight.id;
    button.style.left = `${position.x}%`;
    button.style.top = `${position.y}%`;
    // Die tatsächliche Flugrichtung wird gegen die gewählte Kartendrehung gerechnet.
    button.style.setProperty("--heading", `${(flight.heading - mapOrientation - 45 + 720) % 360}deg`);
    button.setAttribute("aria-label", `${valueOrFallback(flight.callsign, "Unbekanntes Flugzeug")}, ${flight.distance.toLocaleString("de-DE", { maximumFractionDigits:1 })} Kilometer von Mein Standort`);
    const plane = document.createElement("span");
    plane.className = "plane"; plane.setAttribute("aria-hidden", "true"); plane.textContent = "✈";
    const label = document.createElement("span");
    label.className = "label"; label.textContent = valueOrFallback(flight.callsign, flight.hex || "UNBEKANNT");
    button.append(plane, label);
    button.addEventListener("click", () => selectFlight(flight.id));
    layer.appendChild(button);
  });
  setText("visible-count", flights.length);
  updateSelectionClasses();
}

function updateSelectionClasses() {
  document.querySelectorAll(".aircraft").forEach(element => {
    const active = element.dataset.id === selectedId;
    element.classList.toggle("selected", active);
    element.setAttribute("aria-pressed", String(active));
  });
}

function selectFlight(id) {
  const flight = flights.find(item => item.id === id);
  if (!flight) return;
  selectedId = id;
  updateSelectionClasses();
  setText("detail-index", `${String(flights.indexOf(flight) + 1).padStart(2,"0")} / ${String(flights.length).padStart(2,"0")}`);
  setText("callsign", valueOrFallback(flight.callsign, flight.hex || "UNBEKANNT"));
  setText("airline", valueOrFallback(flight.airline));
  setText("origin-code", valueOrFallback(flight.originCode, "—")); setText("origin-name", valueOrFallback(flight.originName));
  setText("destination-code", valueOrFallback(flight.destinationCode, "—")); setText("destination-name", valueOrFallback(flight.destinationName));
  updateAirportLink("origin-link", flight.originCode, flight.originName);
  updateAirportLink("destination-link", flight.destinationCode, flight.destinationName);
  setText("model", valueOrFallback(flight.model)); setText("registration", valueOrFallback(flight.registration));
  updatePhotoLink(flight.registration);
  setText("distance", `${flight.distance.toLocaleString("de-DE", { maximumFractionDigits:1 })} km zu Mein Standort`);
  setText("altitude", Number.isFinite(flight.altitude) ? `${flight.altitude.toLocaleString("de-DE")} m` : "Nicht verfügbar");
  setText("speed", Number.isFinite(flight.speed) ? `${flight.speed.toLocaleString("de-DE")} km/h` : "Nicht verfügbar");
  const direction = `${Math.round(flight.heading)}° ${headingLabel(flight.heading)}`;
  setText("heading", direction); setText("heading-main", `${Math.round(flight.heading)}°`);
  setText("data-status", flight.status === "LIVE" ? "LIVE-DATEN" : "TESTDATEN");
  setText("updated", flight.updatedAt ? `${formatTime(flight.updatedAt)} Uhr` : `${formatTime()} Uhr · Demo`);
}

function clearDetails() {
  selectedId = null;
  ["callsign","airline","origin-code","origin-name","destination-code","destination-name","model","registration","distance","altitude","speed","heading","heading-main","updated"].forEach(id => setText(id, "—"));
  setText("detail-index", "00 / 00"); setText("data-status", "KEINE FLUGZEUGE");
  updateAirportLink("origin-link", null, null);
  updateAirportLink("destination-link", null, null);
  updatePhotoLink(null);
}

function updateAirportLink(id, code, name) {
  const link = byId(id);
  if (!link) return;
  const airportCode = String(code || "").trim().toUpperCase();
  const airportName = String(name || "").trim();
  const available = Boolean((airportCode && airportCode !== "—") || (airportName && airportName !== "Nicht verfügbar"));
  const query = [airportCode, airportName, "Flughafen"].filter(Boolean).join(" ");
  link.href = available ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "#";
  link.setAttribute("aria-disabled", available ? "false" : "true");
  link.setAttribute("aria-label", available ? `${query} in Google Maps öffnen` : "Flughafen nicht verfügbar");
}

function updatePhotoLink(registration) {
  const link = byId("photo-link");
  if (!link) return;
  const value = String(registration || "").trim().toUpperCase();
  const available = Boolean(value && value !== "NICHT VERFÜGBAR");
  link.href = available ? `https://www.planespotters.net/photos/reg/${encodeURIComponent(value)}` : "https://www.planespotters.net/photos";
  link.setAttribute("aria-disabled", available ? "false" : "true");
  link.setAttribute("aria-label", available ? `Fotos des Flugzeugs ${value} bei Planespotters.net öffnen` : "Keine Registrierung für die Fotosuche verfügbar");
}

function headingLabel(degrees) {
  const labels = ["N","NO","O","SO","S","SW","W","NW"];
  return labels[Math.round(degrees / 45) % 8];
}

function updateOrientationDisplay() {
  setText("orientation-label", `${headingLabel(mapOrientation)} OBEN`);
  setText("direction-top", headingLabel(mapOrientation));
  setText("direction-right", headingLabel((mapOrientation + 90) % 360));
  setText("direction-bottom", headingLabel((mapOrientation + 180) % 360));
  setText("direction-left", headingLabel((mapOrientation + 270) % 360));
}

function rotateMap(step) {
  mapOrientation = (mapOrientation + step + 360) % 360;
  try { localStorage.setItem("flightRadar.orientation", String(mapOrientation)); } catch (_) { /* optional */ }
  updateOrientationDisplay();
  renderAircraft();
}

async function applyCenter(center, message) {
  config.center = { name:"Mein Standort", latitude:center.latitude, longitude:center.longitude };
  enrichmentCache.clear();
  selectedId = null;
  setText("location-message", message);
  await refreshLiveData();
}

function useCurrentLocation() {
  const button = byId("use-location");
  if (!navigator.geolocation) {
    setText("location-message", "STANDORTFUNKTION WIRD VON DIESEM BROWSER NICHT UNTERSTÜTZT");
    return;
  }
  button.disabled = true;
  setText("location-message", "STANDORT WIRD ERMITTELT …");
  navigator.geolocation.getCurrentPosition(async position => {
    const center = { latitude:position.coords.latitude, longitude:position.coords.longitude };
    try { localStorage.setItem("flightRadar.center", JSON.stringify(center)); } catch (_) { /* optional */ }
    await applyCenter(center, "AKTUELLER STANDORT AKTIV · NUR LOKAL GESPEICHERT");
    button.disabled = false;
  }, error => {
    const messages = { 1:"STANDORTFREIGABE WURDE ABGELEHNT", 2:"STANDORT IST MOMENTAN NICHT VERFÜGBAR", 3:"STANDORTABFRAGE HAT ZU LANGE GEDAUERT" };
    setText("location-message", messages[error.code] || "STANDORT KONNTE NICHT ERMITTELT WERDEN");
    button.disabled = false;
  }, { enableHighAccuracy:false, timeout:10000, maximumAge:300000 });
}

async function resetLocation() {
  try { localStorage.removeItem("flightRadar.center"); } catch (_) { /* optional */ }
  await applyCenter(standardCenter, "STANDARDSTANDORT AKTIV");
}

function bindControls() {
  byId("rotate-left").addEventListener("click", () => rotateMap(-45));
  byId("rotate-right").addEventListener("click", () => rotateMap(45));
  byId("use-location").addEventListener("click", useCurrentLocation);
  byId("reset-location").addEventListener("click", resetLocation);
  updateOrientationDisplay();
}

function setMode(mode, message) {
  currentMode = mode;
  const live = mode === "live";
  setText("mode-label", live ? "LIVE-DATEN" : mode === "offline" ? "VERBINDUNG UNTERBROCHEN" : "DEMO / TESTDATEN");
  setText("map-data-label", live ? "ÖFFENTLICHE LIVE-DATEN" : mode === "offline" ? "LETZTER DATENSTAND" : "KEINE LIVE-DATEN");
  setText("selection-label", live ? "AUSGEWÄHLTES FLUGZEUG" : mode === "offline" ? "AUSGEWÄHLTES FLUGZEUG" : "AUSGEWÄHLTER TESTFLUG");
}

async function refreshLiveData() {
  try {
    const liveFlights = await fetchLiveFlights();
    flights = liveFlights;
    hasReceivedLiveData = true;
    setMode("live", "Aktuelle öffentliche Flugdaten von ADSB.lol und ergänzende Angaben von ADSBDB. Einzelne Felder können fehlen oder ungenau sein.");
    if (!flights.some(flight => flight.id === selectedId)) selectedId = flights[0]?.id || null;
    renderAircraft();
    if (selectedId) selectFlight(selectedId); else clearDetails();
  } catch (error) {
    console.warn("Live-Daten konnten nicht geladen werden:", error);
    if (!hasReceivedLiveData) {
      flights = demoFlights.map(flight => ({ ...flight, updatedAt:null }));
      selectedId = flights.reduce((nearest, item) => !nearest || item.distance < nearest.distance ? item : nearest, null)?.id || null;
      setMode("demo", "Die Live-Abfrage ist nicht erreichbar oder wird vom Browser blockiert. Deshalb werden eindeutig gekennzeichnete Testdaten angezeigt.");
      renderAircraft(); if (selectedId) selectFlight(selectedId);
    } else {
      setMode("offline", "Die letzte Live-Abfrage ist fehlgeschlagen. Die zuletzt empfangenen Flugzeuge bleiben vorübergehend sichtbar.");
    }
  }
}

function updateClock() { setText("clock", `${formatTime()} UHR`); }

async function init() {
  await loadConfig();
  bindControls();
  updateClock(); setInterval(updateClock, 1000);
  setMode("demo", "Live-Daten werden geladen …");
  await refreshLiveData();
  setInterval(refreshLiveData, Math.max(10, config.updateIntervalSeconds) * 1000);
}

document.addEventListener("DOMContentLoaded", init);
