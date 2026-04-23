/**
 * useEnergyData.js
 * ─────────────────────────────────────────────────────────────────
 * Priority:
 *   1. ws://localhost:8765  — real system power (power_server.py)
 *   2. Demo / mock mode    — random realistic readings (fallback)
 *
 * dataSource:  'connecting' | 'live' | 'demo'
 */

import { useState, useEffect, useRef } from 'react';
import { generateReading } from '../mockData';

const WS_URL       = 'ws://localhost:8765';
const MAX_HISTORY  = 120;   // 2 minutes at 1 s intervals (live) or 6 min at 3 s (demo)
const RECONNECT_MS = 5000;  // retry WebSocket every 5 s
const MOCK_TICK_MS = 3000;  // demo refresh rate

export function useEnergyData() {
  const [latestReading, setLatestReading] = useState(null);
  const [history,       setHistory]       = useState([]);
  const [alerts,        setAlerts]        = useState([]);
  const [relayState,    setRelayState]    = useState({ fan: false, light: false });
  const [connected,     setConnected]     = useState(false);
  const [dataSource,    setDataSource]    = useState('connecting');

  const alertIdRef       = useRef(0);
  const wsRef            = useRef(null);
  const mockIntervalRef  = useRef(null);
  const reconnectTimerRef = useRef(null);

  // ── Public: dismiss an alert ──────────────────────────────────────────────
  const dismissAlert = (id) =>
    setAlerts(prev => prev.filter(a => a.id !== id));

  // ── Effect: boot connection logic once ────────────────────────────────────
  useEffect(() => {

    // Internal helpers defined inside effect so they share stable closures
    const addAlert = (type, title, desc) => {
      const id = ++alertIdRef.current;
      setAlerts(prev =>
        [{ id, type, title, desc, time: new Date().toLocaleTimeString() }, ...prev]
          .slice(0, 20)
      );
    };

    const processReading = (reading) => {
      setLatestReading(reading);
      setHistory(prev => {
        const entry = {
          ...reading,
          time: new Date(reading.timestamp).toLocaleTimeString(),
        };
        return [...prev, entry].slice(-MAX_HISTORY);
      });

      // ── Alert rules ───────────────────────────────────────────────────────
      // Energy wastage: room empty but device still drawing power
      if (!reading.occupancy && reading.power > 10) {
        addAlert('warn', 'Energy Wastage Detected',
          `${reading.appliance_label} ON but room unoccupied — ${reading.power.toFixed(1)} W`);
      }
      // Very high draw
      if (reading.power > 800) {
        addAlert('danger', 'High Power Consumption',
          `${reading.appliance_label} drawing ${reading.power.toFixed(0)} W`);
      }
      // Battery critical (live mode only)
      if (
        reading.source === 'system_metrics' &&
        reading.battery_percent != null &&
        reading.battery_percent < 15 &&
        !reading.plugged_in
      ) {
        addAlert('warn', 'Battery Critical',
          `Battery at ${reading.battery_percent} % — plug in immediately`);
      }
    };

    // ── Mock / demo mode ─────────────────────────────────────────────────────
    const startMock = () => {
      if (mockIntervalRef.current) return;   // already running
      setConnected(true);
      setDataSource('demo');
      processReading(generateReading());     // immediate first tick
      mockIntervalRef.current = setInterval(
        () => processReading(generateReading()),
        MOCK_TICK_MS
      );
    };

    const stopMock = () => {
      if (mockIntervalRef.current) {
        clearInterval(mockIntervalRef.current);
        mockIntervalRef.current = null;
      }
    };

    // ── WebSocket connection ─────────────────────────────────────────────────
    const connect = () => {
      // Bail if already connected
      if (wsRef.current?.readyState === WebSocket.OPEN) return;

      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          console.info('[SmartEnergy] ✓ Connected to system power server');
          stopMock();
          setConnected(true);
          setDataSource('live');
        };

        ws.onmessage = ({ data }) => {
          try { processReading(JSON.parse(data)); } catch { /* ignore malformed */ }
        };

        ws.onerror = () => {
          console.warn('[SmartEnergy] WebSocket error — will retry');
        };

        ws.onclose = () => {
          console.info('[SmartEnergy] WebSocket closed — falling back to demo mode');
          setConnected(false);
          startMock();
          // Schedule reconnection attempt
          reconnectTimerRef.current = setTimeout(connect, RECONNECT_MS);
        };

      } catch {
        console.warn('[SmartEnergy] WebSocket unavailable — running in demo mode');
        startMock();
      }
    };

    connect();

    // Cleanup on unmount
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;   // suppress reconnect on intentional close
        wsRef.current.close();
      }
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      stopMock();
    };
  }, []); // run once

  return {
    latestReading,
    history,
    alerts,
    relayState,
    setRelayState,
    dismissAlert,
    connected,
    dataSource,
  };
}
