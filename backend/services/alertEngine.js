// ============================================================
//  Cold Chain Pharma Ledger — Alert Engine
//  File: backend/services/alertEngine.js
//  Exports checkTemperature(), checkGeofence(), checkHumidity()
//  Pure functions — no dependency on anything else in the project.
// ============================================================

// Checks temperature against shipment's own tempRange
function checkTemperature(reading, shipment) {
  const { temperature, shipmentId, timestamp } = reading;
  const { min, max } = shipment.tempRange;

  if (temperature >= min && temperature <= max) {
    return null;
  }

  const distance = temperature < min ? min - temperature : temperature - max;
  const severity = distance > 3 ? 'critical' : 'warning';
  const direction = temperature < min ? 'below minimum' : 'above maximum';

  return {
    shipmentId,
    type: 'temperature',
    message: `Temperature ${temperature}°C is ${direction} (safe range: ${min}-${max}°C)`,
    severity,
    timestamp: timestamp || new Date().toISOString(),
    resolved: false,
  };
}

// Checks location against shipment's safeZone rectangle
function checkGeofence(reading, shipment) {
  const { location, shipmentId, timestamp } = reading;
  const { minLat, maxLat, minLng, maxLng } = shipment.safeZone;

  const inside =
    location.lat >= minLat &&
    location.lat <= maxLat &&
    location.lng >= minLng &&
    location.lng <= maxLng;

  if (inside) {
    return null;
  }

  return {
    shipmentId,
    type: 'geofence',
    message: `Shipment ${shipmentId} has left its safe zone`,
    severity: 'critical',
    timestamp: timestamp || new Date().toISOString(),
    resolved: false,
  };
}

// Checks humidity — above 70% RH is a warning, above 80% is critical
function checkHumidity(reading, shipment) {
  const { humidity, shipmentId, timestamp } = reading;

  if (humidity === undefined || humidity === null) return null;
  if (humidity <= 70) return null;

  const severity = humidity > 80 ? 'critical' : 'warning';

  return {
    shipmentId,
    type: 'humidity',
    message: `Humidity ${humidity}% RH exceeds safe limit of 70% RH on shipment ${shipmentId}`,
    severity,
    timestamp: timestamp || new Date().toISOString(),
    resolved: false,
  };
}

module.exports = { checkTemperature, checkGeofence, checkHumidity };

// ── Test block — only runs when you do "node alertEngine.js" directly ──
if (require.main === module) {
  const sampleShipment = {
    shipmentId: 'SHP-1001',
    tempRange: { min: 2, max: 8 },
    safeZone: { minLat: 12.8, maxLat: 13.2, minLng: 77.4, maxLng: 77.8 },
  };

  console.log('Temperature tests:');
  console.log(checkTemperature({ shipmentId: 'SHP-1001', temperature: 5 }, sampleShipment));   // null
  console.log(checkTemperature({ shipmentId: 'SHP-1001', temperature: 6 }, sampleShipment));   // null
  console.log(checkTemperature({ shipmentId: 'SHP-1001', temperature: 9 }, sampleShipment));   // warning
  console.log(checkTemperature({ shipmentId: 'SHP-1001', temperature: 15 }, sampleShipment));  // critical

  console.log('\nGeofence tests:');
  console.log(checkGeofence({ shipmentId: 'SHP-1001', location: { lat: 13.0, lng: 77.6 } }, sampleShipment)); // null
  console.log(checkGeofence({ shipmentId: 'SHP-1001', location: { lat: 20.0, lng: 80.0 } }, sampleShipment)); // critical

  console.log('\nHumidity tests:');
  console.log(checkHumidity({ shipmentId: 'SHP-1001', humidity: 45 }, sampleShipment));  // null
  console.log(checkHumidity({ shipmentId: 'SHP-1001', humidity: 72 }, sampleShipment));  // warning
  console.log(checkHumidity({ shipmentId: 'SHP-1001', humidity: 85 }, sampleShipment));  // critical
}