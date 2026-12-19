// missions.js — the relay itself: eight ember rings in order, scored for
// centre hits and pace, then the landing that decides whether the run
// counts. Fuel and damage are the quiet antagonists throughout.

import { WORLD, clamp } from './world.js';

export function newMission() {
  return {
    next: 0, score: 0, ringsHit: 0, perfect: 0,
    lastEvent: '', eventAt: -10, finished: false, won: false, verdict: '',
  };
}

function announce(m, text, time) { m.lastEvent = text; m.eventAt = time; }

// Returns an event string when a ring is threaded this step, else ''.
export function checkRing(f, m) {
  if (m.next >= WORLD.rings.length) return '';
  const ring = WORLD.rings[m.next];
  const dx = f.x - ring.x, dz = f.z - ring.z, da = f.alt - ring.alt;
  const dist = Math.hypot(dx, dz, da);
  if (dist > ring.r * 0.92) return '';
  const centre = 1 - dist / (ring.r * 0.92);
  const points = 400 + Math.round(centre * 600);
  m.score += points;
  m.ringsHit += 1;
  if (centre > 0.72) m.perfect += 1;
  m.next += 1;
  const text = centre > 0.72
    ? `Dead centre through ${ring.name}! +${points}`
    : `${ring.name} threaded. +${points}`;
  announce(m, text, f.time);
  if (m.next >= WORLD.rings.length) {
    announce(m, 'All eight rings! Bring her home to Ember Field 36.', f.time);
  }
  return text;
}

export function finishRun(f, m, landing) {
  m.finished = true;
  m.won = landing.ok && m.next >= WORLD.rings.length;
  if (landing.ok) {
    const fuelBonus = Math.round(f.fuel) * 6;
    const hullBonus = Math.round(100 - f.damage) * 4;
    const timeBonus = Math.max(0, 900 - Math.round(f.time) * 2);
    m.score += 1200 + fuelBonus + hullBonus + timeBonus;
    m.verdict = landing.reason;
    m.breakdown = { fuelBonus, hullBonus, timeBonus };
  } else {
    m.verdict = landing.reason;
    m.breakdown = { fuelBonus: 0, hullBonus: 0, timeBonus: 0 };
  }
  if (m.next < WORLD.rings.length && landing.ok) {
    m.verdict = 'Down safely, but the relay was left unfinished.';
  }
  return m;
}

export function rankFor(score, won) {
  if (!won) return 'Relay incomplete';
  if (score >= 8200) return 'Ember Ace';
  if (score >= 6800) return 'Coast Runner';
  if (score >= 5200) return 'Ring Keeper';
  return 'Dusk Courier';
}

// A gentle hint line that teaches while you fly.
export function hintFor(f, m) {
  if (m.next >= WORLD.rings.length) {
    return f.speed > 80
      ? 'Throttle back (S) and line up on the lit strip — land slow, land flat.'
      : 'Wings level, gentle sink, aim for the threshold bars.';
  }
  const ring = WORLD.rings[m.next];
  const da = ring.alt - f.alt;
  if (f.fuel < 20) return 'Fuel is thin — ease the throttle and fly the short line.';
  if (f.stalled) return 'Stall! Nose down, throttle up, let the speed build.';
  if (Math.abs(da) > 260) return da > 0 ? `${ring.name} sits higher — climb early, keep speed.` : `${ring.name} is below you — descend gently, watch the speed.`;
  return 'Follow the amber arrow; thread the hoop, not the rim.';
}
export { clamp };
