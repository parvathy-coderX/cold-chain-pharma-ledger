// Exports startTelemetrySimulation(wss, intervalMs) — depends on websocket/wsServer.js (for broadcast).

const { broadcast } = require('./wsServer');

// ---------------------------------------------------------------------------
// Temporary in-memory shipment list — one-line swap for a real DB query later.
// Field names match the Shipments schema exactly (Section 4 Data Contract).
// ---------------------------------------------------------------------------
const DEMO_SHIPMENTS = [
  {
    shipmentId: 'SHP-1001',
    productName: 'MMR Vaccine',
    origin: 'Mumbai',
    destination: 'Delhi',
    tempRange: { min: 2, max: 8 },
    safeZone: { minLat: 18.8, maxLat: 28.9, minLng: 72.6, maxLng: 77.4 },
  },
  {
    shipmentId: 'SHP-1002',
    productName: 'Insulin Biosimilar',
    origin: 'Bengaluru',
    destination: 'Chennai',
    tempRange: { min: 2, max: 8 },
    safeZone: { minLat: 12.5, maxLat: 13.2, minLng: 77.4, maxLng: 80.4 },
  },
  {
    shipmentId: 'SHP-1003',
    productName: 'mRNA Cancer Therapy',
    origin: 'Hyderabad',
    destination: 'Pune',
    tempRange: { min: -20, max: -15 },
    safeZone: { minLat: 17.2, maxLat: 18.8, minLng: 73.7, maxLng: 78.6 },
  },
];

// ---------------------------------------------------------------------------
// Internal state — tracks each shipment's simulated current position and
// humidity so values drift gradually rather than jumping randomly each tick.
// ---------------------------------------------------------------------------
function randomInRange(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

const shipmentState = DEMO_SHIPMENTS.map((s) => ({
  shipmentId: s.shipmentId,
  lat: (s.safeZone.minLat + s.safeZone.maxLat) / 2,
  lng: (s.safeZone.minLng + s.safeZone.maxLng) / 2,
  humidity: randomInRange(35, 55), // start within safe range 30-60% RH
}));

/**
 * Generates one telemetry reading for a single shipment.
 * ~85% of readings stay inside tempRange; ~15% drift outside (for demo alerts).
 * Location drifts by up to 0.05° per tick; ~10% chance it drifts outside safeZone.
 * Humidity drifts gradually; ~10% chance of spiking above 70% RH.
 */
function generateReading(shipment, state) {
  const { tempRange, safeZone, shipmentId } = shipment;

  // --- Temperature ---
  let temperature;
  const driftOutside = Math.random() < 0.15;
  if (driftOutside) {
    const driftHigh = Math.random() < 0.5;
    temperature = driftHigh
      ? randomInRange(tempRange.max + 0.5, tempRange.max + 3)
      : randomInRange(tempRange.min - 3, tempRange.min - 0.5);
  } else {
    temperature = randomInRange(tempRange.min, tempRange.max);
  }

  // --- Location (gradual drift) ---
  const latStep = randomInRange(-0.05, 0.05);
  const lngStep = randomInRange(-0.05, 0.05);

  const geofenceDrift = Math.random() < 0.10;
  if (geofenceDrift) {
    const pushLat = Math.random() < 0.5
      ? safeZone.minLat - randomInRange(0.1, 0.5)
      : safeZone.maxLat + randomInRange(0.1, 0.5);
    const pushLng = Math.random() < 0.5
      ? safeZone.minLng - randomInRange(0.1, 0.5)
      : safeZone.maxLng + randomInRange(0.1, 0.5);
    state.lat = Math.round(pushLat * 100) / 100;
    state.lng = Math.round(pushLng * 100) / 100;
  } else {
    state.lat = Math.round(
      Math.min(Math.max(state.lat + latStep, safeZone.minLat), safeZone.maxLat) * 100
    ) / 100;
    state.lng = Math.round(
      Math.min(Math.max(state.lng + lngStep, safeZone.minLng), safeZone.maxLng) * 100
    ) / 100;
  }

  // --- Humidity (gradual drift, 10% chance of spiking above 70% RH) ---
  const humidDrift = randomInRange(-2, 2);
  const humidSpike = Math.random() < 0.10;
  state.humidity = humidSpike
    ? randomInRange(71, 85)
    : Math.min(Math.max(state.humidity + humidDrift, 20), 65);
  const humidity = Math.round(state.humidity * 10) / 10;

  return {
    type: 'telemetry',
    shipmentId,
    temperature,
    humidity,
    location: { lat: state.lat, lng: state.lng },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Starts a repeating interval that generates one fake telemetry reading per
 * demo shipment and broadcasts each reading via wsServer.broadcast().
 */
function startTelemetrySimulation(wss, intervalMs = 3000) {
  console.log(
    `[SIM] Telemetry simulation started — ${DEMO_SHIPMENTS.length} shipments, interval ${intervalMs} ms.`
  );

  const handle = setInterval(() => {
    DEMO_SHIPMENTS.forEach((shipment, index) => {
      const state = shipmentState[index];
      const reading = generateReading(shipment, state);
      broadcast(wss, reading);
    });
  }, intervalMs);

  return handle;
}

module.exports = { startTelemetrySimulation };