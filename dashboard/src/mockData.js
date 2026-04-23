/**
 * Mock data simulator for demo mode.
 * Generates realistic sensor readings without Firebase.
 */

const APPLIANCE_PROFILES = {
  'Fan':            { power: [40, 75],    voltage: [218, 228], label: 'fan',     icon: '🌀', color: '#38bdf8' },
  'Light (LED)':    { power: [4.5, 16],   voltage: [218, 232], label: 'light',   icon: '💡', color: '#f59e0b' },
  'TV (LED)':       { power: [40, 110],   voltage: [218, 228], label: 'tv',      icon: '📺', color: '#a855f7' },
  'AC (Cooling)':   { power: [900, 1600], voltage: [210, 225], label: 'ac',      icon: '❄️', color: '#6366f1' },
  'Laptop':         { power: [18, 80],    voltage: [218, 229], label: 'laptop',  icon: '💻', color: '#ec4899' },
  'Washing Machine':{ power: [250, 2200], voltage: [215, 228], label: 'washer',  icon: '🌊', color: '#0ea5e9' },
  'Fridge':         { power: [120, 180],  voltage: [215, 228], label: 'fridge',  icon: '🥶', color: '#8b5cf6' },
  'Iron':           { power: [1800, 2200],voltage: [213, 226], label: 'iron',    icon: '🔥', color: '#ef4444' },
  'Phone Charger':  { power: [5, 18],     voltage: [219, 230], label: 'charger', icon: '🔋', color: '#22c55e' },
  'Idle':           { power: [2, 15],     voltage: [220, 232], label: 'idle',    icon: '⚡', color: '#10b981' },
};

const APPLIANCE_KEYS = Object.keys(APPLIANCE_PROFILES);

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function noise(value, pct = 0.03) {
  return value * (1 + (Math.random() - 0.5) * 2 * pct);
}

let currentApplianceIdx = 2; // 'Light (LED)' initially
let cycleTimer = 0;
let occupancy = true;
let occupancyTimer = 0;

export function generateReading() {
  // Cycle appliances every ~20 readings
  cycleTimer++;
  if (cycleTimer > 20 + Math.random() * 10) {
    currentApplianceIdx = Math.floor(Math.random() * APPLIANCE_KEYS.length);
    cycleTimer = 0;
  }

  // Toggle occupancy every ~40-80 readings
  occupancyTimer++;
  if (occupancyTimer > 40 + Math.random() * 40) {
    occupancy = !occupancy;
    occupancyTimer = 0;
  }

  const key = APPLIANCE_KEYS[currentApplianceIdx];
  const profile = APPLIANCE_PROFILES[key];

  const voltage = noise(rand(...profile.voltage));
  const power = noise(rand(...profile.power));
  const current = power / voltage;
  const energy_kwh = (power / 1000) * (5 / 3600); // 5 second window
  const pf = rand(0.85, 0.99);

  return {
    timestamp: Date.now(),
    voltage: parseFloat(voltage.toFixed(2)),
    current: parseFloat(current.toFixed(4)),
    power: parseFloat(power.toFixed(2)),
    energy_kwh: parseFloat(energy_kwh.toFixed(6)),
    power_factor: parseFloat(pf.toFixed(3)),
    occupancy,
    appliance_label: key,
    appliance_icon: profile.icon,
    appliance_color: profile.color,
    device_label: profile.label,
  };
}

export function getApplianceProfiles() {
  return APPLIANCE_PROFILES;
}
