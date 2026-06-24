// Configures WebSocket client — connects to ws://localhost:5000, falls back to simulation
import api from '../api/api';

let socket = null;
let listeners = [];
let simInterval = null;

const simState = {
  "SHP-1001": {
    lat: 23.5, lng: 75.1,
    temp: 5.2, humidity: 45.0,
    minLat: 18.8, maxLat: 28.9, minLng: 72.6, maxLng: 77.4,
    minTemp: 2.0, maxTemp: 8.0,
    product: "MMR Vaccine"
  },
  "SHP-1002": {
    lat: 12.8, lng: 78.9,
    temp: 7.8, humidity: 42.0,
    minLat: 12.5, maxLat: 13.2, minLng: 77.4, maxLng: 80.4,
    minTemp: 2.0, maxTemp: 8.0,
    product: "Insulin Biosimilar"
  },
  "SHP-1003": {
    lat: 18.1, lng: 76.2,
    temp: -17.5, humidity: 38.0,
    minLat: 17.2, maxLat: 18.8, minLng: 73.7, maxLng: 78.6,
    minTemp: -20.0, maxTemp: -15.0,
    product: "mRNA Cancer Therapy"
  }
};

export const socketService = {
  connect: (onMessageCallback) => {
    if (onMessageCallback) {
      listeners.push(onMessageCallback);
    }

    if (api.isMock()) {
      socketService.startSimulation();
      return;
    }

    try {
      socket = new WebSocket('wss://cold-chain-backend-11o9.onrender.com');

      socket.onopen = () => {
        console.log('WebSocket connection established.');
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          listeners.forEach(cb => cb(data));
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      socket.onerror = (error) => {
        console.warn('WebSocket error. Switching to mock simulator.', error);
        socketService.startSimulation();
      };

      socket.onclose = () => {
        console.log('WebSocket connection closed.');
      };
    } catch (e) {
      console.warn('WebSocket failed. Switching to mock simulator.', e);
      socketService.startSimulation();
    }
  },

  disconnect: () => {
    listeners = [];
    if (socket) {
      socket.close();
      socket = null;
    }
    if (simInterval) {
      clearInterval(simInterval);
      simInterval = null;
    }
  },

  startSimulation: () => {
    if (simInterval) return;
    console.log('Starting standalone telemetry simulator...');

    simInterval = setInterval(() => {
      const shipmentIds = Object.keys(simState);
      const chosenId = shipmentIds[Math.floor(Math.random() * shipmentIds.length)];
      const data = simState[chosenId];

      // Fluctuate temperature
      const tempDelta = (Math.random() - 0.5) * 0.8;
      data.temp += tempDelta;

      // Fluctuate humidity (30-70% RH normal range)
      const humidDelta = (Math.random() - 0.5) * 2;
      data.humidity = Math.min(Math.max(data.humidity + humidDelta, 20), 80);

      // Drift location
      data.lat += (Math.random() - 0.5) * 0.03;
      data.lng += (Math.random() - 0.5) * 0.03;

      // 10% chance to force a breach
      if (Math.random() < 0.1) {
        if (Math.random() < 0.5) {
          data.temp = Math.random() < 0.5
            ? data.minTemp - 1.5
            : data.maxTemp + 1.5;
        } else {
          data.lng = Math.random() < 0.5
            ? data.minLng - 0.2
            : data.maxLng + 0.2;
        }
      }

      // Broadcast telemetry
      const telemetryMsg = {
        type: 'telemetry',
        shipmentId: chosenId,
        temperature: parseFloat(data.temp.toFixed(1)),
        humidity: parseFloat(data.humidity.toFixed(1)),
        location: {
          lat: parseFloat(data.lat.toFixed(4)),
          lng: parseFloat(data.lng.toFixed(4))
        },
        timestamp: new Date().toISOString()
      };

      api.updateMockTelemetry(telemetryMsg);
      listeners.forEach(cb => cb(telemetryMsg));

      // Temperature alert
      if (data.temp < data.minTemp || data.temp > data.maxTemp) {
        const alertMsg = {
          type: 'alert',
          shipmentId: chosenId,
          alertType: 'temperature',
          message: `Temperature breach on ${chosenId} (${data.product}): ${data.temp.toFixed(1)}°C outside limit of [${data.minTemp}, ${data.maxTemp}]°C`,
          severity: 'critical',
          timestamp: new Date().toISOString()
        };
        const newAlert = api.addMockAlert(alertMsg);
        if (newAlert) {
          listeners.forEach(cb => cb({ type: 'alert', ...newAlert, alertType: 'temperature' }));
        }
      }

      // Geofence alert
      if (
        data.lat < data.minLat || data.lat > data.maxLat ||
        data.lng < data.minLng || data.lng > data.maxLng
      ) {
        const alertMsg = {
          type: 'alert',
          shipmentId: chosenId,
          alertType: 'geofence',
          message: `Geofence breach on ${chosenId} (${data.product}): Coordinates (${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}) left safe boundary`,
          severity: 'warning',
          timestamp: new Date().toISOString()
        };
        const newAlert = api.addMockAlert(alertMsg);
        if (newAlert) {
          listeners.forEach(cb => cb({ type: 'alert', ...newAlert, alertType: 'geofence' }));
        }
      }

      // Humidity alert
      if (data.humidity > 70) {
        const alertMsg = {
          type: 'alert',
          shipmentId: chosenId,
          alertType: 'humidity',
          message: `High humidity on ${chosenId} (${data.product}): ${data.humidity.toFixed(1)}% RH exceeds safe limit of 70% RH`,
          severity: 'warning',
          timestamp: new Date().toISOString()
        };
        const newAlert = api.addMockAlert(alertMsg);
        if (newAlert) {
          listeners.forEach(cb => cb({ type: 'alert', ...newAlert, alertType: 'humidity' }));
        }
      }

    }, 3000);
  }
};

export default socketService;