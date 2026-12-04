import { COLORS, CANVAS_WIDTH, CANVAS_HEIGHT, FUEL_CAPACITY, MAX_HULL } from './config.js';
import { countSurveyed, countTotal, getDiscoveryLog } from './discoveries.js';
import { TITLE, PLAYING, MISSION_COMPLETE, OUT_OF_FUEL, HULL_DESTROYED } from './world.js';

export function render(ctx, world, input) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Deep space background
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Nebulae background blobs
  drawNebulae(ctx, world.seed);

  // 3-layer parallax starfield
  drawStarfield(ctx, world.seed, world.time);

  if (world.phase === TITLE) {
    drawTitleScreen(ctx);
    return;
  }

  const galaxy = world.galaxy;

  // Orbit Rings as faint dashed circles
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  for (const p of galaxy.planets) {
    ctx.beginPath();
    ctx.arc(galaxy.centerX, galaxy.centerY, p.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(galaxy.centerX, galaxy.centerY, galaxy.station.orbitRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]); // Reset line dash

  // Central Star with Layered Glow & Corona
  const time = performance.now() / 1000;
  const pulseRadius = galaxy.star.radius + Math.sin(time * 2) * 3;

  const outerGlow = ctx.createRadialGradient(galaxy.star.x, galaxy.star.y, 10, galaxy.star.x, galaxy.star.y, galaxy.star.radius * 3.5);
  outerGlow.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
  outerGlow.addColorStop(0.5, 'rgba(249, 115, 22, 0.1)');
  outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(galaxy.star.x, galaxy.star.y, galaxy.star.radius * 3.5, 0, Math.PI * 2);
  ctx.fill();

  const innerGlow = ctx.createRadialGradient(galaxy.star.x, galaxy.star.y, 5, galaxy.star.x, galaxy.star.y, pulseRadius * 1.5);
  innerGlow.addColorStop(0, '#ffffff');
  innerGlow.addColorStop(0.3, '#fef08a');
  innerGlow.addColorStop(0.8, COLORS.star);
  innerGlow.addColorStop(1, 'rgba(234, 179, 8, 0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(galaxy.star.x, galaxy.star.y, pulseRadius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(galaxy.star.x, galaxy.star.y, pulseRadius * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Asteroid Belt
  ctx.fillStyle = COLORS.asteroid;
  for (const ast of galaxy.asteroids) {
    ctx.beginPath();
    ctx.arc(ast.x, ast.y, ast.radius, 0, Math.PI * 2);
    ctx.fill();
    // Tiny specular highlight on asteroids
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(ast.x - 1, ast.y - 1, 2, 2);
    ctx.fillStyle = COLORS.asteroid;
  }

  // Home Station
  ctx.fillStyle = COLORS.station;
  ctx.beginPath();
  ctx.arc(galaxy.station.x, galaxy.station.y, galaxy.station.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Station docking beacon ring
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(galaxy.station.x, galaxy.station.y, galaxy.station.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Anomaly Sites
  for (const anomaly of galaxy.anomalies) {
    const entry = world.discoveries.entries.find(e => e.id === anomaly.id);
    const isFound = entry && entry.found;
    const isSurveyed = entry && entry.surveyed;

    ctx.save();
    ctx.translate(anomaly.x, anomaly.y);
    const pSize = anomaly.radius + Math.sin(performance.now() / 180) * 4;
    
    // Outer glow for anomalies
    ctx.fillStyle = 'rgba(236, 72, 153, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, pSize + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = anomaly.color;
    ctx.beginPath();
    ctx.moveTo(0, -pSize);
    ctx.lineTo(pSize, 0);
    ctx.lineTo(0, pSize);
    ctx.lineTo(-pSize, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    if (isFound) {
      ctx.fillStyle = COLORS.uiText;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isSurveyed ? `[SURVEYED] ${anomaly.name}` : `[ANOMALY] ${anomaly.name}`, anomaly.x, anomaly.y - pSize - 12);
    }
  }

  // Planets (Shaded sphere look + thin atmosphere rim)
  for (const planet of galaxy.planets) {
    const entry = world.discoveries.entries.find(e => e.id === planet.id);
    const isFound = entry && entry.found;
    const isSurveyed = entry && entry.surveyed;

    ctx.save();
    ctx.translate(planet.x, planet.y);

    // Planet Shaded Sphere Gradient (light source towards central star)
    const angleToStar = Math.atan2(galaxy.centerY - planet.y, galaxy.centerX - planet.x);
    const lightX = Math.cos(angleToStar) * (planet.radius * 0.4);
    const lightY = Math.sin(angleToStar) * (planet.radius * 0.4);

    const planetGrad = ctx.createRadialGradient(lightX, lightY, planet.radius * 0.1, 0, 0, planet.radius);
    planetGrad.addColorStop(0, '#ffffff');
    planetGrad.addColorStop(0.3, planet.color);
    planetGrad.addColorStop(1, '#020617');

    ctx.fillStyle = planetGrad;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    // Atmosphere Rim
    const atmColor = isSurveyed ? 'rgba(16, 185, 129, 0.7)' : (isFound ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.25)');
    ctx.strokeStyle = atmColor;
    ctx.lineWidth = isSurveyed ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius + 2, 0, Math.PI * 2);
    ctx.stroke();

    // Survey progress arc
    if (entry && entry.surveyProgress > 0 && !entry.surveyed) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, planet.radius + 7, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * entry.surveyProgress));
      ctx.stroke();
    }

    ctx.restore();

    // Label
    if (isFound) {
      ctx.fillStyle = COLORS.uiText;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      const label = isSurveyed ? `✓ ${planet.name}` : planet.name;
      ctx.fillText(label, planet.x, planet.y - planet.radius - 12);
    }
  }

  // Scan Pulse Effect (Expanding ring with fading trail)
  if (world.scanPulse) {
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${world.scanPulse.alpha})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(world.scanPulse.x, world.scanPulse.y, world.scanPulse.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Secondary fading trail ring
    ctx.strokeStyle = `rgba(14, 165, 233, ${world.scanPulse.alpha * 0.4})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(world.scanPulse.x, world.scanPulse.y, Math.max(0, world.scanPulse.radius - 12), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ship
  drawShip(ctx, world.ship, input);

  // HUD & Minimap with dark translucent backing
  drawHUD(ctx, world);
  drawMinimap(ctx, world);

  // End Screens
  if (world.phase === MISSION_COMPLETE) {
    drawMissionCompleteScreen(ctx, world);
  } else if (world.phase === OUT_OF_FUEL) {
    drawGameOverScreen(ctx, world, 'OUT OF FUEL');
  } else if (world.phase === HULL_DESTROYED) {
    drawGameOverScreen(ctx, world, 'HULL DESTROYED');
  }
}

function drawNebulae(ctx, seed) {
  let s = seed;
  const blobs = [
    { x: 300, y: 200, r: 280, color: 'rgba(126, 34, 206, 0.12)' },
    { x: 1000, y: 600, r: 340, color: 'rgba(14, 165, 233, 0.09)' },
    { x: 700, y: 250, r: 250, color: 'rgba(236, 72, 153, 0.08)' }
  ];
  for (const b of blobs) {
    const grad = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, b.r);
    grad.addColorStop(0, b.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStarfield(ctx, seed, time) {
  // Deterministic 3 parallax layers
  let s = seed;
  // Layer 1: Distant tiny stars
  ctx.fillStyle = '#94a3b8';
  for (let i = 0; i < 90; i++) {
    s = (s * 9301 + 49297) % 233280;
    const x = (s / 233280) * CANVAS_WIDTH;
    s = (s * 9301 + 49297) % 233280;
    const y = (s / 233280) * CANVAS_HEIGHT;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x, y, 1.2, 1.2);
  }

  // Layer 2: Medium glowing stars
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 50; i++) {
    s = (s * 9301 + 49297) % 233280;
    const x = (s / 233280) * CANVAS_WIDTH;
    s = (s * 9301 + 49297) % 233280;
    const y = (s / 233280) * CANVAS_HEIGHT;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(x, y, 2, 2);
  }

  // Layer 3: Bright twinkling stars
  for (let i = 0; i < 20; i++) {
    s = (s * 9301 + 49297) % 233280;
    const x = (s / 233280) * CANVAS_WIDTH;
    s = (s * 9301 + 49297) % 233280;
    const y = (s / 233280) * CANVAS_HEIGHT;
    const twinkle = Math.sin(time * 3 + i) * 0.3 + 0.7;
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fef08a';
    ctx.globalAlpha = twinkle;
    ctx.fillRect(x, y, 2.5, 2.5);
  }
  ctx.globalAlpha = 1.0;
}

function drawShip(ctx, ship, input) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Brighter, multi-tiered thrust flame with flicker
  if (input.isThrust() && ship.fuel > 0) {
    const flicker = Math.random() * 4;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-ship.radius - 14 - flicker, 0);
    ctx.lineTo(-ship.radius, -6);
    ctx.lineTo(-ship.radius, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-ship.radius - 8, 0);
    ctx.lineTo(-ship.radius, -3);
    ctx.lineTo(-ship.radius, 3);
    ctx.closePath();
    ctx.fill();
  }

  // Clearer silhouette / hull body
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(ship.radius + 6, 0);
  ctx.lineTo(-ship.radius - 2, -ship.radius + 1);
  ctx.lineTo(-ship.radius + 4, 0);
  ctx.lineTo(-ship.radius - 2, ship.radius - 1);
  ctx.closePath();
  ctx.fill();

  // Cockpit glass highlight
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(ship.radius - 2, 0);
  ctx.lineTo(ship.radius - 7, -3);
  ctx.lineTo(ship.radius - 7, 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawHUD(ctx, world) {
  ctx.textAlign = 'left';

  // Top-left status panel with dark translucent backing
  ctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
  ctx.fillRect(20, 20, 360, 165);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 360, 165);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('ASTRA SURVEY TELEMETRY', 35, 45);

  // Fuel Bar
  ctx.font = '12px monospace';
  ctx.fillText('FUEL:', 35, 72);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(90, 60, 260, 15);
  const fuelPct = Math.max(0, world.ship.fuel / FUEL_CAPACITY);
  ctx.fillStyle = fuelPct > 0.3 ? '#22c55e' : '#ef4444';
  ctx.fillRect(90, 60, 260 * fuelPct, 15);

  // Hull Bar
  ctx.fillStyle = COLORS.uiText;
  ctx.fillText('HULL:', 35, 98);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(90, 86, 260, 15);
  const hullPct = Math.max(0, world.ship.hull / MAX_HULL);
  ctx.fillStyle = hullPct > 0.3 ? '#38bdf8' : '#ef4444';
  ctx.fillRect(90, 86, 260 * hullPct, 15);

  // Resources
  ctx.fillStyle = COLORS.uiText;
  ctx.fillText(`Minerals: ${world.resources.minerals || 0}`, 35, 126);
  ctx.fillText(`Data: ${world.resources['data cores'] || 0}`, 155, 126);
  ctx.fillText(`Artifacts: ${world.resources.artifacts || 0}`, 265, 126);

  // Mission Progress & Timer
  const surveyed = countSurveyed(world.discoveries);
  const total = countTotal(world.discoveries);
  ctx.fillText(`Surveyed: ${surveyed} / ${total}`, 35, 156);
  const mins = Math.floor(world.time / 60).toString().padStart(2, '0');
  const secs = Math.floor(world.time % 60).toString().padStart(2, '0');
  ctx.fillText(`Time: ${mins}:${secs}`, 240, 156);

  // Discovery Log Panel (Bottom-left) showing the FIVE most recent entries
  ctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
  ctx.fillRect(20, CANVAS_HEIGHT - 240, 440, 215);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(20, CANVAS_HEIGHT - 240, 440, 215);

  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 13px monospace';
  ctx.fillText('RECENT SURVEY LOGS (5 MAX)', 35, CANVAS_HEIGHT - 212);

  const log = getDiscoveryLog(world.discoveries);
  ctx.font = '11px monospace';
  const displayCount = Math.min(5, log.length);
  for (let i = 0; i < displayCount; i++) {
    const item = log[i];
    const yPos = CANVAS_HEIGHT - 188 + (i * 35);
    ctx.fillStyle = COLORS.uiText;
    ctx.fillText(`• ${item.name} (${item.reward})`, 35, yPos);
    ctx.fillStyle = COLORS.uiDim;
    ctx.fillText(item.flavour.substring(0, 56) + '...', 45, yPos + 14);
  }
}

function drawMinimap(ctx, world) {
  ctx.textAlign = 'left';

  const mapSize = 165;
  const mapX = CANVAS_WIDTH - mapSize - 20;
  const mapY = 20;

  ctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
  ctx.fillRect(mapX, mapY, mapSize, mapSize);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(mapX, mapY, mapSize, mapSize);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '10px monospace';
  ctx.fillText('SECTOR MAP', mapX + 12, mapY + 18);

  const galaxy = world.galaxy;
  const scale = 0.1;
  const cx = mapX + mapSize / 2;
  const cy = mapY + mapSize / 2;

  // Star
  ctx.fillStyle = COLORS.star;
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Station
  ctx.fillStyle = COLORS.station;
  ctx.beginPath();
  const stX = cx + (galaxy.station.x - galaxy.centerX) * scale;
  const stY = cy + (galaxy.station.y - galaxy.centerY) * scale;
  ctx.arc(stX, stY, 3, 0, Math.PI * 2);
  ctx.fill();

  // Planets
  for (const p of galaxy.planets) {
    const entry = world.discoveries.entries.find(e => e.id === p.id);
    const px = cx + (p.x - galaxy.centerX) * scale;
    const py = cy + (p.y - galaxy.centerY) * scale;
    ctx.fillStyle = entry && entry.surveyed ? '#10b981' : p.color;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ship
  const sx = cx + (world.ship.x - galaxy.centerX) * scale;
  const sy = cy + (world.ship.y - galaxy.centerY) * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 12, 0.94)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Game Name Large
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 56px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ASTRA SURVEY', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 160);

  // One-line story hook
  ctx.fillStyle = COLORS.uiText;
  ctx.font = '16px monospace';
  ctx.fillText('Explore the uncharted Kestrel Reach. Catalog worlds. Unearth ancient cosmic anomalies.', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 100);

  // Controls box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(CANVAS_WIDTH / 2 - 340, CANVAS_HEIGHT / 2 - 50, 680, 180);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(CANVAS_WIDTH / 2 - 340, CANVAS_HEIGHT / 2 - 50, 680, 180);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('FLIGHT & SURVEY CONTROLS', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 22);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '13px monospace';
  ctx.fillText('W / Arrow Up: Thrust Vessel    |    S / Arrow Down: Reverse Brake', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
  ctx.fillText('A / D or Left / Right: Steer Vessel Orientation', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 38);
  ctx.fillText('SPACE: Scan System (Detect Nearby Bodies)', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 66);
  ctx.fillText('E / Proximity: Survey Worlds & Gather Yields', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 94);

  // Pulsing press ENTER to launch line
  const pulse = Math.sin(performance.now() / 200) * 0.3 + 0.7;
  ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS [ENTER] OR CLICK TO LAUNCH MISSION', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 175);
  ctx.textAlign = 'left';
}

function drawMissionCompleteScreen(ctx, world) {
  ctx.fillStyle = 'rgba(5, 7, 12, 0.95)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MISSION COMPLETE!', CANVAS_WIDTH / 2, 85);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '15px monospace';
  ctx.fillText('All celestial planets and anomalies successfully surveyed.', CANVAS_WIDTH / 2, 115);

  // Large debrief modal box (width 1040, height 520)
  const boxW = 1040;
  const boxH = 520;
  const boxX = (CANVAS_WIDTH - boxW) / 2;
  const boxY = 135;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Left Column: Final Mission Debrief
  const leftX = boxX + 30;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('FINAL MISSION DEBRIEF', leftX, boxY + 35);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '14px monospace';
  ctx.fillText(`Total Score: ${world.score}`, leftX, boxY + 80);
  ctx.fillText(`Surveyed Bodies: ${countSurveyed(world.discoveries)} / ${countTotal(world.discoveries)}`, leftX, boxY + 120);
  ctx.fillText(`Minerals: ${world.resources.minerals || 0}`, leftX, boxY + 160);
  ctx.fillText(`Data Cores: ${world.resources['data cores'] || 0}`, leftX, boxY + 200);
  ctx.fillText(`Artifacts: ${world.resources.artifacts || 0}`, leftX, boxY + 240);
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60);
  ctx.fillText(`Mission Duration: ${mins}m ${secs}s`, leftX, boxY + 280);

  // Vertical separator line
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(boxX + 515, boxY + 20);
  ctx.lineTo(boxX + 515, boxY + boxH - 20);
  ctx.stroke();

  // Right Column: Discovery Log
  const rightX = boxX + 545;
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 16px monospace';
  ctx.fillText('MISSION DISCOVERY LOG', rightX, boxY + 35);

  const log = getDiscoveryLog(world.discoveries);
  ctx.font = '12px monospace';
  const displayCount = Math.min(8, log.length);
  for (let i = 0; i < displayCount; i++) {
    const item = log[i];
    const yPos = boxY + 75 + (i * 52);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`• ${item.name} (${item.reward})`, rightX, yPos);
    ctx.fillStyle = COLORS.uiDim;
    ctx.fillText(item.flavour.substring(0, 68) + '...', rightX + 12, yPos + 18);
  }

  // Restart prompt
  const pulse = Math.sin(performance.now() / 200) * 0.3 + 0.7;
  ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS [R] OR CLICK TO RESTART MISSION', CANVAS_WIDTH / 2, boxY + boxH + 45);
  ctx.textAlign = 'left';
}

function drawGameOverScreen(ctx, world, titleText) {
  ctx.fillStyle = 'rgba(5, 7, 12, 0.95)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(titleText, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 140);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '16px monospace';
  ctx.fillText('Your survey vessel was lost in the Kestrel Reach.', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 90);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(CANVAS_WIDTH / 2 - 260, CANVAS_HEIGHT / 2 - 55, 520, 150);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(CANVAS_WIDTH / 2 - 260, CANVAS_HEIGHT / 2 - 55, 520, 150);

  ctx.fillStyle = COLORS.uiText;
  ctx.font = '14px monospace';
  ctx.fillText(`Discoveries Made: ${countSurveyed(world.discoveries)} / ${countTotal(world.discoveries)}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 12);
  ctx.fillText(`Final Score: ${world.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 25);

  const pulse = Math.sin(performance.now() / 200) * 0.3 + 0.7;
  ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('PRESS [R] OR CLICK TO TRY AGAIN', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 135);
  ctx.textAlign = 'left';
}
