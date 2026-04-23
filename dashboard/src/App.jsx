import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, History, Cpu, Bell, ToggleRight,
  Wifi, WifiOff, Github, Database
} from 'lucide-react';

import LiveMonitor from './components/LiveMonitor';
import EnergyHistory from './components/EnergyHistory';
import NILMChart from './components/NILMChart';
import AlertsCenter from './components/AlertsCenter';
import RelayControl from './components/RelayControl';
import DatasetInfo from './components/DatasetInfo';
import { useEnergyData } from './hooks/useEnergyData';

const NAV_ITEMS = [
  { id: 'monitor',  label: 'Live Monitor',    icon: LayoutDashboard },
  { id: 'history',  label: 'Energy History',  icon: History },
  { id: 'nilm',     label: 'NILM Appliances', icon: Cpu },
  { id: 'dataset',  label: 'ML Dataset',      icon: Database },
  { id: 'alerts',   label: 'Alerts Center',   icon: Bell },
  { id: 'relay',    label: 'Relay Control',   icon: ToggleRight },
];

const PAGE_META = {
  monitor:  { title: 'Live Monitor',        subtitle: 'Real-time voltage, current, power, and occupancy' },
  history:  { title: 'Energy History',      subtitle: 'Power trends over time — voltage & current waveforms' },
  nilm:     { title: 'NILM Appliance Detection', subtitle: 'Random Forest ML model — Non-Intrusive Load Monitoring' },
  dataset:  { title: 'Training Dataset',    subtitle: '15,000 samples based on iAWE Indian appliance signatures' },
  alerts:   { title: 'Alerts Center',       subtitle: 'Energy wastage events and anomaly notifications' },
  relay:    { title: 'Relay Control',       subtitle: 'Remote appliance control via ESP32 GPIO relays' },
};

export default function App() {
  const [activePage, setActivePage] = useState('monitor');
  const { latestReading, history, alerts, relayState, setRelayState, dismissAlert, connected, dataSource } = useEnergyData();

  const meta = PAGE_META[activePage];
  const unreadAlerts = alerts.length;

  return (
    <div className="app-layout">
      {/* Background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>⚡ SmartEnergy AI</h1>
          <span>Room Monitoring System</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setActivePage(item.id)}
              >
                <Icon size={16} className="nav-icon" />
                {item.label}
                {item.id === 'alerts' && unreadAlerts > 0 && (
                  <span style={{
                    marginLeft: 'auto', background: 'var(--accent-amber)',
                    color: '#000', borderRadius: 20, fontSize: 10,
                    fontWeight: 700, padding: '1px 7px', minWidth: 20, textAlign: 'center'
                  }}>
                    {unreadAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="status-indicator">
            <span className={`status-dot ${connected ? '' : 'offline'}`} />
            <span>{connected ? 'System Online' : 'Connecting…'}</span>
          </div>
          <div style={{ marginTop: 8, fontSize: 11 }}>
            {dataSource === 'live' && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-emerald)' }}>
                <Wifi size={11} /> LIVE — System Power
              </span>
            )}
            {dataSource === 'demo' && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                <WifiOff size={11} /> Demo Mode (server offline)
              </span>
            )}
            {dataSource === 'connecting' && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-amber)' }}>
                <Wifi size={11} /> Connecting…
              </span>
            )}
          </div>
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
            <Github size={11} />
            <span>{dataSource === 'live' ? 'psutil + WebSocket' : 'ESP32 + Random Forest'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="page-header">
          <div>
            <h2 className="page-title">{meta.title}</h2>
            <p className="page-subtitle">{meta.subtitle}</p>
          </div>
          {latestReading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className={latestReading.occupancy ? 'badge badge-occupied' : 'badge badge-empty'}>
                {latestReading.occupancy ? '● Occupied' : '○ Empty'}
              </span>
              <span className="live-badge">
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-emerald)', display: 'inline-block' }} />
                LIVE
              </span>
            </div>
          )}
        </div>

        <div className="page-body">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activePage === 'monitor' && <LiveMonitor data={latestReading} />}
              {activePage === 'history' && <EnergyHistory history={history} />}
              {activePage === 'nilm' && <NILMChart history={history} />}
              {activePage === 'dataset' && <DatasetInfo />}
              {activePage === 'alerts' && <AlertsCenter alerts={alerts} onDismiss={dismissAlert} />}
              {activePage === 'relay' && <RelayControl relayState={relayState} setRelayState={setRelayState} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
