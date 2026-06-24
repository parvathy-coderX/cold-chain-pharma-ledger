// Exports API functions for Login, Shipments, Alerts, and Audit Logs — relies on axios
import axios from 'axios';

const API_BASE = 'https://cold-chain-backend-11o9.onrender.com';

// Create axios instance
const client = axios.create({
  baseURL: API_BASE,
  timeout: 5000,
});

// Configure request interceptor to attach fake token if present
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Mock Database State for standalone/fallback operation
let mockShipments = [
  {
    shipmentId: "SHP-1001",
    productName: "MMR Vaccine",
    origin: "Mumbai",
    destination: "Delhi",
    status: "In Transit",
    tempRange: { min: 2.0, max: 8.0 },
    currentTemp: 5.2,
    currentLocation: { lat: 23.5, lng: 75.1 },
    safeZone: { minLat: 18.8, maxLat: 28.9, minLng: 72.6, maxLng: 77.4 }
  },
  {
    shipmentId: "SHP-1002",
    productName: "Insulin Biosimilar",
    origin: "Bengaluru",
    destination: "Chennai",
    status: "In Transit",
    tempRange: { min: 2.0, max: 8.0 },
    currentTemp: 7.8,
    currentLocation: { lat: 12.8, lng: 78.9 },
    safeZone: { minLat: 12.5, maxLat: 13.2, minLng: 77.4, maxLng: 80.4 }
  },
  {
    shipmentId: "SHP-1003",
    productName: "mRNA Cancer Therapy",
    origin: "Hyderabad",
    destination: "Pune",
    status: "In Transit",
    tempRange: { min: -20.0, max: -15.0 },
    currentTemp: -17.5,
    currentLocation: { lat: 18.1, lng: 76.2 },
    safeZone: { minLat: 17.2, maxLat: 18.8, minLng: 73.7, maxLng: 78.6 }
  }
];

let mockAlerts = [
  {
    id: "alt-001",
    shipmentId: "SHP-1001",
    type: "temperature",
    message: "CRITICAL: Temperature rose to 9.1°C (safe range: 2.0°C to 8.0°C)",
    severity: "critical",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    resolved: false
  }
];

let mockAuditLogs = [
  {
    id: "log-001",
    eventType: "shipment_seeded",
    shipmentId: "SHP-1001",
    details: "Shipment SHP-1001 MMR Vaccine initialized in database.",
    timestamp: new Date(Date.now() - 7200000).toISOString()
  },
  {
    id: "log-002",
    eventType: "shipment_seeded",
    shipmentId: "SHP-1002",
    details: "Shipment SHP-1002 Insulin Biosimilar initialized in database.",
    timestamp: new Date(Date.now() - 7100000).toISOString()
  },
  {
    id: "log-003",
    eventType: "shipment_seeded",
    shipmentId: "SHP-1003",
    details: "Shipment SHP-1003 mRNA Cancer Therapy initialized in database.",
    timestamp: new Date(Date.now() - 7000000).toISOString()
  }
];

// Helper to check if we should run in mock mode
const isMockMode = () => {
  return localStorage.getItem('use_mock_api') === 'true';
};

// API Functions
export const api = {
  // Toggle mock mode manually for testing
  setMockMode: (enable) => {
    localStorage.setItem('use_mock_api', enable ? 'true' : 'false');
  },

  isMock: () => isMockMode(),

  // POST /login
  login: async (username, password) => {
    try {
      if (isMockMode()) {
        if (username === 'admin' && password === 'pharma123') {
          const res = { token: 'fake-token-coldchain-2024', user: { username } };
          localStorage.setItem('token', res.token);
          localStorage.setItem('username', username);
          return res;
        } else {
          throw new Error('Invalid username or password');
        }
      }
      const response = await client.post('/login', { username, password });
      const data = response.data;
      localStorage.setItem('token', data.token);
      localStorage.setItem('username', data.user.username);
      return data;
    } catch (error) {
      if (!isMockMode() && error.code === 'ERR_NETWORK') {
        console.warn("Backend server not responding. Falling back to Mock API mode.");
        api.setMockMode(true);
        return api.login(username, password);
      }
      throw new Error(error.response?.data?.message || error.message || 'Login failed');
    }
  },

  // GET /shipments
  getShipments: async () => {
    try {
      if (isMockMode()) {
        return [...mockShipments];
      }
      const response = await client.get('/shipments');
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK') {
        api.setMockMode(true);
        return [...mockShipments];
      }
      throw error;
    }
  },

  // GET /alerts
  getAlerts: async () => {
    try {
      if (isMockMode()) {
        return [...mockAlerts];
      }
      const response = await client.get('/alerts');
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK') {
        api.setMockMode(true);
        return [...mockAlerts];
      }
      throw error;
    }
  },

  // GET /auditlogs
  getAuditLogs: async () => {
    try {
      if (isMockMode()) {
        return [...mockAuditLogs].reverse();
      }
      const response = await client.get('/auditlogs');
      return response.data;
    } catch (error) {
      if (error.code === 'ERR_NETWORK') {
        api.setMockMode(true);
        return [...mockAuditLogs].reverse();
      }
      throw error;
    }
  },

  // Update mock telemetry when WebSocket data arrives
  updateMockTelemetry: (telemetry) => {
    const shpIdx = mockShipments.findIndex(s => s.shipmentId === telemetry.shipmentId);
    if (shpIdx !== -1) {
      mockShipments[shpIdx].currentTemp = telemetry.temperature;
      mockShipments[shpIdx].currentLocation = telemetry.location;

      const ship = mockShipments[shpIdx];
      const isTempBreached = telemetry.temperature > ship.tempRange.max || telemetry.temperature < ship.tempRange.min;
      const isGeofenceBreached =
        telemetry.location.lat < ship.safeZone.minLat ||
        telemetry.location.lat > ship.safeZone.maxLat ||
        telemetry.location.lng < ship.safeZone.minLng ||
        telemetry.location.lng > ship.safeZone.maxLng;

      mockShipments[shpIdx].status = (isTempBreached || isGeofenceBreached) ? 'In Transit' : 'In Transit';

      mockAuditLogs.push({
        id: `log-${Date.now()}-${Math.random()}`,
        eventType: "telemetry_received",
        shipmentId: telemetry.shipmentId,
        details: `Telemetry: Temp ${telemetry.temperature}°C, Humidity ${telemetry.humidity}% RH, Location (${telemetry.location.lat.toFixed(4)}, ${telemetry.location.lng.toFixed(4)})`,
        timestamp: new Date().toISOString()
      });
    }
  },

  addMockAlert: (alert) => {
    const isDup = mockAlerts.some(a => a.shipmentId === alert.shipmentId && a.type === alert.alertType && !a.resolved);
    if (!isDup) {
      const newAlert = {
        id: `alt-${Date.now()}-${Math.random()}`,
        shipmentId: alert.shipmentId,
        type: alert.alertType,
        message: alert.message,
        severity: alert.severity,
        timestamp: alert.timestamp || new Date().toISOString(),
        resolved: false
      };
      mockAlerts.push(newAlert);

      mockAuditLogs.push({
        id: `log-${Date.now()}-${Math.random()}`,
        eventType: "alert_raised",
        shipmentId: alert.shipmentId,
        details: `${alert.severity.toUpperCase()} Alert raised: ${alert.message}`,
        timestamp: new Date().toISOString()
      });
      return newAlert;
    }
    return null;
  }
};

export default api;