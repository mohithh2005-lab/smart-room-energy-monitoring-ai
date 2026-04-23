import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'rgba(8,13,26,0.95)',
        border: '1px solid rgba(99,179,237,0.2)',
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: 12,
        backdropFilter: 'blur(16px)',
      }}>
        <p style={{ color: '#94a3b8', marginBottom: 6 }}>{label}</p>
        {payload.map(p => (
          <p key={p.dataKey} style={{ color: p.color, fontFamily: 'JetBrains Mono', fontSize: 13 }}>
            {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</strong>
            {p.dataKey === 'power' ? ' W' : p.dataKey === 'voltage' ? ' V' : p.dataKey === 'current' ? ' A' : ''}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function EnergyHistory({ history }) {
  const displayData = history.slice(-40); // last ~2 min

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Power Over Time */}
      <div className="card">
        <div className="card-header">
          <span className="card-title"><TrendingUp size={16} /> Power Consumption Over Time</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Last {displayData.length} readings</span>
        </div>
        <div className="card-body">
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
                <defs>
                  <linearGradient id="powerGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false}
                  interval={Math.floor(displayData.length / 6)} />
                <YAxis tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `${v}W`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="power" name="Power" stroke="#38bdf8" strokeWidth={2}
                  fill="url(#powerGrad)" dot={false} activeDot={{ r: 4, fill: '#38bdf8' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Voltage & Current */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Voltage (V)</span>
          </div>
          <div className="card-body">
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={displayData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false}
                    interval={Math.floor(displayData.length / 5)} />
                  <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false}
                    domain={['dataMin - 5', 'dataMax + 5']} tickFormatter={v => `${v}V`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="voltage" name="Voltage" stroke="#6366f1" strokeWidth={2}
                    dot={false} activeDot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Current (A)</span>
          </div>
          <div className="card-body">
            <div style={{ height: 180 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={displayData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false}
                    interval={Math.floor(displayData.length / 5)} />
                  <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `${v.toFixed(2)}A`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="current" name="Current" stroke="#a855f7" strokeWidth={2}
                    dot={false} activeDot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
