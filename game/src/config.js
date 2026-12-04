export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const PHYSICS_STEP = 1 / 60;

export const SHIP_THRUST = 250;
export const SHIP_TURN_RATE = 3.5;
export const SHIP_MAX_SPEED = 450;
export const SHIP_BRAKE_DRAG = 2.0;
export const SHIP_DRAG = 0.99;

export const FUEL_CAPACITY = 100;
export const FUEL_BURN_RATE = 20;

export const MAX_HULL = 100;

export const SCAN_RADIUS = 180;
export const SCAN_COOLDOWN = 1.0;

export const PLANET_COUNT = 7;
export const ANOMALY_COUNT = 3;

export const RESOURCE_KINDS = ['minerals', 'data cores', 'artifacts'];

export const COLORS = {
  background: '#05070c',
  star: '#facc15',
  station: '#38bdf8',
  planets: [
    '#dc2626', // Rust Red
    '#14b8a6', // Teal
    '#8b5cf6', // Violet
    '#38bdf8', // Ice Blue
    '#f59e0b', // Amber
    '#10b981', // Green
    '#64748b'  // Grey
  ],
  asteroid: '#94a3b8',
  anomaly: '#ec4899',
  uiText: '#f8fafc',
  uiDim: '#64748b',
  accent: '#38bdf8'
};
