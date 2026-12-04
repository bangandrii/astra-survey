import { SHIP_THRUST, SHIP_TURN_RATE, SHIP_MAX_SPEED, SHIP_BRAKE_DRAG, SHIP_DRAG, FUEL_CAPACITY, FUEL_BURN_RATE, MAX_HULL } from './config.js';

export function createShip(station) {
  return {
    x: station.x,
    y: station.y + station.radius + 20,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: FUEL_CAPACITY,
    hull: MAX_HULL,
    radius: 12,
    docked: true,
    inventory: {
      minerals: 0,
      'data cores': 0,
      artifacts: 0
    }
  };
}

export function updateShip(ship, input, dt, station) {
  if (ship.docked) {
    if (input.isThrust() || input.isTurnLeft() || input.isTurnRight()) {
      ship.docked = false;
    } else {
      ship.x = station.x;
      ship.y = station.y + station.radius + 15;
      ship.vx = 0;
      ship.vy = 0;
      return;
    }
  }

  if (input.isTurnLeft()) {
    ship.angle -= SHIP_TURN_RATE * dt;
  }
  if (input.isTurnRight()) {
    ship.angle += SHIP_TURN_RATE * dt;
  }

  const pushing = input.isThrust();
  if (pushing && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_RATE * dt);
  }

  if (input.isBrake()) {
    ship.vx *= Math.max(0, 1 - SHIP_BRAKE_DRAG * dt);
    ship.vy *= Math.max(0, 1 - SHIP_BRAKE_DRAG * dt);
  }

  ship.vx *= SHIP_DRAG;
  ship.vy *= SHIP_DRAG;

  const currentSpeed = getShipSpeed(ship);
  if (currentSpeed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / currentSpeed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / currentSpeed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
}

export function getShipSpeed(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

export function isOutOfFuel(ship) {
  return ship.fuel <= 0;
}

export function refuelShip(ship) {
  ship.fuel = FUEL_CAPACITY;
  ship.hull = Math.min(MAX_HULL, ship.hull + 20);
}

export function checkCollision(ship, circle) {
  const dx = ship.x - circle.x;
  const dy = ship.y - circle.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const minDist = ship.radius + circle.radius;

  if (dist < minDist) {
    const overlap = minDist - dist;
    const nx = dx / (dist || 1);
    const ny = dy / (dist || 1);

    ship.x += nx * overlap;
    ship.y += ny * overlap;

    const speed = getShipSpeed(ship);
    const impactDamage = Math.min(40, Math.max(5, Math.floor(speed * 0.1)));
    ship.hull = Math.max(0, ship.hull - impactDamage);

    const dot = ship.vx * nx + ship.vy * ny;
    if (dot < 0) {
      ship.vx -= 1.5 * dot * nx;
      ship.vy -= 1.5 * dot * ny;
    }

    return true;
  }
  return false;
}
