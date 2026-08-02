"use strict";

const defaults = {
  projectName: "Rosenheim Flight Radar", version: "v0.2-prototype",
  center: { name: "Zuhause", latitude: 47.856, longitude: 12.128 },
  radiusKm: 50, futureUpdateIntervalSeconds: 15, demoMode: true, accentColor: "#f7d54a"
};

const flights = [
  { id:"demo-1", callsign:"LH-DMO 417", airline:"Lufthansa (Test)", originCode:"MUC", originName:"München · Teststrecke", destinationCode:"VIE", destinationName:"Wien · Teststrecke", model:"Airbus A320", registration:"D-DEMO", distance:12.4, altitude:7340, speed:648, heading:112, x:58, y:43, updatedOffset:2 },
  { id:"demo-2", callsign:"OS-TST 204", airline:"Austrian Airlines (Test)", originCode:"VIE", originName:"Wien · Teststrecke", destinationCode:"ZRH", destinationName:"Zürich · Teststrecke", model:"Embraer E195", registration:"OE-TST1", distance:27.8, altitude:9140, speed:721, heading:251, x:31, y:33, updatedOffset:4 },
  { id:"demo-3", callsign:"EW-DMO 88", airline:"Eurowings (Test)", originCode:"HAM", originName:"Hamburg · Teststrecke", destinationCode:"SZG", destinationName:"Salzburg · Teststrecke", model:"Airbus A321", registration:"D-TST2", distance:36.5, altitude:10670, speed:786, heading:146, x:73, y:68, updatedOffset:5 },
  { id:"demo-4", callsign:"EZY-TST 61", airline:"easyJet (Test)", originCode:"BER", originName:"Berlin · Teststrecke", destinationCode:"INN", destinationName:"Innsbruck · Teststrecke", model:"Boeing 737-800", registration:"G-DM03", distance:43.1, altitude:11890, speed:803, heading:224, x:23, y:73, updatedOffset:3 }
];

let selectedId = null;
const byId = id => document.getElementById(id);
const setText = (id, value) => { byId(id).textContent = value; };

async function loadConfig() {
  let config = defaults;
  try {
    const response = await fetch("config.json", { cache: "no-store" });
    if (response.ok) config = { ...defaults, ...(await response.json()) };
  } catch (_) { /* file:// blockiert fetch oft; sichere Standardwerte bleiben aktiv. */ }
  document.documentElement.style.setProperty("--accent", config.accentColor || defaults.accentColor);
}

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat("de-DE", { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false }).format(date);
}

function renderAircraft() {
  const layer = byId("aircraft-layer");
  flights.forEach(flight => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "aircraft";
    button.dataset.id = flight.id;
    // Westausrichtung: Die bisher nordorientierten Koordinaten werden um 90°
    // im Uhrzeigersinn gedreht. Beschriftungen selbst bleiben aufrecht.
    button.style.left = `${100 - flight.y}%`;
    button.style.top = `${flight.x}%`;
    button.style.setProperty("--heading", `${(flight.heading + 90) % 360}deg`);
    button.setAttribute("aria-label", `${flight.callsign}, ${flight.distance.toLocaleString("de-DE")} Kilometer von Zuhause`);
    button.innerHTML = `<span class="plane" aria-hidden="true">✈</span><span class="label">${flight.callsign}</span>`;
    button.addEventListener("click", () => selectFlight(flight.id));
    layer.appendChild(button);
  });
  setText("visible-count", flights.length);
}

function selectFlight(id) {
  const flight = flights.find(item => item.id === id);
  if (!flight) return;
  selectedId = id;
  document.querySelectorAll(".aircraft").forEach(el => {
    const active = el.dataset.id === id;
    el.classList.toggle("selected", active);
    el.setAttribute("aria-pressed", String(active));
  });
  setText("detail-index", `${String(flights.indexOf(flight) + 1).padStart(2,"0")} / ${String(flights.length).padStart(2,"0")}`);
  setText("callsign", flight.callsign); setText("airline", flight.airline);
  setText("origin-code", flight.originCode); setText("origin-name", flight.originName);
  setText("destination-code", flight.destinationCode); setText("destination-name", flight.destinationName);
  setText("model", flight.model); setText("registration", flight.registration);
  setText("distance", `${flight.distance.toLocaleString("de-DE")} km zu Zuhause`);
  setText("altitude", `${flight.altitude.toLocaleString("de-DE")} m`);
  setText("speed", `${flight.speed.toLocaleString("de-DE")} km/h`);
  const direction = `${flight.heading}° ${headingLabel(flight.heading)}`;
  setText("heading", direction); setText("heading-main", `${flight.heading}°`);
  const updated = new Date(Date.now() - flight.updatedOffset * 1000);
  setText("updated", `${formatTime(updated)} Uhr · Demo`);
}

function headingLabel(degrees) {
  const labels = ["N","NO","O","SO","S","SW","W","NW"];
  return labels[Math.round(degrees / 45) % 8];
}

function updateClock() { setText("clock", `${formatTime()} UHR`); }

async function init() {
  await loadConfig();
  renderAircraft();
  const nearest = flights.reduce((a, b) => a.distance < b.distance ? a : b);
  selectFlight(nearest.id);
  updateClock();
  setInterval(updateClock, 1000);
}

document.addEventListener("DOMContentLoaded", init);
