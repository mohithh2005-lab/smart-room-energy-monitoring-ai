import { Zap, Activity, User, UserX, Cpu, BatteryCharging, Battery, Plug } from 'lucide-react';
import { motion } from 'framer-motion';

// ── Arc gauge (power) ────────────────────────────────────────────────────────
function PowerGauge({ value, max = 200 }) {
  const pct = Math.min(value / max, 1);
  const R = 90, cx = 120, cy = 110;
  const startAngle = -210, endAngle = 30;
  const totalAngle = endAngle - startAngle;
  const toRad = deg => (deg * Math.PI) / 180;
  const arcPath = angle => {
    const r = toRad(angle);
    return `${cx + R * Math.cos(r)},${cy + R * Math.sin(r)}`;
  };
  const fillAngle  = startAngle + totalAngle * pct;
  const trackD     = `M ${arcPath(startAngle)} A ${R} ${R} 0 1 1 ${arcPath(endAngle)}`;
  const fillD      = pct < 0.01 ? '' :
    `M ${arcPath(startAngle)} A ${R} ${R} 0 ${pct > 0.5 ? 1 : 0} 1 ${arcPath(Math.min(fillAngle, endAngle))}`;
  const color = value < 30 ? '#10b981' : value < 60 ? '#38bdf8' : value < 100 ? '#f59e0b' : '#ef4444';

  return (
    <div className="gauge-wrapper">
      <svg width="240" height="160" className="gauge-svg" viewBox="0 0 240 160">
        <path d={trackD} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" strokeLinecap="round" />
        {fillD && (
          <motion.path
            d={fillD} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          />
        )}
        <text x={cx} y={cy - 10} textAnchor="middle" fill="#f0f4ff"
          style={{ fontSize: 28, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
          {value.toFixed(1)}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fill="#94a3b8"
          style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}>Watts</text>
        <text x={cx} y={cy + 34} textAnchor="middle" fill="#475569"
          style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, fontFamily: 'Inter, sans-serif' }}>
          Real-time Power
        </text>
      </svg>
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ value, color, animated = true }) {
  return (
    <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 6, height: 6, overflow: 'hidden', marginTop: 10 }}>
      <motion.div
        style={{ height: '100%', borderRadius: 6, background: color,
          boxShadow: `0 0 8px ${color}66` }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(value, 100)}%` }}
        transition={{ duration: animated ? 0.6 : 0, ease: 'easeOut' }}
      />
    </div>
  );
}

// ── System metrics panel (only shown in live mode) ───────────────────────────
function SystemMetrics({ data }) {
  const batColor = data.battery_percent > 40 ? '#10b981'
                 : data.battery_percent > 15  ? '#f59e0b'
                 : '#ef4444';

  const minsLeft = data.battery_mins ? `~${data.battery_mins} min left` : '';
  const cpuColor = data.cpu_percent > 75 ? '#ef4444'
                 : data.cpu_percent > 40  ? '#f59e0b'
                 : '#38bdf8';

  return (
    <motion.div
      className="card"
      style={{ marginTop: 24 }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <div className="card-header">
        <span className="card-title">
          <Cpu size={15} style={{ marginRight: 6 }} />
          System Metrics
        </span>
        <span style={{ fontSize: 11, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-emerald)',
            display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
          Live from OS
        </span>
      </div>

      <div className="card-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 20 }}>

          {/* CPU */}
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
              CPU Load
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'JetBrains Mono', color: cpuColor }}>
              {data.cpu_percent}<span style={{ fontSize: 14, color: 'var(--text-muted)' }}>%</span>
            </div>
            {data.cpu_ghz && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {data.cpu_ghz} GHz
              </div>
            )}
            <ProgressBar value={data.cpu_percent} color={cpuColor} />
          </div>

          {/* Memory */}
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
              Memory
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'JetBrains Mono', color: '#a855f7' }}>
              {data.memory_percent}<span style={{ fontSize: 14, color: 'var(--text-muted)' }}>%</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>RAM used</div>
            <ProgressBar value={data.memory_percent} color="#a855f7" />
          </div>

          {/* Battery */}
          {data.battery_percent != null ? (
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                Battery
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'JetBrains Mono', color: batColor }}>
                {data.battery_percent}<span style={{ fontSize: 14, color: 'var(--text-muted)' }}>%</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {data.plugged_in ? '🔌 Charging' : minsLeft || '🔋 Discharging'}
              </div>
              <ProgressBar value={data.battery_percent} color={batColor} />
            </div>
          ) : (
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                Battery
              </div>
              <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 12 }}>Not available</div>
            </div>
          )}
        </div>

        {/* Power source banner */}
        <div style={{
          padding: '12px 16px', borderRadius: 10,
          background: data.plugged_in
            ? 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(56,189,248,0.08))'
            : 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(168,85,247,0.08))',
          border: `1px solid ${data.plugged_in ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)'}`,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          {data.plugged_in
            ? <Plug size={16} color="#10b981" />
            : <Battery size={16} color="#f59e0b" />}
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              {data.plugged_in
                ? `Plugged in — reading wall socket voltage (${data.voltage} V AC)`
                : `On battery — reading DC voltage (${data.voltage} V)`}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              Estimated draw: <strong style={{ color: 'var(--text-primary)' }}>{data.power.toFixed(1)} W</strong>
              {' '}· current: <strong style={{ color: 'var(--text-primary)' }}>{data.current.toFixed(3)} A</strong>
              {' '}· PF: <strong style={{ color: 'var(--text-primary)' }}>{data.power_factor}</strong>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main LiveMonitor export ──────────────────────────────────────────────────
export default function LiveMonitor({ data }) {
  if (!data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <div className="spinner" style={{ margin: '0 auto 12px' }} />
          <p>Waiting for sensor data…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* ── Metric Cards ── */}
      <div className="metric-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Voltage',      value: data.voltage.toFixed(1),            unit: 'V', iconClass: 'cyan',    delay: 0    },
          { label: 'Current',      value: data.current.toFixed(3),            unit: 'A', iconClass: 'blue',    delay: 0.05 },
          { label: 'Active Power', value: data.power.toFixed(1),              unit: 'W', iconClass: 'amber',   delay: 0.10 },
          { label: 'Power Factor', value: data.power_factor.toFixed(2),       unit: '',  iconClass: 'emerald', delay: 0.15 },
        ].map(({ label, value, unit, iconClass, delay }) => (
          <motion.div key={label} className="metric-card"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
            <div className={`metric-icon ${iconClass}`}>
              {iconClass === 'cyan' || iconClass === 'amber' ? <Zap size={18} /> : <Activity size={18} />}
            </div>
            <div className="metric-value">{value}<span className="metric-unit">{unit}</span></div>
            <div className="metric-label">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Gauge + Room Status ── */}
      <div className="grid-2" style={{ alignItems: 'stretch' }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title"><Zap size={16} /> Power Gauge</span>
            <span className="live-badge">
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-emerald)',
                display: 'inline-block', animation: 'pulse 2s infinite' }} />
              LIVE
            </span>
          </div>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PowerGauge value={data.power} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Room Status</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Occupancy */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {data.occupancy
                  ? <User size={20} color="var(--accent-emerald)" />
                  : <UserX size={20} color="var(--accent-red)" />}
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Occupancy</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>PIR Motion Sensor</div>
                </div>
              </div>
              <span className={data.occupancy ? 'badge badge-occupied' : 'badge badge-empty'}>
                {data.occupancy ? '● Occupied' : '○ Empty'}
              </span>
            </div>

            {/* NILM / Workload label */}
            <div style={{ padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase',
                letterSpacing: 1, marginBottom: 10 }}>
                {data.source === 'system_metrics' ? 'Workload Detection' : 'NILM Detection'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 24 }}>{data.appliance_icon}</span>
                <div>
                  <div className="appliance-chip" style={{
                    background: `${data.appliance_color}18`,
                    color: data.appliance_color,
                    borderColor: `${data.appliance_color}40`,
                  }}>
                    {data.appliance_label}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {data.source === 'system_metrics'
                      ? 'Based on live CPU load'
                      : 'Random Forest · Confidence >92%'}
                  </div>
                </div>
              </div>
            </div>

            {/* Timestamp */}
            <div style={{ padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase',
                letterSpacing: 1, marginBottom: 8 }}>Last Update</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontFamily: 'JetBrains Mono',
                color: 'var(--accent-amber)' }}>
                {new Date(data.timestamp).toLocaleTimeString()}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {data.source === 'system_metrics' ? '1-second polling' : '3-second demo tick'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── System Metrics panel (live mode only) ── */}
      {data.source === 'system_metrics' && <SystemMetrics data={data} />}
    </div>
  );
}
