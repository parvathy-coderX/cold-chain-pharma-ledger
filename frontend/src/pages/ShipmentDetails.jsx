// Renders detailed live telemetry status for a single shipment — depends on react-router-dom, api.js, socket.js
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/api';
import socketService from '../ws/socket';

export default function ShipmentDetails() {
  const { id } = useParams();
  const [shipment, setShipment] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [tempHistory, setTempHistory] = useState([]);
  const [error, setError] = useState(null);

  // Fetch initial shipment info
  const fetchShipmentInfo = async () => {
    try {
      const shps = await api.getShipments();
      const match = shps.find(s => s.shipmentId === id);
      if (!match) {
        setError('Shipment not found.');
        return;
      }
      setShipment(match);
      
      // Initialize tempHistory with the current temperature
      if (match.currentTemp !== undefined) {
        setTempHistory([{ temp: match.currentTemp, time: new Date().toLocaleTimeString() }]);
      }

      // Filter alerts
      const alts = await api.getAlerts();
      setAlerts(alts.filter(a => a.shipmentId === id));

      // Filter audit logs
      const audit = await api.getAuditLogs();
      setLogs(audit.filter(l => l.shipmentId === id));

    } catch (e) {
      console.error(e);
      setError('Failed to fetch details.');
    }
  };

  useEffect(() => {
    fetchShipmentInfo();

    // Socket listener
    socketService.connect((message) => {
      if (message.shipmentId !== id) return;

      if (message.type === 'telemetry') {
        // Update shipment details
        setShipment(prev => {
          if (!prev) return null;
          // Check breaches
          const isTempBreached = message.temperature > prev.tempRange.max || message.temperature < prev.tempRange.min;
          const isGeofenceBreached = 
            message.location.lat < prev.safeZone.minLat || 
            message.location.lat > prev.safeZone.maxLat ||
            message.location.lng < prev.safeZone.minLng || 
            message.location.lng > prev.safeZone.maxLng;

          return {
            ...prev,
            currentTemp: message.temperature,
            currentLocation: message.location,
            status: (isTempBreached || isGeofenceBreached) ? 'breached' : 'in-transit'
          };
        });

        // Add to temperature history line graph
        setTempHistory(prev => {
          const updated = [...prev, { temp: message.temperature, time: new Date().toLocaleTimeString() }];
          return updated.slice(-10); // cap at last 10 points
        });

        // Add telemetry logs
        setLogs(prev => [
          {
            id: `log-${Date.now()}-${Math.random()}`,
            eventType: 'telemetry_received',
            shipmentId: id,
            details: `Received telemetry: Temp ${message.temperature}°C, Location (${message.location.lat.toFixed(4)}, ${message.location.lng.toFixed(4)})`,
            timestamp: message.timestamp || new Date().toISOString()
          },
          ...prev
        ]);

      } else if (message.type === 'alert') {
        // Add new alert
        setAlerts(prev => {
          const exists = prev.some(a => a.type === message.alertType && !a.resolved);
          if (exists) return prev;
          return [
            {
              id: message.id || `alt-${Date.now()}`,
              shipmentId: id,
              type: message.alertType,
              message: message.message,
              severity: message.severity,
              timestamp: message.timestamp || new Date().toISOString(),
              resolved: message.resolved || false
            },
            ...prev
          ];
        });

        // Set shipment status
        setShipment(prev => prev ? { ...prev, status: 'breached' } : null);

        // Add to audit logs
        setLogs(prev => [
          {
            id: `log-${Date.now()}-${Math.random()}`,
            eventType: 'alert_raised',
            shipmentId: id,
            details: `ALERT raised: ${message.message} (Severity: ${message.severity})`,
            timestamp: message.timestamp || new Date().toISOString()
          },
          ...prev
        ]);
      }
    });

    return () => {
      socketService.disconnect();
    };
  }, [id]);

  if (error) {
    return (
      <div className="layout-container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '3rem', maxWidth: '500px', margin: '0 auto' }}>
          <h2 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Error</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>{error}</p>
          <Link to="/" style={{
            background: 'var(--primary)',
            color: '#fff',
            padding: '0.6rem 1.2rem',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: '600'
          }}>Return to Dashboard</Link>
        </div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="layout-container" style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading shipment {id} metadata...
      </div>
    );
  }

  const { productName, origin, destination, status, tempRange, currentTemp, currentLocation, safeZone } = shipment;
  const isBreached = status === 'breached';

  // Math variables to draw custom SVG line graph
  const svgWidth = 500;
  const svgHeight = 200;
  const paddingX = 40;
  const paddingY = 30;

  // Find min/max in history and bounds to compute chart points
  const graphMin = Math.min(tempRange.min - 5, ...tempHistory.map(h => h.temp));
  const graphMax = Math.max(tempRange.max + 5, ...tempHistory.map(h => h.temp));
  const graphRange = graphMax - graphMin === 0 ? 1 : graphMax - graphMin;

  const getSvgCoordinates = (index, value) => {
    const totalPoints = Math.max(tempHistory.length, 2);
    const x = paddingX + (index * (svgWidth - 2 * paddingX)) / (totalPoints - 1);
    // Invert Y coordinate since SVG (0,0) is top-left
    const y = svgHeight - paddingY - ((value - graphMin) * (svgHeight - 2 * paddingY)) / graphRange;
    return { x, y };
  };

  // Build SVG path
  let pathD = '';
  tempHistory.forEach((point, i) => {
    const coords = getSvgCoordinates(i, point.temp);
    if (i === 0) {
      pathD = `M ${coords.x} ${coords.y}`;
    } else {
      pathD += ` L ${coords.x} ${coords.y}`;
    }
  });

  // Safe limit Y coordinates
  const limitMaxY = getSvgCoordinates(0, tempRange.max).y;
  const limitMinY = getSvgCoordinates(0, tempRange.min).y;

  // Geofence relative position coordinates helper
  // Compute percentage location of lat/lng within the bounding safeZone box
  const latRange = safeZone.maxLat - safeZone.minLat;
  const lngRange = safeZone.maxLng - safeZone.minLng;
  
  const currentLatPct = latRange ? ((currentLocation?.lat - safeZone.minLat) / latRange) * 100 : 50;
  const currentLngPct = lngRange ? ((currentLocation?.lng - safeZone.minLng) / lngRange) * 100 : 50;
  
  // Constrain coordinates to render on container UI limits
  const pinLatPosition = Math.min(Math.max(currentLatPct, -10), 110);
  const pinLngPosition = Math.min(Math.max(currentLngPct, -10), 110);
  
  const isGeofenceBreached = currentLatPct < 0 || currentLatPct > 100 || currentLngPct < 0 || currentLngPct > 100;
  const isTempBreached = currentTemp > tempRange.max || currentTemp < tempRange.min;

  return (
    <div className="layout-container">
      {/* Back button and page title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <Link to="/" style={{
          color: 'var(--text-secondary)',
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.9rem',
          fontWeight: '600'
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="19" y1="12" x2="5" y2="12"/>
            <polyline points="12 19 5 12 12 5"/>
          </svg>
          Back to Dashboard
        </Link>

        <span style={{
          fontSize: '0.75rem',
          fontWeight: '800',
          textTransform: 'uppercase',
          padding: '0.3rem 0.75rem',
          borderRadius: '20px',
          backgroundColor: isBreached ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          color: isBreached ? 'var(--danger)' : 'var(--success)',
          border: `1px solid ${isBreached ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
        }}>
          STATUS: {status}
        </span>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '700', letterSpacing: '0.05em' }}>
          LIVE SHIPMENT MONITOR
        </span>
        <h1 style={{ fontSize: '2rem', fontWeight: '800', marginTop: '0.2rem' }}>
          {productName} <span style={{ color: 'var(--text-muted)', fontWeight: '400', fontSize: '1.25rem' }}>({id})</span>
        </h1>
      </div>

      {/* Main double column grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.2fr 1fr',
        gap: '2rem',
        alignItems: 'start'
      }}>
        
        {/* Left Side: Telemetry details and Live Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Card: Sensor Readings */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1.25rem', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
              Current Sensor Status
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Temperature Readings</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <span style={{ fontSize: '2.5rem', fontWeight: '900', color: isTempBreached ? 'var(--danger)' : 'var(--success)' }}>
                    {currentTemp !== undefined ? `${currentTemp.toFixed(1)}°C` : '--'}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    (Allowed: {tempRange.min}°C to {tempRange.max}°C)
                  </span>
                </div>
                {isTempBreached && (
                  <div style={{ color: 'var(--danger)', fontSize: '0.75rem', fontWeight: '700', marginTop: '0.25rem' }}>
                    🚨 TEMPERATURE RANGE BREACH DETECTED
                  </div>
                )}
              </div>

              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Current Position</span>
                <div style={{ fontSize: '1.1rem', fontWeight: '700', marginTop: '0.5rem', display: 'flex', flexDirection: 'column' }}>
                  <span>Latitude: {currentLocation?.lat?.toFixed(4)}</span>
                  <span>Longitude: {currentLocation?.lng?.toFixed(4)}</span>
                </div>
                {isGeofenceBreached && (
                  <div style={{ color: 'var(--danger)', fontSize: '0.75rem', fontWeight: '700', marginTop: '0.25rem' }}>
                    ⚠️ VEHICLE EXITED GEOFENCE SAFE ZONE
                  </div>
                )}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
              marginTop: '1.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.05)',
              fontSize: '0.8rem'
            }}>
              <div>Origin: <strong style={{ color: 'var(--text-secondary)' }}>{origin}</strong></div>
              <div>Destination: <strong style={{ color: 'var(--text-secondary)' }}>{destination}</strong></div>
            </div>
          </div>

          {/* Card: SVG Live Chart */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem' }}>
              Temperature Telemetry History
            </h3>
            
            <div style={{ background: 'rgba(4, 7, 17, 0.5)', borderRadius: '10px', padding: '0.5rem', overflow: 'hidden' }}>
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
                {/* Horizontal Guidelines for Safe Range */}
                <line 
                  x1={paddingX} 
                  y1={limitMaxY} 
                  x2={svgWidth - paddingX} 
                  y2={limitMaxY} 
                  stroke="rgba(239, 68, 68, 0.4)" 
                  strokeWidth="1.5" 
                  strokeDasharray="4,4"
                />
                <text x={paddingX} y={limitMaxY - 5} fill="var(--danger)" fontSize="10" fontWeight="700">
                  MAX SAFE LIMIT ({tempRange.max}°C)
                </text>

                <line 
                  x1={paddingX} 
                  y1={limitMinY} 
                  x2={svgWidth - paddingX} 
                  y2={limitMinY} 
                  stroke="rgba(239, 68, 68, 0.4)" 
                  strokeWidth="1.5" 
                  strokeDasharray="4,4"
                />
                <text x={paddingX} y={limitMinY + 12} fill="var(--danger)" fontSize="10" fontWeight="700">
                  MIN SAFE LIMIT ({tempRange.min}°C)
                </text>

                {/* Graph Y Gridlines */}
                <line x1={paddingX} y1={paddingY} x2={svgWidth - paddingX} y2={paddingY} stroke="rgba(255,255,255,0.05)" />
                <line x1={paddingX} y1={svgHeight - paddingY} x2={svgWidth - paddingX} y2={svgHeight - paddingY} stroke="rgba(255,255,255,0.05)" />

                {/* Telemetry Line Path */}
                {tempHistory.length > 1 && (
                  <path 
                    d={pathD} 
                    fill="none" 
                    stroke="var(--primary)" 
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Data Points */}
                {tempHistory.map((point, i) => {
                  const coords = getSvgCoordinates(i, point.temp);
                  const isOut = point.temp > tempRange.max || point.temp < tempRange.min;
                  return (
                    <g key={i}>
                      <circle 
                        cx={coords.x} 
                        cy={coords.y} 
                        r="4" 
                        fill={isOut ? 'var(--danger)' : 'var(--success)'}
                        stroke="#0b0f19"
                        strokeWidth="1"
                      />
                      {/* Show temperature tag on hover or for last point */}
                      {(i === tempHistory.length - 1) && (
                        <text x={coords.x} y={coords.y - 8} fill="#fff" fontSize="10" fontWeight="700" textAnchor="middle">
                          {point.temp.toFixed(1)}°
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              <span>← Past readings</span>
              <span>Live tracking ({tempHistory.length} data points)</span>
            </div>
          </div>
        </div>

        {/* Right Side: Geofence monitor and Shipment specific logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Card: Geofence Grid Visualization */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '1rem' }}>
              Geofence Guard visualizer
            </h3>
            
            <div style={{
              background: '#040711',
              height: '200px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden'
            }}>
              {/* Allowed Safe rectangle boundaries on UI screen */}
              <div style={{
                width: '60%',
                height: '60%',
                border: `2px dashed ${isGeofenceBreached ? 'var(--danger)' : 'var(--success)'}`,
                background: isGeofenceBreached ? 'rgba(239, 68, 68, 0.02)' : 'rgba(16, 185, 129, 0.02)',
                position: 'relative',
                borderRadius: '8px'
              }}>
                <span style={{
                  position: 'absolute',
                  top: '-15px',
                  left: '5px',
                  fontSize: '0.6rem',
                  color: isGeofenceBreached ? 'var(--danger)' : 'var(--success)',
                  fontWeight: '800',
                  textTransform: 'uppercase'
                }}>
                  Safe Boundary Limit
                </span>

                {/* Current sensor dot */}
                {/* Lat maps to Y (top/bottom) and Lng maps to X (left/right) */}
                <div style={{
                  position: 'absolute',
                  // Adjust so center of dot represents position
                  bottom: `calc(${pinLatPosition}% - 6px)`,
                  left: `calc(${pinLngPosition}% - 6px)`,
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: isGeofenceBreached ? 'var(--danger)' : 'var(--success)',
                  boxShadow: isGeofenceBreached 
                    ? '0 0 12px var(--danger)' 
                    : '0 0 12px var(--success)',
                  animation: 'pulse-glow 2s infinite',
                  transition: 'bottom 0.5s ease, left 0.5s ease',
                  zIndex: 2
                }} />
              </div>

              {/* Text coordinates indicators */}
              <div style={{
                position: 'absolute',
                top: '5px',
                right: '5px',
                fontSize: '0.65rem',
                color: 'var(--text-muted)'
              }}>
                Zone Range: {safeZone.minLat.toFixed(2)}N to {safeZone.maxLat.toFixed(2)}N
              </div>
            </div>
            
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.75rem', textAlign: 'center' }}>
              {isGeofenceBreached ? (
                <span style={{ color: 'var(--danger)', fontWeight: '700' }}>
                  BREACH: Shipment is outside coordinates boundaries!
                </span>
              ) : (
                <span style={{ color: 'var(--success)' }}>
                  ✓ Delivery vehicle is safely inside zone boundaries.
                </span>
              )}
            </div>
          </div>

          {/* Card: Specific Shipment Audit logs */}
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
              Ledger Events for {id}
            </h3>

            <div style={{
              background: '#040711',
              borderRadius: '8px',
              padding: '0.75rem',
              height: '180px',
              overflowY: 'auto',
              fontFamily: 'Courier New, Courier, monospace',
              fontSize: '0.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
              color: '#34d399'
            }}>
              {logs.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '2rem' }}>
                  No logs recorded for this ledger.
                </div>
              ) : (
                logs.map((log) => {
                  let color = '#34d399';
                  if (log.eventType === 'alert_raised') color = '#f87171';
                  if (log.eventType === 'alert_resolved') color = '#60a5fa';

                  return (
                    <div key={log.id} style={{ color }}>
                      [{new Date(log.timestamp).toLocaleTimeString()}] {log.details}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
