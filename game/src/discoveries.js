import { listSurveyableBodies } from './galaxy.js';
import { SCAN_RADIUS } from './config.js';

export function createDiscoveries(galaxy) {
  const bodies = listSurveyableBodies(galaxy);
  const entries = bodies.map(b => ({
    id: b.id,
    name: b.name,
    type: b.orbitRadius !== undefined ? 'planet' : 'anomaly',
    found: false,
    surveyed: false,
    flavour: b.flavour || b.description || 'Uncharted astronomical anomaly.',
    resourceKind: b.resourceKind || 'minerals',
    resourceAmount: b.resourceAmount || 100,
    surveyProgress: 0,
    radius: b.radius,
    x: b.x,
    y: b.y
  }));

  return {
    entries,
    log: []
  };
}

export function scanSystem(ship, galaxy, discoveries) {
  const newlyFound = [];
  const bodies = listSurveyableBodies(galaxy);

  for (let i = 0; i < discoveries.entries.length; i++) {
    const entry = discoveries.entries[i];
    const body = bodies.find(b => b.id === entry.id);
    if (!body) continue;

    // Sync position in case galaxy updated
    entry.x = body.x;
    entry.y = body.y;

    if (!entry.found) {
      const dx = ship.x - body.x;
      const dy = ship.y - body.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= SCAN_RADIUS) {
        entry.found = true;
        newlyFound.push(entry);
      }
    }
  }

  return newlyFound;
}

export function updateSurvey(ship, galaxy, discoveries, resources, dt, isSurveyActive, onDiscovery) {
  const bodies = listSurveyableBodies(galaxy);
  let nearestBody = null;
  let minDist = Infinity;
  let nearestEntry = null;

  for (let i = 0; i < discoveries.entries.length; i++) {
    const entry = discoveries.entries[i];
    if (entry.surveyed) continue;

    const body = bodies.find(b => b.id === entry.id);
    if (!body) continue;

    entry.x = body.x;
    entry.y = body.y;

    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < minDist) {
      minDist = dist;
      nearestBody = body;
      nearestEntry = entry;
    }
  }

  // Survey range: body radius + 45 pixels
  const surveyRange = nearestBody ? nearestBody.radius + 45 : 0;

  // Reset progress for other unsurveyed bodies if not close
  for (const entry of discoveries.entries) {
    if (entry !== nearestEntry) {
      entry.surveyProgress = Math.max(0, entry.surveyProgress - dt * 2.0);
    }
  }

  if (nearestEntry && minDist <= surveyRange && isSurveyActive) {
    if (!nearestEntry.found) {
      nearestEntry.found = true;
    }

    nearestEntry.surveyProgress += dt / 1.5; // Takes 1.5 seconds to survey

    if (nearestEntry.surveyProgress >= 1.0) {
      nearestEntry.surveyProgress = 1.0;
      nearestEntry.surveyed = true;

      const kind = nearestEntry.resourceKind;
      const amount = nearestEntry.resourceAmount;
      if (resources[kind] !== undefined) {
        resources[kind] += amount;
      } else {
        resources.minerals = (resources.minerals || 0) + amount;
      }

      const logEntry = {
        time: Math.floor(performance.now() / 1000),
        name: nearestEntry.name,
        flavour: nearestEntry.flavour,
        reward: `+${amount} ${kind}`
      };
      discoveries.log.unshift(logEntry);

      if (typeof onDiscovery === 'function') {
        onDiscovery(nearestEntry);
      }

      return nearestEntry;
    }
  } else if (nearestEntry && nearestEntry.surveyProgress > 0 && !isSurveyActive) {
    nearestEntry.surveyProgress = Math.max(0, nearestEntry.surveyProgress - dt * 1.5);
  }

  return null;
}

export function countSurveyed(discoveries) {
  return discoveries.entries.filter(e => e.surveyed).length;
}

export function countTotal(discoveries) {
  return discoveries.entries.length;
}

export function getDiscoveryLog(discoveries) {
  return discoveries.log;
}

export function getLog(discoveries) {
  return discoveries.log;
}
