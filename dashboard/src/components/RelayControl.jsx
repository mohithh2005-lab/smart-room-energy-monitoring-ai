import { motion } from 'framer-motion';
import { Wind, Lightbulb, Tv, Thermometer, Power } from 'lucide-react';
import { database, ref, set, firebaseAvailable } from '../firebase';

const RELAY_DEVICES = [
  { id: 'fan',   label: 'Ceiling Fan',      icon: Wind,        path: '/relay_control/fan_on',   watt: '~65W' },
  { id: 'light', label: 'Room Light',       icon: Lightbulb,   path: '/relay_control/light_on', watt: '~10W' },
  { id: 'tv',    label: 'Television',       icon: Tv,          path: '/relay_control/tv_on',    watt: '~90W' },
  { id: 'ac',    label: 'Air Conditioner',  icon: Thermometer, path: '/relay_control/ac_on',    watt: '~1200W' },
];

export default function RelayControl({ relayState, setRelayState }) {
  const handleToggle = async (deviceId, newState) => {
    setRelayState(prev => ({ ...prev, [deviceId]: newState }));

    if (firebaseAvailable) {
      try {
        const device = RELAY_DEVICES.find(d => d.id === deviceId);
        await set(ref(database, device.path), newState);
      } catch (err) {
        console.error('Relay write failed:', err);
        // Rollback on error
        setRelayState(prev => ({ ...prev, [deviceId]: !newState }));
      }
    }
  };

  const activeCount = Object.values(relayState).filter(Boolean).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary banner */}
      <div className="card">
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div className="metric-icon cyan" style={{ width: 52, height: 52 }}>
            <Power size={22} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              Relay Control Panel
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {activeCount} device{activeCount !== 1 ? 's' : ''} currently ON — controlled via ESP32 GPIO relays
            </div>
          </div>
          {!firebaseAvailable && (
            <span className="badge badge-amber">Demo Mode</span>
          )}
        </div>
      </div>

      {/* Device relay cards */}
      <div className="relay-grid">
        {RELAY_DEVICES.map((device, i) => {
          const isOn = !!relayState[device.id];
          const Icon = device.icon;
          return (
            <motion.div
              key={device.id}
              className={`relay-card ${isOn ? 'active' : ''}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.08 }}
            >
              <div className={`relay-icon-wrap ${isOn ? 'on' : 'off'}`}>
                <Icon size={26} />
              </div>
              <div className="relay-name">{device.label}</div>
              <div className="relay-status">
                <span style={{ color: isOn ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                  {isOn ? '● Running' : '○ Standby'}
                </span>
                <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>{device.watt}</span>
              </div>

              {/* Toggle */}
              <label className="toggle-switch" title={`Toggle ${device.label}`} id={`relay-toggle-${device.id}`}>
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={e => handleToggle(device.id, e.target.checked)}
                />
                <span className="toggle-slider" />
              </label>
            </motion.div>
          );
        })}
      </div>

      {/* Emergency Control */}
      <div className="card" style={{ borderColor: 'rgba(239,68,68,0.2)' }}>
        <div className="card-header">
          <span className="card-title" style={{ color: 'var(--accent-red)' }}>
            <Power size={16} /> Emergency Control
          </span>
        </div>
        <div className="card-body" style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn btn-danger"
            onClick={() => {
              const off = {};
              RELAY_DEVICES.forEach(d => { off[d.id] = false; });
              setRelayState(prev => ({ ...prev, ...off }));
            }}
          >
            <Power size={14} />
            Turn Off All Devices
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              const on = {};
              RELAY_DEVICES.forEach(d => { on[d.id] = true; });
              setRelayState(prev => ({ ...prev, ...on }));
            }}
          >
            <Power size={14} />
            Turn On All Devices
          </button>
        </div>
      </div>

      {/* Info panel */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">How Relay Control Works</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              { label: 'Communication', value: 'Firebase Realtime DB ↔ ESP32 WiFi' },
              { label: 'Switching', value: '5V Relay Module via GPIO Pin' },
              { label: 'Latency', value: '~200–500ms end-to-end' },
              { label: 'Auto-off', value: 'ML detects wastage → triggers relay OFF' },
            ].map(item => (
              <div key={item.label} style={{
                padding: '12px 16px',
                background: 'var(--bg-glass)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)'
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>{item.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
