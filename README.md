# Cold-Chain Pharma Logistics Ledger

A real-time web application for pharma supply chain managers to monitor cold-chain shipments live. Vaccines and biologics degrade rapidly if temperature drifts outside safe ranges during transit. This app simulates live telemetry (temperature, humidity, location) per shipment, raises instant alerts when thresholds are exceeded, and keeps a permanent immutable audit log of every event.

---
## Live Demo

🔗 https://cold-chain-pharma-ledger.vercel.app/login

## Live Demo Features

- **Live Transit Telemetry Stream** — temperature, humidity, and GPS location updating every 3 seconds via WebSockets
- **Geofencing & Route Alerts** — instant alerts when a shipment leaves its designated safe zone
- **Temperature Alerts** — instant alerts when temperature goes above or below safe range
- **Humidity Alerts** — instant alerts when humidity exceeds 70% RH
- **Immutable Audit Log** — every telemetry reading and alert permanently recorded in MongoDB, read-only
- **Live India Transit Map** — 3 active shipments tracked on a real-time SVG map

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Tailwind CSS, Recharts, Lucide React |
| Backend | Node.js, Express |
| Database | MongoDB Atlas + Mongoose |
| Real-time | WebSockets (ws npm package) |
| Hosting | Local / deployable |

---

## Project Structure

```
cold-chain-pharma-ledger/
├── backend/
│   ├── server.js                  # Main entry point — wires everything together
│   ├── .env                       # Environment variables (not committed)
│   ├── .env.example               # Template for environment variables
│   ├── package.json
│   ├── config/
│   │   └── db.js                  # MongoDB Atlas connection
│   ├── models/
│   │   ├── User.js
│   │   ├── Shipment.js
│   │   ├── Telemetry.js
│   │   ├── Alert.js
│   │   └── AuditLog.js
│   ├── routes/
│   │   ├── authRoutes.js          # POST /login
│   │   ├── shipmentRoutes.js      # GET /shipments
│   │   ├── alertRoutes.js         # GET /alerts
│   │   └── auditLogRoutes.js      # GET /auditlogs
│   ├── websocket/
│   │   ├── wsServer.js            # WebSocket server setup
│   │   └── telemetrySimulator.js  # Fake telemetry generator
│   ├── services/
│   │   └── alertEngine.js         # checkTemperature, checkGeofence, checkHumidity
│   └── seed/
│       └── seedData.js            # Seeds 3 demo shipments to MongoDB
└── frontend/
    └── src/
        ├── App.jsx                # Root component with auth + routing
        ├── api/
        │   └── api.js             # Axios API calls + mock fallback
        ├── ws/
        │   └── socket.js          # WebSocket client
        ├── context/
        │   └── ShipmentContext.jsx # Global state management
        ├── pages/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   └── ShipmentDetails.jsx
        └── components/
            ├── Navbar.jsx
            ├── Sidebar.jsx
            ├── DashboardOverview.jsx
            ├── MapView.jsx
            ├── TelemetryChart.jsx
            ├── AuditLogTable.jsx
            ├── AlertCard.jsx
            └── ShipmentCard.jsx
```

---

## Data Contract

### Shipment
```json
{
  "shipmentId": "SHP-1001",
  "productName": "MMR Vaccine",
  "origin": "Mumbai",
  "destination": "Delhi",
  "status": "In Transit",
  "tempRange": { "min": 2, "max": 8 },
  "safeZone": { "minLat": 18.8, "maxLat": 28.9, "minLng": 72.6, "maxLng": 77.4 }
}
```

### Telemetry (WebSocket message)
```json
{
  "type": "telemetry",
  "shipmentId": "SHP-1001",
  "temperature": 5.2,
  "humidity": 45.0,
  "location": { "lat": 23.5, "lng": 75.1 },
  "timestamp": "2026-06-19T..."
}
```

### Alert
```json
{
  "shipmentId": "SHP-1001",
  "type": "temperature",
  "message": "Temperature 9.1°C is above maximum (safe range: 2-8°C)",
  "severity": "critical",
  "timestamp": "2026-06-19T...",
  "resolved": false
}
```

### Alert Types
| Type | Trigger | Severity |
|---|---|---|
| `temperature` | Temp outside `tempRange` | warning (≤3° off) / critical (>3° off) |
| `geofence` | Location outside `safeZone` | critical |
| `humidity` | Humidity > 70% RH | warning (≤80%) / critical (>80%) |

---

## Demo Shipments

| ID | Product | Route | Temp Range |
|---|---|---|---|
| SHP-1001 | MMR Vaccine | Mumbai → Delhi | 2°C to 8°C |
| SHP-1002 | Insulin Biosimilar | Bengaluru → Chennai | 2°C to 8°C |
| SHP-1003 | mRNA Cancer Therapy | Hyderabad → Pune | -20°C to -15°C |

---

## Getting Started

### Prerequisites
- Node.js (LTS)
- MongoDB Atlas account (free tier)
- Git

### 1. Clone the repo
```bash
git clone https://github.com/thisisgopika/cold-chain-pharma-ledger.git
cd cold-chain-pharma-ledger
```

### 2. Set up environment variables
```bash
cd backend
cp .env.example .env
```
Edit `.env` and add your MongoDB Atlas connection string:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
PORT=5000
```

### 3. Install backend dependencies
```bash
cd backend
npm install
```

### 4. Seed the database
```bash
node seed/seedData.js
```
You should see: `3 Shipments Seeded Successfully`

### 5. Start the backend
```bash
node server.js
```
You should see:
```
MongoDB Connected
[SERVER] Loaded 3 shipments from DB
[SIM] Telemetry simulation started — 3 shipments, interval 3000ms
[SERVER] Running on port 5000
[SERVER] WebSocket ready
```

### 6. Install frontend dependencies
Open a new terminal:
```bash
cd frontend
npm install
```

### 7. Start the frontend
```bash
npm start
```
Opens at `http://localhost:3000`

### 8. Login
```
Username: admin
Password: pharma123
```

---

## How It Works

```
MongoDB Atlas
└── 3 shipments seeded with tempRange + safeZone

server.js (every 3 seconds)
└── Generates fake telemetry (temp, humidity, location) per shipment
└── Broadcasts via WebSocket to all connected browsers
└── Runs alert engine:
    ├── checkTemperature() → temperature alert if out of range
    ├── checkGeofence()    → geofence alert if outside safe zone
    └── checkHumidity()    → humidity alert if > 70% RH
└── Saves telemetry + alerts + audit logs to MongoDB
└── Broadcasts alerts to frontend via WebSocket

Frontend (React)
└── Loads shipments, alerts, audit logs from REST API on startup
└── WebSocket client receives live telemetry + alert updates
└── Updates dashboard cards, map, chart in real time
└── Audit log grows automatically — read only
```

---

## Scope Cuts (Intentional)

| Feature | Decision |
|---|---|
| Real authentication | Hardcoded credentials — no JWT or hashing |
| Real GPS sensors | Simulated telemetry — fake coordinates |
| More than 3 shipments | Fixed demo set — no create shipment form |
| Edit/delete alerts | Not implemented — audit log is immutable by design |
| Real map tiles | SVG-based map — no Google Maps API needed |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/login` | Login with `{ username, password }` |
| GET | `/shipments` | Get all shipments |
| GET | `/alerts` | Get all alerts (sorted newest first) |
| GET | `/auditlogs` | Get all audit log entries (sorted newest first) |





