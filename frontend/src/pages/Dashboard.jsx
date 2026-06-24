// Main dashboard page — depends on ShipmentContext, Sidebar, Navbar, and page components
import React, { useState } from 'react';
import { useShipment } from '../context/ShipmentContext';
import { ShipmentProvider } from '../context/ShipmentContext';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import MapView from '../components/MapView';
import TelemetryChart from '../components/TelemetryChart';
import AuditLogTable from '../components/AuditLogTable';
import DashboardOverview from '../components/DashboardOverview';
import {
  AlertOctagon,
  CheckCircle2,
  Info,
  AlertTriangle,
  BellRing
} from 'lucide-react';

function DashboardContent() {
  const { alerts, shipments } = useShipment();
  const [activeTab, setActiveTab] = useState('overview');
  const [alertSearch, setAlertSearch] = useState('');

  const filteredAlerts = alerts.filter(alert =>
    alert.message?.toLowerCase().includes(alertSearch.toLowerCase()) ||
    alert.shipmentId?.toLowerCase().includes(alertSearch.toLowerCase()) ||
    alert.type?.toLowerCase().includes(alertSearch.toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">

      {/* Sidebar Navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Right Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">

        {/* Upper Navbar */}
        <Navbar />

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-y-auto space-y-6">

          {/* Dashboard Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <DashboardOverview shipments={shipments} alerts={alerts} />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <TelemetryChart />
                <MapView shipments={shipments} />
              </div>
            </div>
          )}

          {/* Live Tracking Tab */}
          {activeTab === 'tracking' && (
            <div className="space-y-6">
              <MapView shipments={shipments} />
              <TelemetryChart />
            </div>
          )}

          {/* Audit Log Tab */}
          {activeTab === 'ledger' && (
            <AuditLogTable />
          )}

          {/* System Alerts Tab */}
          {activeTab === 'alerts' && (
            <div className="space-y-6">
              <div className="glass-panel p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 mb-6 gap-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                      <AlertOctagon size={18} className="text-rose-500 animate-pulse" />
                      <span>System Alert Logs</span>
                    </h2>
                    <p className="text-xs text-slate-500 text-left">
                      Temperature and geofence violations recorded in real time.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={alertSearch}
                    onChange={(e) => setAlertSearch(e.target.value)}
                    placeholder="Search alerts..."
                    className="bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500/50"
                  />
                </div>

                {/* Alerts List */}
                <div className="space-y-3 font-mono text-xs text-left">
                  {filteredAlerts.length > 0 ? (
                    filteredAlerts.map((alert) => {
                      const isCritical = alert.severity === 'critical';
                      const isWarning = alert.severity === 'warning';

                      const alertStyles = isCritical
                        ? 'border-rose-500/30 bg-rose-950/10 text-rose-400'
                        : isWarning
                        ? 'border-amber-500/30 bg-amber-950/10 text-amber-400'
                        : 'border-slate-800 bg-slate-900/30 text-slate-400';

                      return (
                        <div
                          key={alert.id}
                          className={`p-4 rounded-xl border flex gap-3 items-start transition-all ${alertStyles}`}
                        >
                          <div className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 shrink-0 mt-0.5">
                            {isCritical && <AlertOctagon size={16} className="text-rose-400 animate-pulse" />}
                            {isWarning && <AlertTriangle size={16} className="text-amber-400 animate-pulse" />}
                            {!isCritical && !isWarning && <Info size={16} className="text-slate-400" />}
                          </div>

                          <div className="space-y-1 flex-1 font-sans">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <span className="font-bold text-slate-100 text-sm">
                                {alert.type?.toUpperCase()} — {alert.shipmentId}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono font-semibold">
                                {new Date(alert.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">{alert.message}</p>
                          </div>

                          <div className="shrink-0 text-[10px] font-bold px-2 py-0.5 bg-slate-950/80 rounded border border-slate-800 text-slate-500 uppercase font-mono">
                            {alert.resolved ? 'Resolved' : 'Active'}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-12 text-center text-slate-500 text-xs font-sans">
                      No active alerts found.
                    </div>
                  )}
                </div>
              </div>

              {/* Demo Simulation Override Panel */}
              <div className="glass-panel p-6">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-slate-800 pb-3 mb-4 flex items-center gap-1.5">
                  <BellRing size={14} className="text-teal-400 animate-pulse" />
                  <span>Demo Simulation Controls</span>
                </h3>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed text-left">
                  Force shipment conditions out of safe range to trigger real-time alerts and audit log entries.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    className="py-3 px-4 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                    onClick={() => console.log('Normal mode — simulator handles this automatically')}
                  >
                    🟢 Normal Mode
                  </button>
                  <button
                    className="py-3 px-4 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer bg-slate-900/40 border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40"
                    onClick={() => console.log('Thermal breach — handled by telemetry simulator')}
                  >
                    🔥 Force Thermal Breach
                  </button>
                  <button
                    className="py-3 px-4 rounded-lg text-xs font-bold border transition-all text-center cursor-pointer bg-slate-900/40 border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40"
                    onClick={() => console.log('Geofence breach — handled by telemetry simulator')}
                  >
                    🚨 Force Geofence Breach
                  </button>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <ShipmentProvider>
      <DashboardContent />
    </ShipmentProvider>
  );
}