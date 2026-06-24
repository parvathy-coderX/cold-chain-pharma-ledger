// Renders details of a single temperature or geofence alert — relies on global CSS styling
import React from 'react';
import { Link } from 'react-router-dom';

export default function AlertCard({ alert }) {
  const { shipmentId, type, message, severity, timestamp, resolved } = alert;

  // Format date nicely
  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + d.toLocaleDateString();
    } catch (e) {
      return dateStr;
    }
  };

  const isCritical = severity === 'critical';

  return (
    <div 
      className="glass-panel animate-feed-item" 
      style={{
        padding: '1.25rem',
        borderLeft: `4px solid ${isCritical ? 'var(--danger)' : 'var(--warning)'}`,
        boxShadow: isCritical 
          ? '0 4px 20px -5px rgba(239, 68, 68, 0.15)' 
          : '0 4px 20px -5px rgba(245, 158, 11, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Background glow matching severity */}
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '80px',
        height: '80px',
        background: isCritical ? 'rgba(239, 68, 68, 0.03)' : 'rgba(245, 158, 11, 0.03)',
        filter: 'blur(20px)',
        borderRadius: '50%',
        pointerEvents: 'none'
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Pulsing indicator */}
          <span style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isCritical ? 'var(--danger)' : 'var(--warning)',
            boxShadow: isCritical 
              ? '0 0 8px var(--danger)' 
              : '0 0 8px var(--warning)',
            animation: isCritical ? 'pulse-glow 2s infinite' : 'none'
          }} />
          <span style={{
            fontSize: '0.75rem',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: isCritical ? 'var(--danger)' : 'var(--warning)'
          }}>
            {severity}
          </span>
        </div>

        <Link 
          to={`/shipment/${shipmentId}`}
          style={{
            fontSize: '0.8rem',
            fontWeight: '600',
            color: 'var(--primary)',
            textDecoration: 'none',
            background: 'var(--primary-glow)',
            padding: '0.2rem 0.5rem',
            borderRadius: '6px',
            transition: 'opacity 0.2s'
          }}
          onMouseOver={(e) => e.target.style.opacity = '0.8'}
          onMouseOut={(e) => e.target.style.opacity = '1'}
        >
          {shipmentId}
        </Link>
      </div>

      <div style={{
        fontSize: '0.9rem',
        lineHeight: '1.4',
        color: 'var(--text-primary)',
        fontWeight: '500'
      }}>
        {message}
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.75rem',
        color: 'var(--text-muted)'
      }}>
        <span>Type: <strong style={{ color: 'var(--text-secondary)' }}>{type}</strong></span>
        <span>{formatDate(timestamp)}</span>
      </div>

      {resolved && (
        <div style={{
          position: 'absolute',
          bottom: '0.5rem',
          right: '0.5rem',
          background: 'rgba(16, 185, 129, 0.1)',
          color: 'var(--success)',
          padding: '0.1rem 0.4rem',
          borderRadius: '4px',
          fontSize: '0.65rem',
          fontWeight: '700',
          textTransform: 'uppercase'
        }}>
          Resolved
        </div>
      )}
    </div>
  );
}
