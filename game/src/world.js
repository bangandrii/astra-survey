import { buildGalaxy, updateGalaxy } from './galaxy.js';
import { createShip, updateShip, checkCollision, getShipSpeed, isOutOfFuel, refuelShip } from './ship.js';
import { createDiscoveries, scanSystem, updateSurvey, countSurveyed, countTotal } from './discoveries.js';
import { hashString } from './random.js';

export const TITLE = 'title';
export const PLAYING = 'playing';
export const MISSION_COMPLETE = 'mission_complete';
export const OUT_OF_FUEL = 'out_of_fuel';
export const HULL_DESTROYED = 'hull_destroyed';

export const PHASES = {
  TITLE,
  PLAYING,
  MISSION_COMPLETE,
  OUT_OF_FUEL,
  HULL_DESTROYED
};

export function createWorld(seed = 1) {
  const numericSeed = typeof seed === 'number' ? seed : hashString(String(seed));
  const galaxy = buildGalaxy(numericSeed);
  const ship = createShip(galaxy.station);
  const discoveries = createDiscoveries(galaxy);

  return {
    seed: numericSeed,
    galaxy,
    ship,
    discoveries,
    resources: {
      minerals: 0,
      'data cores': 0,
      artifacts: 0
    },
    time: 0,
    score: 0,
    phase: TITLE,
    scanPulse: null,
    audioEvents: {
      scan: false,
      discovery: false
    }
  };
}

export function startMission(world) {
  world.phase = PLAYING;
  world.time = 0;
  world.score = 0;
  world.resources = { minerals: 0, 'data cores': 0, artifacts: 0 };
  world.ship = createShip(world.galaxy.station);
  world.discoveries = createDiscoveries(world.galaxy);
}

export function restartWorld(world, seed) {
  const newSeed = seed !== undefined ? (typeof seed === 'number' ? seed : hashString(String(seed))) : world.seed;
  world.seed = newSeed;
  world.galaxy = buildGalaxy(newSeed);
  world.ship = createShip(world.galaxy.station);
  world.discoveries = createDiscoveries(world.galaxy);
  world.resources = { minerals: 0, 'data cores': 0, artifacts: 0 };
  world.time = 0;
  world.score = 0;
  world.phase = TITLE;
  world.scanPulse = null;
  world.audioEvents = { scan: false, discovery: false };
}

export function calculateScore(world) {
  const surveyed = countSurveyed(world.discoveries);
  const total = countTotal(world.discoveries);
  const surveyScore = surveyed * 500;
  const resourceScore = (world.resources.minerals || 0) * 2 +
                        (world.resources['data cores'] || 0) * 10 +
                        (world.resources.artifacts || 0) * 50;
  const timeBonus = Math.max(0, 3000 - Math.floor(world.time * 5));
  const completionBonus = surveyed === total ? 5000 : 0;
  
  return surveyScore + resourceScore + timeBonus + completionBonus;
}

// Grace rule: ship is never destroyed by a single gentle bump.
// Only impacts above speed threshold damage hull.
function handleCollision(ship, circle) {
  const speed = getShipSpeed(ship);
  const prevHull = ship.hull;
  const collided = checkCollision(ship, circle);
  if (collided && speed < 80) {
    // Gentle bump grace rule: 0 hull damage for slow impacts
    ship.hull = prevHull;
  }
}

export function updateWorld(world, input, dt) {
  // Clear transient audio triggers each frame
  world.audioEvents.scan = false;
  world.audioEvents.discovery = false;

  if (world.phase === TITLE) {
    if (input.wasConfirmPressed() || (input.consumeClick() !== null)) {
      startMission(world);
    }
    return;
  }

  if (world.phase === MISSION_COMPLETE || world.phase === OUT_OF_FUEL || world.phase === HULL_DESTROYED) {
    if (input.wasConfirmPressed() || (input.consumeClick() !== null)) {
      restartWorld(world);
    }
    return;
  }

  if (world.phase === PLAYING) {
    // Mission timer increments only while playing (stops when mission ends)
    world.time += dt;

    // Update Galaxy & Ship (fuel burn pauses while docked is handled in updateShip / docked state)
    updateGalaxy(world.galaxy, dt);
    updateShip(world.ship, input, dt, world.galaxy.station);

    // Station Docking / Refuel & Repair
    const stationDx = world.ship.x - world.galaxy.station.x;
    const stationDy = world.ship.y - world.galaxy.station.y;
    const stationDist = Math.sqrt(stationDx * stationDx + stationDy * stationDy);
    if (stationDist <= world.galaxy.station.radius + world.ship.radius + 6) {
      refuelShip(world.ship);
      world.ship.docked = true;
    }

    // Collisions with Star (using grace rule)
    const starDx = world.ship.x - world.galaxy.star.x;
    const starDy = world.ship.y - world.galaxy.star.y;
    const starDist = Math.sqrt(starDx * starDx + starDy * starDy);
    if (starDist < world.galaxy.star.radius + world.ship.radius) {
      handleCollision(world.ship, world.galaxy.star);
    }

    // Collisions with Planets (using grace rule)
    for (const p of world.galaxy.planets) {
      const pdx = world.ship.x - p.x;
      const pdy = world.ship.y - p.y;
      if (Math.sqrt(pdx * pdx + pdy * pdy) < p.radius + world.ship.radius) {
        handleCollision(world.ship, p);
      }
    }

    // Collisions with Asteroids (using grace rule)
    for (const a of world.galaxy.asteroids) {
      const adx = world.ship.x - a.x;
      const ady = world.ship.y - a.y;
      if (Math.sqrt(adx * adx + ady * ady) < a.radius + world.ship.radius) {
        handleCollision(world.ship, a);
      }
    }

    // Scan action (Space)
    if (input.wasScanPressed()) {
      scanSystem(world.ship, world.galaxy, world.discoveries);
      world.scanPulse = {
        x: world.ship.x,
        y: world.ship.y,
        radius: 15,
        maxRadius: 190,
        alpha: 1.0
      };
      world.audioEvents.scan = true;
    }

    // Update Scan Pulse animation
    if (world.scanPulse) {
      world.scanPulse.radius += dt * 380;
      world.scanPulse.alpha -= dt * 2.2;
      if (world.scanPulse.alpha <= 0 || world.scanPulse.radius >= world.scanPulse.maxRadius) {
        world.scanPulse = null;
      }
    }

    // Survey action
    const isSurveyHeld = input.wasSurveyPressed() || true;
    updateSurvey(
      world.ship,
      world.galaxy,
      world.discoveries,
      world.resources,
      dt,
      isSurveyHeld,
      (entry) => {
        world.audioEvents.discovery = true;
      }
    );

    // End conditions check
    if (world.ship.hull <= 0) {
      world.phase = HULL_DESTROYED;
      world.score = calculateScore(world);
      return;
    }

    if (isOutOfFuel(world.ship) && !world.ship.docked) {
      world.phase = OUT_OF_FUEL;
      world.score = calculateScore(world);
      return;
    }

    if (countSurveyed(world.discoveries) === countTotal(world.discoveries)) {
      world.phase = MISSION_COMPLETE;
      world.score = calculateScore(world);
      return;
    }
  }
}
