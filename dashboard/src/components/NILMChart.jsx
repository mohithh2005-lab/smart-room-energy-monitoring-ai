import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Cpu } from 'lucide-react';

const COLORS = {
  'fan':   '#38bdf8',
  'light': '#f59e0b',
  'tv':    '#a855f7',
  'ac':    '#6366f1',
  'idle':  '#10b981',
  'other': '#64748b',
};

const LABELS = {
  'fan':   '🌀 Fan',
  'light': '💡 Light',
  'tv':    '📺 TV',
  'ac':    '❄️ AC',
  'idle':  '⚡ Standby',
  'other': '🔌 Other',
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const { name, value, percent } = payload[0];
    return (
      <div style={{
        background: 'rgba(8,13,26,0.95)',
        border: '1px solid rgba(99,179,237,0.2)',
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: 12,
      }}>
        <p style={{ color: '#f0f4ff', fontWeight: 600 }}>{LABELS[name] || name}</p>
        <p style={{ color: '#94a3b8', fontFamily: 'JetBrains Mono' }}>{value.toFixed(1)} W avg</p>
        <p style={{ color: '#38bdf8' }}>{(percent * 100).toFixed(1)}%</p>
      </div>
    );
  }
  return null;
};

const CustomLegend = ({ data }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 8 }}>
    {data.map(d => (
      <div key={d.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 10, height: 10, borderRadius: 2, background: d.color, display: 'inline-block', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{LABELS[d.name] || d.name}</span>
        </div>
        <span style={{ fontSize: 12, fontFamily: 'JetBrains Mono', color: 'var(--text-muted)' }}>{d.value.toFixed(1)}W</span>
      </div>
    ))}
  </div>
);

export default function NILMChart({ history }) {
  // Aggregate average power per appliance device_label
  const applianceData = useMemo(() => {
    const map = {};
    history.forEach(r => {
      const key = r.device_label || 'other';
      if (!map[key]) map[key] = { total: 0, count: 0 };
      map[key].total += r.power;
      map[key].count++;
    });
    return Object.entries(map)
      .map(([name, v]) => ({ name, value: v.total / v.count, color: COLORS[name] || COLORS.other }))
      .sort((a, b) => b.value - a.value);
  }, [history]);

  // Readings breakdown table
  const countMap = useMemo(() => {
    const m = {};
    history.forEach(r => {
      const k = r.appliance_label || 'Unknown';
      m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [history]);

  if (history.length < 2) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
        <p style={{ color: 'var(--text-muted)' }}>Collecting data for NILM analysis…</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="grid-2" style={{ alignItems: 'stretch' }}>
        {/* Pie Chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title"><Cpu size={16} /> Energy by Appliance</span>
            <span className="badge badge-cyan">NILM</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 200, height: 200, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={applianceData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                      paddingAngle={3} dataKey="value" nameKey="name" stroke="none">
                      {applianceData.map(entry => (
                        <Cell key={entry.name} fill={entry.color}
                          style={{ filter: `drop-shadow(0 0 6px ${entry.color}80)` }} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <CustomLegend data={applianceData} />
            </div>
          </div>
        </div>

        {/* Detection breakdown */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Detection Log</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{history.length} readings</span>
          </div>
          <div className="card-body" style={{ padding: '8px 24px' }}>
            {countMap.map(([label, count]) => {
              const profile = history.find(r => r.appliance_label === label);
              const color = profile?.appliance_color || '#64748b';
              const pct = ((count / history.length) * 100).toFixed(1);
              return (
                <div key={label} className="nilm-row">
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', minWidth: 120 }}>{label}</span>
                  <div className="nilm-bar-wrap">
                    <div className="nilm-bar" style={{ width: `${pct}%`, background: color }} />
                  </div>
                  <span className="energy-tag">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Insights */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">AI Insights</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
            {[
              {
                label: 'Most Active', value: countMap[0]?.[0] || '—',
                desc: `${((countMap[0]?.[1] || 0) / history.length * 100).toFixed(0)}% of readings`,
                color: 'var(--accent-cyan)'
              },
              {
                label: 'Avg Power',
                value: `${(history.reduce((s, r) => s + r.power, 0) / history.length || 0).toFixed(1)} W`,
                desc: 'Rolling average',
                color: 'var(--accent-amber)'
              },
              {
                label: 'Wastage Events',
                value: history.filter(r => !r.occupancy && r.power > 10).length,
                desc: 'Device on, room empty',
                color: 'var(--accent-red)'
              }
            ].map(item => (
              <div key={item.label} style={{
                padding: 16, background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)'
              }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>{item.label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: item.color, fontFamily: 'JetBrains Mono' }}>{item.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
