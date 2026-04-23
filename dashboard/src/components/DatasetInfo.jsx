import React from 'react';
import { Database, FileJson, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const APPLIANCES = [
  { name: 'Fan', count: 2700, pct: '18.0%' },
  { name: 'Light (LED)', count: 2700, pct: '18.0%' },
  { name: 'AC', count: 1800, pct: '12.0%' },
  { name: 'TV', count: 1800, pct: '12.0%' },
  { name: 'Laptop', count: 1500, pct: '10.0%' },
  { name: 'Washing Machine', count: 1200, pct: '8.0%' },
  { name: 'Fridge', count: 1200, pct: '8.0%' },
  { name: 'Iron', count: 900, pct: '6.0%' },
  { name: 'Phone Charger', count: 600, pct: '4.0%' },
  { name: 'Idle', count: 600, pct: '4.0%' },
];

export default function DatasetInfo() {
  return (
    <div className="dataset-container">
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <Database size={24} color="var(--accent-emerald)" />
          <h3>AI Training Dataset</h3>
        </div>
        <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
          This system uses a custom-built, 15,000-row energy dataset modeled after real-world power signatures from the <strong>iAWE (Indian Dataset for Ambient Water and Energy)</strong> research paper and UCI Machine Learning Repository.
        </p>
        <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span className="badge" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8' }}>
            <FileJson size={14} style={{ marginRight: 6 }} />
            15,000 Samples
          </span>
          <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
            <CheckCircle size={14} style={{ marginRight: 6 }} />
            10 Appliance Classes
          </span>
          <span className="badge" style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7' }}>
            <CheckCircle size={14} style={{ marginRight: 6 }} />
            Random Forest (83.3% Acc)
          </span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h4 style={{ marginBottom: 16, color: 'var(--text-primary)' }}>Appliance Distribution</h4>
          <div className="distribution-list">
            {APPLIANCES.map((app, i) => (
              <motion.div 
                key={app.name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                style={{ 
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)'
                }}
              >
                <span style={{ fontSize: 14 }}>{app.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{app.count} rows</span>
                  <span style={{ 
                    fontSize: 12, fontWeight: 600, color: '#38bdf8',
                    background: 'rgba(56, 189, 248, 0.1)', padding: '2px 6px', borderRadius: 4 
                  }}>
                    {app.pct}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="card">
          <h4 style={{ marginBottom: 16, color: 'var(--text-primary)' }}>Feature Engineering</h4>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5 }}>
            The AI model uses the following calculated features to build unique "fingerprints" for each appliance:
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            <li style={{ padding: '8px 0' }}>• <strong>Apparent Power (VA)</strong>: Voltage × Current</li>
            <li style={{ padding: '8px 0' }}>• <strong>Reactive Power (VAR)</strong>: √(Apparent² - Real²)</li>
            <li style={{ padding: '8px 0' }}>• <strong>Power Factor</strong>: Real Power / Apparent Power</li>
            <li style={{ padding: '8px 0' }}>• <strong>V/I Ratio</strong>: Current / Voltage</li>
            <li style={{ padding: '8px 0' }}>• <strong>Log Power</strong>: Handles large variances (e.g. AC vs LED)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
