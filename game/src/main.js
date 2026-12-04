import { createInput } from './input.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { countSurveyed } from './discoveries.js';
import { PHYSICS_STEP } from './config.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);

  // Check URL query parameters for screenshot staging
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');

  let world;
  if (shot) {
    world = stageShot(shot);
    render(ctx, world, input);
    window.astraDebug = {
      world,
      phase: () => world.phase,
      surveyed: () => countSurveyed(world.discoveries),
      resources: () => world.resources
    };
    return;
  }

  // Normal game initialization
  const randomSeed = Math.floor(Math.random() * 1000000);
  world = createWorld(randomSeed);

  // Web Audio API sound synthesis with distinct pitches for scan beep & discovery chime
  let audioCtx = null;
  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playScanSound() {
    initAudio();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.18);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(now + 0.18);
    } catch (e) {
      // Ignore audio restriction errors
    }
  }

  function playDiscoverySound() {
    initAudio();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      // Ascending harmonic chime for discovery
      [659.25, 880, 1318.5]; // E5, A5, E6
      const freqs = [659.25, 880, 1318.5];
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.15, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.25);
      });
    } catch (e) {
      // Ignore audio errors
    }
  }

  // Expose debug object on window
  window.astraDebug = {
    world,
    phase: () => world.phase,
    surveyed: () => countSurveyed(world.discoveries),
    resources: () => world.resources
  };

  let lastTime = performance.now();
  let accumulator = 0;

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    accumulator += dt;

    while (accumulator >= PHYSICS_STEP) {
      updateWorld(world, input, PHYSICS_STEP);

      // Check audio events triggered during update
      if (world.audioEvents && world.audioEvents.scan) {
        playScanSound();
      }
      if (world.audioEvents && world.audioEvents.discovery) {
        playDiscoverySound();
      }

      accumulator -= PHYSICS_STEP;
    }

    render(ctx, world, input);
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    initAudio();
    if (e.code === 'KeyR' && world.phase !== 'playing' && world.phase !== 'title') {
      world.galaxy = createWorld(Math.floor(Math.random() * 1000000)).galaxy;
    }
  });

  canvas.addEventListener('click', () => {
    initAudio();
  });

  requestAnimationFrame(loop);
});
