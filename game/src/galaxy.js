import { createRNG } from './random.js';
import { COLORS, PLANET_COUNT, ANOMALY_COUNT, RESOURCE_KINDS } from './config.js';

const PLANET_NAMES = [
  'Aethelgard', 'Borealis Prime', 'Caelum Minor', 'Duskwater',
  'Emberveil', 'Frostspire', 'Gildoria', 'Helios Deep', 'Icarus Reach', 'Jovian Whisper'
];

const TERRAIN_TYPES = [
  'Cratered Highlands', 'Silica Dunes', 'Cryo-Glaciers', 'Basaltic Plains',
  'Subsurface Oceans', 'Iron-Rich Mesas', 'Storm-Swept Valleys'
];

const FLAVOUR_TEXTS = [
  'Echoes of ancient tectonic activity resonate through the seismic sensors.',
  'Atmospheric trace gases indicate dormant prebiotic chemistry.',
  'Crystal lattice formations hint at high-pressure crystallization events.',
  'Magnetic anomalies distort long-range telemetry signatures.',
  'Subglacial thermal plumes suggest persistent internal heating.',
  'Eroded river networks point to a wetter climatic epoch in the past.',
  'Dense metallic crust deposits create localized gravity fluctuations.'
];

const ANOMALY_NAMES = [
  'Echo-9 Relic Array', 'Vortex Singularity Point', 'Obsidian Monolith Cluster'
];

export function buildGalaxy(seed) {
  const rng = createRNG(seed);
  const centerX = 1280 / 2;
  const centerY = 800 / 2;

  const star = {
    name: 'Kestrel Prime',
    x: centerX,
    y: centerY,
    radius: 65,
    color: COLORS.star
  };

  const station = {
    name: 'Halcyon Gate',
    x: centerX + 180,
    y: centerY,
    radius: 30,
    orbitRadius: 180,
    orbitSpeed: 0.15,
    orbitAngle: 0,
    color: COLORS.station
  };

  const planets = [];
  const planetNamesShuffled = [...PLANET_NAMES];
  for (let i = planetNamesShuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [planetNamesShuffled[i], planetNamesShuffled[j]] = [planetNamesShuffled[j], planetNamesShuffled[i]];
  }

  let minOrbit = 260;
  for (let i = 0; i < PLANET_COUNT; i++) {
    const orbitRadius = minOrbit + i * 95 + rng.range(-15, 15);
    const orbitSpeed = (0.3 / Math.sqrt(orbitRadius)) * (rng.next() > 0.5 ? 1 : -1) * 1.5;
    const orbitAngle = rng.range(0, Math.PI * 2);
    const size = rng.range(18, 35);
    const color = COLORS.planets[i % COLORS.planets.length];
    const terrain = TERRAIN_TYPES[i % TERRAIN_TYPES.length];
    const flavour = FLAVOUR_TEXTS[i % FLAVOUR_TEXTS.length];
    const resourceKind = RESOURCE_KINDS[Math.floor(rng.next() * RESOURCE_KINDS.length)];
    const resourceAmount = Math.floor(rng.range(50, 300));

    planets.push({
      id: `planet_${i}`,
      name: planetNamesShuffled[i] || `Planet-${i + 1}`,
      orbitRadius,
      orbitSpeed,
      orbitAngle,
      radius: size,
      color,
      terrain,
      resourceKind,
      resourceAmount,
      flavour,
      surveyed: false,
      x: centerX + Math.cos(orbitAngle) * orbitRadius,
      y: centerY + Math.sin(orbitAngle) * orbitRadius
    });
  }

  const asteroids = [];
  const asteroidCount = 45;
  for (let i = 0; i < asteroidCount; i++) {
    const dist = rng.range(680, 850);
    const angle = rng.range(0, Math.PI * 2);
    asteroids.push({
      x: centerX + Math.cos(angle) * dist,
      y: centerY + Math.sin(angle) * dist,
      radius: rng.range(6, 16),
      driftAngle: rng.range(0, Math.PI * 2),
      driftSpeed: rng.range(2, 6)
    });
  }

  const anomalies = [];
  for (let i = 0; i < ANOMALY_COUNT; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(380, 750);
    anomalies.push({
      id: `anomaly_${i}`,
      name: ANOMALY_NAMES[i] || `Anomaly-Delta-${i + 1}`,
      x: centerX + Math.cos(angle) * dist,
      y: centerY + Math.sin(angle) * dist,
      radius: 16,
      color: COLORS.anomaly,
      scanned: false,
      description: 'Unidentified energy signature radiating pulsing chronological distortions.'
    });
  }

  return {
    centerX,
    centerY,
    star,
    station,
    planets,
    asteroids,
    anomalies
  };
}

export function updateGalaxy(galaxy, dt) {
  galaxy.station.orbitAngle += galaxy.station.orbitSpeed * dt;
  galaxy.station.x = galaxy.centerX + Math.cos(galaxy.station.orbitAngle) * galaxy.station.orbitRadius;
  galaxy.station.y = galaxy.centerY + Math.sin(galaxy.station.orbitAngle) * galaxy.station.orbitRadius;

  for (const p of galaxy.planets) {
    p.orbitAngle += p.orbitSpeed * dt;
    p.x = galaxy.centerX + Math.cos(p.orbitAngle) * p.orbitRadius;
    p.y = galaxy.centerY + Math.sin(p.orbitAngle) * p.orbitRadius;
  }

  for (const a of galaxy.asteroids) {
    a.driftAngle += 0.2 * dt;
    a.x += Math.cos(a.driftAngle) * a.driftSpeed * dt;
    a.y += Math.sin(a.driftAngle) * a.driftSpeed * dt;
  }
}

export function getPlanetById(galaxy, id) {
  return galaxy.planets.find(p => p.id === id);
}

export function listSurveyableBodies(galaxy) {
  return [...galaxy.planets, ...galaxy.anomalies];
}

export function findNearestSurveyable(galaxy, x, y) {
  const bodies = listSurveyableBodies(galaxy);
  let nearest = null;
  let minDist = Infinity;

  for (const b of bodies) {
    const dx = b.x - x;
    const dy = b.y - y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < minDist) {
      minDist = dist;
      nearest = b;
    }
  }

  return { body: nearest, distance: minDist };
}
