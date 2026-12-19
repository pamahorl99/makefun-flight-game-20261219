// main.js — Ember Coast Relay: game loop and state machine.
// Title → flying → (paused) → debrief, with the relay rules from
// missions.js and the flight model from physics.js. Screenshot poses
// (?shot=start|play|end) render one composed frame and stop.

import { renderScene, VIEW } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPause, drawDebrief } from './screens.js';
import { newFlight, stepFlight, judgeLanding } from './physics.js';
import { newMission, checkRing, finishRun, hintFor } from './missions.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { shotPose, parseShot } from './shots.js';
import { terrainHeight } from './world.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const input = makeInput(canvas);
const audio = makeAudio();

let mode = 'title'; // title | play | pause | debrief
let flight = newFlight();
let mission = newMission();
let clock = 0;
let stallBuzzAt = 0;
let toast = '';

function reset() {
  flight = newFlight();
  mission = newMission();
  toast = '';
}

function drawToast() {
  if (!mission.lastEvent || clock - mission.eventAt > 3.4) return;
  const age = clock - mission.eventAt;
  const alpha = age < 0.25 ? age / 0.25 : age > 2.8 ? (3.4 - age) / 0.6 : 1;
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.font = '800 27px system-ui, sans-serif';
  const w = ctx.measureText(mission.lastEvent).width + 56;
  ctx.beginPath(); ctx.roundRect(VIEW.w / 2 - w / 2, 150, w, 52, 26);
  ctx.fillStyle = 'rgba(18,14,34,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center';
  ctx.fillText(mission.lastEvent, VIEW.w / 2, 186);
  ctx.restore();
}

// Wind streaks at the frame edges once the Kestrel is really moving —
// speed you can see, strongest in a dive, gone in the cruise.
function drawSpeedStreaks() {
  if (mode !== 'play' || flight.speed < 88) return;
  const strength = Math.min(1, (flight.speed - 88) / 46);
  ctx.save();
  ctx.strokeStyle = `rgba(255,243,214,${0.16 + strength * 0.3})`;
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const seed = i * 137.5;
    const y = ((seed + clock * (420 + strength * 520)) % VIEW.h);
    const side = i % 2 ? 1 : -1;
    const x = side < 0 ? (seed % 190) : VIEW.w - (seed % 190);
    const len = 26 + strength * 74;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * len * 0.24, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHint() {
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,243,214,0.88)';
  ctx.shadowColor = 'rgba(10,6,24,0.8)'; ctx.shadowBlur = 6;
  ctx.fillText(hintFor(flight, mission), VIEW.w / 2, VIEW.h - 26);
  ctx.shadowBlur = 0;
}

function frame(dt) {
  clock += dt;
  const pressed = input.pressed;

  if (pressed.has('KeyM')) { audio.unlock(); toast = audio.toggleMute() ? 'Sound off' : 'Sound on'; }
  if (mode === 'title') {
    // A slow cinematic drift behind the title card.
    flight.heading += dt * 0.045;
    flight.x += Math.sin(flight.heading) * 34 * dt;
    flight.z += Math.cos(flight.heading) * 34 * dt;
    flight.alt = 520 + Math.sin(clock * 0.4) * 40;
    flight.roll = Math.sin(clock * 0.5) * 0.3;
    if (pressed.has('Space') || pressed.has('Enter') || pressed.has('Pointer')) {
      audio.unlock(); audio.motif(); reset(); mode = 'play';
    }
  } else if (mode === 'play') {
    if (pressed.has('KeyP') || pressed.has('Escape')) mode = 'pause';
    else {
      // Fixed-ish substeps keep the model stable on slow frames.
      const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
      for (let i = 0; i < steps && mode === 'play'; i++) {
        const hit = stepFlight(flight, input, dt / steps);
        const event = checkRing(flight, mission);
        if (event) audio.ring(event.startsWith('Dead centre'));
        if (hit.contact) touchdown(hit);
      }
      if (flight.stalled && clock - stallBuzzAt > 0.55) { audio.stall(); stallBuzzAt = clock; }
      // Scraping the ridge line hurts; a clean miss costs nothing.
      const clearance = flight.alt - terrainHeight(flight.x, flight.z);
      if (clearance < 26 && flight.speed > 60) flight.damage = Math.min(100, flight.damage + dt * 9);
      if (flight.damage >= 100) {
        finishRun(flight, mission, { ok: false, reason: 'The airframe gives up over the coast.' });
        audio.thud(); audio.fanfare(false); mode = 'debrief';
      }
    }
  } else if (mode === 'pause') {
    if (pressed.has('KeyP') || pressed.has('Escape') || pressed.has('Space')) mode = 'play';
    if (pressed.has('KeyR')) { reset(); mode = 'play'; }
  } else if (mode === 'debrief') {
    if (pressed.has('Space') || pressed.has('Enter') || pressed.has('Pointer')) { reset(); mode = 'play'; }
  }
  input.pressed.clear();

  renderScene(ctx, { f: flight, mission, time: clock });
  drawSpeedStreaks();
  if (mode === 'play' || mode === 'pause') {
    drawHud(ctx, flight, mission, clock);
    drawToast(); drawHint();
  }
  if (mode === 'title') drawTitle(ctx, clock);
  if (mode === 'pause') drawPause(ctx);
  if (mode === 'debrief') drawDebrief(ctx, flight, mission);
  if (toast) {
    ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,243,214,0.9)';
    ctx.fillText(toast, VIEW.w - 24, VIEW.h - 24);
  }
  audio.update(flight, mode === 'play');
}

function touchdown(hit) {
  const landing = judgeLanding(flight, hit.sink);
  // A bounced arrival on the strip with rings still out is not the end:
  // if it was gentle and slow, let the player roll and take off again.
  if (landing.ok && mission.next < 8 && flight.speed > 30) {
    flight.damage = Math.min(100, flight.damage + 4);
    mission.lastEvent = 'Touchdown! Roll on and climb back to the relay.';
    mission.eventAt = clock;
    flight.pitch = Math.max(flight.pitch, 0.12);
    return;
  }
  finishRun(flight, mission, landing);
  audio.thud(); audio.fanfare(mission.won);
  mode = 'debrief';
}

// --- boot -------------------------------------------------------------------
const shot = parseShot(location.search);
if (shot) {
  const pose = shotPose(shot);
  mode = pose.mode; flight = pose.flight; mission = pose.mission; clock = pose.time;
  renderScene(ctx, { f: flight, mission, time: clock });
  if (mode === 'play') { drawHud(ctx, flight, mission, clock); drawToast(); drawHint(); }
  if (mode === 'title') drawTitle(ctx, clock);
  if (mode === 'debrief') drawDebrief(ctx, flight, mission);
  document.title = `Ember Coast Relay — ${shot}`;
} else {
  flight = { ...newFlight(), x: -500, z: 1500, alt: 520, heading: 0.32, roll: -0.3 };
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
