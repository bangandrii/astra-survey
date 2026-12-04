import { createWorld, startMission, MISSION_COMPLETE, TITLE, PLAYING } from './world.js';
import { scanSystem, countTotal } from './discoveries.js';
import { PHYSICS_STEP } from './config.js';

export function stageShot(sceneName) {
  const world = createWorld(1);

  if (sceneName === 'start') {
    world.phase = TITLE;
    return world;
  }

  // Start mission for active gameplay scenes
  startMission(world);

  if (sceneName === 'play') {
    // Steer ship and step forward for mid-flight shot
    for (let i = 0; i < 45; i++) {
      const target = world.galaxy.planets[0];
      if (target) {
        const dx = target.x - world.ship.x;
        const dy = target.y - world.ship.y;
        const targetAngle = Math.atan2(dy, dx);
        world.ship.angle = targetAngle;
      }
      world.ship.fuel = 85;
      // Simulate movement without full input object
      world.ship.x += Math.cos(world.ship.angle) * 120 * PHYSICS_STEP;
      world.ship.y += Math.sin(world.ship.angle) * 120 * PHYSICS_STEP;
      world.time += PHYSICS_STEP;
    }
    world.resources.minerals = 350;
    world.resources['data cores'] = 50;
    world.time = 42;
    if (world.discoveries.entries[0]) {
      world.discoveries.entries[0].found = true;
      world.discoveries.entries[0].surveyed = true;
      world.discoveries.entries[0].surveyProgress = 1.0;
      world.discoveries.log.unshift({
        time: 15,
        name: world.discoveries.entries[0].name,
        flavour: world.discoveries.entries[0].flavour,
        reward: `+${world.discoveries.entries[0].resourceAmount} ${world.discoveries.entries[0].resourceKind}`
      });
    }
    if (world.discoveries.entries[1]) {
      world.discoveries.entries[1].found = true;
      world.discoveries.log.unshift({
        time: 30,
        name: world.discoveries.entries[1].name,
        flavour: world.discoveries.entries[1].flavour,
        reward: `+${world.discoveries.entries[1].resourceAmount} ${world.discoveries.entries[1].resourceKind}`
      });
    }
    world.phase = PLAYING;
  } else if (sceneName === 'scan') {
    // Position ship near planet 0 and trigger scan
    const planet = world.galaxy.planets[0];
    if (planet) {
      world.ship.x = planet.x - 100;
      world.ship.y = planet.y;
      world.ship.angle = 0;
    }
    scanSystem(world.ship, world.galaxy, world.discoveries);
    world.scanPulse = {
      x: world.ship.x,
      y: world.ship.y,
      radius: 65,
      maxRadius: 180,
      alpha: 0.85
    };
    world.phase = PLAYING;
  } else if (sceneName === 'finish') {
    // Survey all bodies and set mission complete screen
    for (const entry of world.discoveries.entries) {
      entry.found = true;
      entry.surveyed = true;
      entry.surveyProgress = 1.0;
      world.discoveries.log.unshift({
        time: 120,
        name: entry.name,
        flavour: entry.flavour,
        reward: `+${entry.resourceAmount} ${entry.resourceKind}`
      });
    }
    world.resources.minerals = 1250;
    world.resources['data cores'] = 350;
    world.resources.artifacts = 3;
    world.time = 145;
    world.score = 14850;
    world.phase = MISSION_COMPLETE;
  }

  return world;
}
