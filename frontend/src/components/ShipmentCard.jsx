// Renders summary card for a single shipment — depends on react-router-dom and index.css variables
import React from 'react';
import { Link } from 'react-router-dom';

export default function ShipmentCard({ shipment }) {
  const { 
    shipmentId, 
    productName, 
    origin, 
    destination, 
    status, 
    tempRange, 
    currentTemp, 
    currentLocation 
  } = shipment;

  const isBreached = status === 'Breached';

  return (
    <div 
      className="glass-panel glass-panel-hover" 
      style={{
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        border: isBreached 
          ? '1px solid rgba(239, 68, 68, 0.4)' 
          : '1px solid var(--border-glass)',
        boxShadow: isBreached 
          ? '0 0 15px rgba(239, 68, 68, 0.1)' 
          : 'none',
        position: 'relative'
      }}
    >
      {/* Breach banner overlay inside card */}
      {isBreached && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.2) 0%, rgba(239, 68, 68, 0.0) 100%)',
          padding: '0.25rem 1rem',
          fontSize: '0.7rem',
          fontWeight: '700',
          color: 'var(--danger)',
          textTransform: 'uppercase',
          borderTopLeftRadius: '15px',
          borderTopRightRadius: '15px',
          letterSpacing: '0.05em'
        }}>
          Sensor Alert: Temperature/Geofence Exceeded
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: isBreached ? '0.75rem' : '0' }}>
        <div>
          <span style={{
            fontSize: '0.75rem',
            fontWeight: '800',
            color: 'var(--text-muted)',
            letterSpacing: '0.05em',
            textTransform: 'uppercase'
          }}>
            {shipmentId}
          </span>
          <h3 style={{
            fontSize: '1.1rem',
            fontWeight: '700',
            color: 'var(--text-primary)',
            marginTop: '0.1rem'
          }}>
            {productName}
          </h3>
        </div>

        {/* Status Badge */}
        <span style={{
          fontSize: '0.7rem',
          fontWeight: '800',
          textTransform: 'uppercase',
          padding: '0.25rem 0.6rem',
          borderRadius: '20px',
          letterSpacing: '0.05em',
          backgroundColor: isBreached ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
          color: isBreached ? 'var(--danger)' : 'var(--success)',
          border: `1px solid ${isBreached ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
        }}>
          {status}
        </span>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        padding: '0.75rem 0',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        {/* Temperature Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Current Temp</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem' }}>
            <span style={{
              fontSize: '1.5rem',
              fontWeight: '800',
              color: isBreached ? 'var(--danger)' : 'var(--success)'
            }}>
              {currentTemp !== undefined ? `${currentTemp}°C` : '--'}
            </span>
          </div>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            Safe: {tempRange.min}°C to {tempRange.max}°C
          </span>
        </div>

        {/* Location Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Current Coordinates</span>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', marginTop: '0.2rem' }}>
            <span>Lat: {currentLocation?.lat?.toFixed(4) || '--'}</span>
            <span>Lng: {currentLocation?.lng?.toFixed(4) || '--'}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span>From: <strong style={{ color: 'var(--text-secondary)' }}>{origin}</strong></span>
          <span>To: <strong style={{ color: 'var(--text-secondary)' }}>{destination}</strong></span>
        </div>

        <Link 
          to={`/shipment/${shipmentId}`}
          className="button"
          style={{
            background: 'var(--primary)',
            color: '#fff',
            textDecoration: 'none',
            fontSize: '0.8rem',
            fontWeight: '600',
            padding: '0.5rem 1rem',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)',
            transition: 'transform 0.2s, background 0.2s'
          }}
          onMouseOver={(e) => {
            e.target.style.background = '#4f46e5';
            e.target.style.transform = 'scale(1.03)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'var(--primary)';
            e.target.style.transform = 'scale(1)';
          }}
        >
          Track Shipment
        </Link>
      </div>
    </div>
  );
}
