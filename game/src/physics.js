// physics.js — a forgiving but honest little flight model.
// Throttle sets thrust; speed chases it with drag; climbing bleeds speed,
// diving buys it back. Bank to turn, mind the stall, watch the fuel gauge:
// full throttle is fast and thirsty, a gentle cruise sips.

import { WORLD, terrainHeight, clamp } from './world.js';

export function newFlight() {
  return {
    x: WORLD.start.x, z: WORLD.start.z, alt: WORLD.start.alt,
    heading: WORLD.start.heading, // radians, 0 = north, clockwise
    speed: 62,                     // m/s
    throttle: 0.62, pitch: 0, roll: 0, vy: 0,
    fuel: 100, damage: 0, grounded: false, stalled: false,
    time: 0, distance: 0,
  };
}

const STALL_SPEED = 34;
const MAX_SPEED = 138;

export function stepFlight(f, input, dt) {
  f.time += dt;
  // --- controls ---------------------------------------------------------
  if (input.throttleUp) f.throttle = clamp(f.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) f.throttle = clamp(f.throttle - dt * 0.55, 0, 1);
  const pitchTarget = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + (input.mousePitch || 0);
  const rollTarget = ((input.rollRight ? 1 : 0) - (input.rollLeft ? 1 : 0) + (input.mouseRoll || 0)) * 1.05;
  f.pitch += (clamp(pitchTarget, -1, 1) * 0.52 - f.pitch) * Math.min(1, dt * 3.2);
  f.roll += (clamp(rollTarget, -1.15, 1.15) - f.roll) * Math.min(1, dt * 4.2);

  // --- energy -----------------------------------------------------------
  const thrust = f.fuel > 0 ? f.throttle : 0;
  const drag = 0.00042 * f.speed * f.speed + 1.6;
  const gravityAlongPath = Math.sin(f.pitch) * 9.81 * 1.9;
  f.speed = clamp(f.speed + (thrust * 26 - drag - gravityAlongPath) * dt, 0, MAX_SPEED);
  f.stalled = f.speed < STALL_SPEED && !f.grounded;
  if (f.stalled) f.pitch -= dt * 0.55; // nose drops, as it should

  // Banked turn: rate grows with bank, eases off at very high speed.
  const turnRate = Math.sin(f.roll) * 0.62 * clamp(70 / Math.max(f.speed, 30), 0.55, 1.35);
  f.heading += turnRate * dt;

  // --- motion -----------------------------------------------------------
  const lift = clamp((f.speed - 26) / 46, 0, 1.25);
  f.vy = Math.sin(f.pitch) * f.speed * 0.82 + (lift - 0.72) * 7;
  if (f.stalled) f.vy -= 16;
  f.x += Math.sin(f.heading) * f.speed * dt;
  f.z += Math.cos(f.heading) * f.speed * dt;
  f.alt += f.vy * dt;
  f.distance += f.speed * dt;
  f.x = clamp(f.x, -WORLD.bounds, WORLD.bounds);
  f.z = clamp(f.z, -6000, WORLD.bounds + 4000);

  // --- fuel: thirsty at full chat, frugal in the cruise -----------------
  f.fuel = clamp(f.fuel - dt * (0.22 + thrust * thrust * 1.5), 0, 100);

  // --- ground -----------------------------------------------------------
  const ground = terrainHeight(f.x, f.z);
  const clearance = f.alt - ground;
  f.grounded = false;
  if (clearance <= 6) {
    f.alt = ground + 6;
    return { contact: true, sink: -f.vy, ground };
  }
  return { contact: false, clearance, ground };
}

// Judge a touchdown: on the strip, aligned, gentle and slow enough?
export function judgeLanding(f, sinkRate) {
  const r = WORLD.runway;
  const onStrip = Math.abs(f.x - r.x) < r.width * 0.9 && f.z > r.z - r.length / 2 && f.z < r.z + r.length / 2;
  let dh = Math.abs(((f.heading * 180 / Math.PI) % 360 + 360) % 360);
  if (dh > 180) dh = 360 - dh;
  const aligned = dh < 28 || dh > 152;
  if (!onStrip) return { ok: false, reason: 'Down away from the strip — the marsh wins this one.' };
  if (!aligned) return { ok: false, reason: 'Across the runway, not along it. The fence sends its regards.' };
  if (sinkRate > 11) return { ok: false, reason: 'Too hard a arrival — the undercarriage folds.' };
  if (f.speed > 82) return { ok: false, reason: 'Far too fast to stop before the harbour wall.' };
  const grade = sinkRate < 3.5 && f.speed < 58 ? 'A feather. The tower applauds.' :
    sinkRate < 6 ? 'Firm, tidy, home.' : 'Bounced once, but home is home.';
  return { ok: true, reason: grade };
}
