// shots.js — deterministic screenshot poses (?shot=start|play|end&seed=1).
// Each pose parks the Kestrel in a composed moment of the real game —
// same renderer, same HUD, no mock-ups — so the cover shots are honest.

import { WORLD } from './world.js';

export function shotPose(name) {
  if (name === 'start') {
    return {
      mode: 'title',
      flight: { x: -500, z: 1500, alt: 520, heading: 0.32, speed: 84, throttle: 0.72,
        pitch: 0.06, roll: -0.34, vy: 4, fuel: 96, damage: 0, stalled: false, time: 0, distance: 0 },
      mission: { next: 0, score: 0, ringsHit: 0, perfect: 0, lastEvent: '', eventAt: -10 },
      time: 2.4,
    };
  }
  if (name === 'end') {
    return {
      mode: 'debrief',
      flight: { x: 60, z: 520, alt: 130, heading: -0.08, speed: 52, throttle: 0.3,
        pitch: -0.04, roll: 0.1, vy: -2, fuel: 31, damage: 8, stalled: false, time: 372, distance: 28400 },
      mission: { next: 8, score: 7410, ringsHit: 8, perfect: 3, finished: true, won: true,
        verdict: 'A feather. The tower applauds.',
        breakdown: { fuelBonus: 186, hullBonus: 368, timeBonus: 156 },
        lastEvent: '', eventAt: -10 },
      time: 5.1,
    };
  }
  // play: banked toward Pine Shelf, ring ahead, coast and river below,
  // every instrument lit and a score already on the board.
  const ring = WORLD.rings[2];
  return {
    mode: 'play',
    flight: { x: ring.x + 130, z: ring.z - 980, alt: ring.alt - 34, heading: -0.13,
      speed: 96, throttle: 0.78, pitch: 0.1, roll: -0.42, vy: 6.5,
      fuel: 71, damage: 6, stalled: false, time: 148, distance: 11900 },
    mission: { next: 2, score: 2150, ringsHit: 2, perfect: 1,
      lastEvent: 'Gullwater Bend threaded. +780', eventAt: 146.5 },
    time: 148,
  };
}

export function parseShot(search) {
  const q = new URLSearchParams(search);
  const shot = q.get('shot');
  return ['start', 'play', 'end'].includes(shot) ? shot : null;
}
