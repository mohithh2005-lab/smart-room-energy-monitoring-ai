import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Zap, Info, X, Bell, CheckCircle } from 'lucide-react';

const TYPE_CONFIG = {
  warn:   { icon: AlertTriangle, cls: 'warn',   label: 'Warning' },
  danger: { icon: Zap,           cls: 'danger',  label: 'Alert' },
  info:   { icon: Info,          cls: 'info',    label: 'Info' },
};

export default function AlertsCenter({ alerts, onDismiss }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header banner */}
      <div className="card" style={{ borderColor: alerts.length > 0 ? 'rgba(245,158,11,0.3)' : 'var(--border-card)' }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="metric-icon amber" style={{ width: 48, height: 48 }}>
            <Bell size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              {alerts.length === 0 ? 'No Active Alerts' : `${alerts.length} Active Alert${alerts.length > 1 ? 's' : ''}`}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {alerts.length === 0
                ? 'Energy usage is optimal. Room monitoring is active.'
                : 'Energy wastage or anomalies detected. Review below.'}
            </div>
          </div>
          {alerts.length > 0 && (
            <button className="btn btn-ghost" onClick={() => alerts.forEach(a => onDismiss(a.id))}>
              <CheckCircle size={14} />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Alert list */}
      <div className="card">
        <div className="card-header">
          <span className="card-title"><Bell size={16} /> Alert Feed</span>
          <span className="badge badge-amber">{alerts.length} unread</span>
        </div>
        <div className="card-body" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <AnimatePresence>
            {alerts.length === 0 ? (
              <div className="empty-alerts">
                <CheckCircle size={36} color="var(--accent-emerald)" style={{ margin: '0 auto 12px', display: 'block' }} />
                <p>All clear — no energy wastage events detected.</p>
              </div>
            ) : (
              alerts.map(alert => {
                const cfg = TYPE_CONFIG[alert.type] || TYPE_CONFIG.info;
                const Icon = cfg.icon;
                return (
                  <motion.div
                    key={alert.id}
                    className={`alert-item ${cfg.cls}`}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16, height: 0, padding: 0, margin: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className={`alert-icon ${cfg.cls}`}>
                      <Icon size={16} />
                    </div>
                    <div className="alert-content">
                      <div className="alert-title">{alert.title}</div>
                      <div className="alert-desc">{alert.desc}</div>
                      <div className="alert-time">{alert.time}</div>
                    </div>
                    <button className="alert-dismiss" onClick={() => onDismiss(alert.id)} title="Dismiss">
                      <X size={14} />
                    </button>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Alert legend */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Alert Rules</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { icon: <AlertTriangle size={14} />, cls: 'warn', title: 'Energy Wastage', desc: 'Appliance ON + PIR sensor detects no occupancy for &gt;1 reading' },
              { icon: <Zap size={14} />, cls: 'danger', title: 'High Consumption', desc: 'Power draw &gt;800W detected (e.g. AC running)' },
              { icon: <Info size={14} />, cls: 'info', title: 'System Info', desc: 'NILM model re-identification, relay state changes' },
            ].map(rule => (
              <div key={rule.title} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div className={`alert-icon ${rule.cls}`} style={{ flexShrink: 0 }}>{rule.icon}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{rule.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}
                    dangerouslySetInnerHTML={{ __html: rule.desc }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
