// hud.js — lit instruments around the chase view: airspeed and altimeter
// tapes, a heading ribbon, throttle/fuel/damage bars, the objective card
// with a bearing arrow, a coast minimap, and warning lamps that mean it.

import { WORLD, terrainHeight, compassName, clamp } from './world.js';
import { VIEW } from './render.js';

const INK = '#fff3d6', DIM = 'rgba(255,243,214,0.66)', AMBER = '#ffb347';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(18,14,34,0.58)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
}
function label(ctx, text, x, y, size = 13, col = DIM, align = 'left', weight = 600) {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(text, x, y);
}

function tape(ctx, x, y, w, h, value, step, fmt, title) {
  panel(ctx, x, y, w, h);
  label(ctx, title, x + w / 2, y + 22, 12, DIM, 'center');
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 30, w - 8, h - 40, 8); ctx.clip();
  const pxPerStep = 36; // one labelled step every 36 px, whatever the units
  const base = Math.round(value / step) * step;
  for (let v = base - step * 6; v <= base + step * 6; v += step) {
    const yy = y + h / 2 + 12 - ((v - value) / step) * pxPerStep;
    if (yy < y + 28 || yy > y + h - 8) continue;
    ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 12, yy); ctx.lineTo(x + 26, yy); ctx.stroke();
    label(ctx, fmt(v), x + w - 10, yy + 5, 14, INK, 'right');
  }
  ctx.restore();
  // centre readout chip
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 4, w - 12, 34, 8);
  ctx.fillStyle = 'rgba(255,179,71,0.92)'; ctx.fill();
  label(ctx, fmt(value), x + w / 2, y + h / 2 + 20, 21, '#2a1608', 'center', 800);
}

function headingRibbon(ctx, f) {
  const w = 520, x = VIEW.w / 2 - w / 2, y = 18, h = 52;
  panel(ctx, x, y, w, h);
  const deg = ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 6, y + 4, w - 12, h - 8, 10); ctx.clip();
  for (let d = Math.floor((deg - 70) / 15) * 15; d <= deg + 70; d += 15) {
    const xx = VIEW.w / 2 + (d - deg) * 3.4;
    const norm = ((d % 360) + 360) % 360;
    const major = norm % 45 === 0;
    ctx.strokeStyle = major ? AMBER : 'rgba(255,243,214,0.55)';
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath(); ctx.moveTo(xx, y + h - 8); ctx.lineTo(xx, y + h - (major ? 22 : 15)); ctx.stroke();
    if (major) label(ctx, compassName(norm), xx, y + 24, 16, norm === 0 ? AMBER : INK, 'center', 800);
    else if (norm % 30 === 0) label(ctx, String(norm / 10).padStart(2, '0'), xx, y + 22, 11, DIM, 'center');
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(VIEW.w / 2 - 9, y + 2); ctx.lineTo(VIEW.w / 2 + 9, y + 2);
  ctx.lineTo(VIEW.w / 2, y + 15); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(VIEW.w / 2 - 34, y + h - 2, 68, 26, 8);
  ctx.fillStyle = 'rgba(255,179,71,0.94)'; ctx.fill();
  label(ctx, `${String(Math.round(deg)).padStart(3, '0')}°`, VIEW.w / 2, y + h + 17, 17, '#2a1608', 'center', 800);
}

function bar(ctx, x, y, w, frac, col, title, text) {
  label(ctx, title, x, y - 6, 12, DIM);
  label(ctx, text, x + w, y - 6, 13, INK, 'right', 700);
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * clamp(frac, 0, 1)), 13, 6);
  ctx.fillStyle = col; ctx.fill();
}

function minimap(ctx, f, mission) {
  const w = 196, h = 196, x = VIEW.w - w - 22, y = VIEW.h - h - 22;
  panel(ctx, x, y, w, h, 16);
  label(ctx, 'EMBER COAST', x + 14, y + 24, 12, DIM);
  const mx = (wx) => x + 14 + ((wx + 11500) / 19500) * (w - 28);
  const mz = (wz) => y + h - 14 - ((wz + 2500) / 17500) * (h - 48);
  // sea first, then the coastline blob sampled from the real heightfield
  ctx.beginPath(); ctx.roundRect(x + 8, y + 34, w - 16, h - 42, 10);
  ctx.fillStyle = 'rgba(38,92,124,0.85)'; ctx.fill();
  ctx.fillStyle = 'rgba(127,156,70,0.9)';
  for (let gx = -11400; gx <= 7900; gx += 700) for (let gz = -2400; gz <= 15000; gz += 700) {
    if (terrainHeight(gx, gz) > 4) ctx.fillRect(mx(gx) - 4, mz(gz) - 4, 8, 8);
  }
  ctx.fillStyle = '#ffd166'; ctx.fillRect(mx(0) - 2, mz(0) - 8, 4, 16); // runway
  WORLD.rings.forEach((ring, i) => {
    ctx.strokeStyle = i < mission.next ? '#7bf1a8' : i === mission.next ? AMBER : 'rgba(255,243,214,0.55)';
    ctx.lineWidth = i === mission.next ? 2.6 : 1.6;
    ctx.beginPath(); ctx.arc(mx(ring.x), mz(ring.z), i === mission.next ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
  });
  // the Kestrel as a heading wedge
  ctx.save(); ctx.translate(mx(f.x), mz(f.z)); ctx.rotate(f.heading);
  ctx.fillStyle = '#fff3d6'; ctx.shadowColor = AMBER; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 8); ctx.lineTo(0, 4); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function objectiveCard(ctx, f, mission) {
  const x = 22, y = 18, w = 330, h = 104;
  panel(ctx, x, y, w, h, 16);
  const done = mission.next >= WORLD.rings.length;
  const target = done ? { ...WORLD.runway, alt: 60 } : WORLD.rings[mission.next];
  label(ctx, done ? 'FINAL LEG — LAND AT' : `RING ${mission.next + 1} OF ${WORLD.rings.length}`, x + 16, y + 28, 12, AMBER, 'left', 800);
  label(ctx, target.name, x + 16, y + 56, 24, INK, 'left', 800);
  const dist = Math.hypot(target.x - f.x, target.z - f.z);
  const altDelta = Math.round(target.alt - f.alt);
  label(ctx, `${(dist / 1000).toFixed(1)} km · ${altDelta >= 0 ? 'climb' : 'descend'} ${Math.abs(altDelta)} m`,
    x + 16, y + 84, 15, DIM);
  // bearing arrow relative to the nose
  const bearing = Math.atan2(target.x - f.x, target.z - f.z);
  let rel = bearing - f.heading;
  ctx.save(); ctx.translate(x + w - 44, y + 52); ctx.rotate(rel);
  ctx.fillStyle = AMBER; ctx.shadowColor = AMBER; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(11, 14); ctx.lineTo(0, 6); ctx.lineTo(-11, 14); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,190,120,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(x + w - 44, y + 52, 32, 0, Math.PI * 2); ctx.stroke();
  // ring pips
  WORLD.rings.forEach((_, i) => {
    ctx.fillStyle = i < mission.next ? '#7bf1a8' : i === mission.next ? AMBER : 'rgba(255,243,214,0.28)';
    ctx.beginPath(); ctx.arc(x + 20 + i * 22, y + h + 16, 6, 0, Math.PI * 2); ctx.fill();
  });
}

function lamps(ctx, f, time) {
  const warnings = [];
  if (f.stalled) warnings.push(['STALL', '#ff5a4e']);
  if (f.fuel < 18) warnings.push(['LOW FUEL', '#ffb347']);
  if (f.damage > 55) warnings.push(['AIRFRAME', '#ff5a4e']);
  const clearance = f.alt - terrainHeight(f.x, f.z);
  if (clearance < 130 && f.vy < -6) warnings.push(['PULL UP', '#ff5a4e']);
  warnings.forEach(([text, col], i) => {
    if (Math.sin(time * 7 + i) < -0.25) return; // blink
    const w = 150, x = VIEW.w / 2 - w / 2, y = 92 + i * 46;
    ctx.beginPath(); ctx.roundRect(x, y, w, 38, 10);
    ctx.fillStyle = 'rgba(40,8,12,0.78)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    label(ctx, text, VIEW.w / 2, y + 26, 19, col, 'center', 800);
  });
}

export function drawHud(ctx, f, mission, time) {
  headingRibbon(ctx, f);
  objectiveCard(ctx, f, mission);
  tape(ctx, 22, VIEW.h / 2 - 150, 104, 300, f.speed * 1.944, 10,
    (v) => String(Math.max(0, Math.round(v))), 'KNOTS');
  tape(ctx, VIEW.w - 126, VIEW.h / 2 - 150, 104, 300, f.alt * 3.281, 200,
    (v) => String(Math.max(0, Math.round(v))), 'FEET');
  // vertical speed, small and honest
  label(ctx, `${f.vy >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(f.vy * 196.85))} fpm`,
    VIEW.w - 74, VIEW.h / 2 + 182, 14, f.vy < -9 ? '#ff8fa3' : DIM, 'center', 700);
  const bx = 22, bw = 250;
  bar(ctx, bx, VIEW.h - 118, bw, f.throttle, AMBER, 'THROTTLE', `${Math.round(f.throttle * 100)}%`);
  bar(ctx, bx, VIEW.h - 78, bw, f.fuel / 100, f.fuel < 18 ? '#ff5a4e' : '#7bf1a8', 'FUEL', `${Math.round(f.fuel)}%`);
  bar(ctx, bx, VIEW.h - 38, bw, 1 - f.damage / 100, f.damage > 55 ? '#ff5a4e' : '#8ecae6', 'AIRFRAME', `${Math.round(100 - f.damage)}%`);
  minimap(ctx, f, mission);
  lamps(ctx, f, time);
  // score + clock, top right
  panel(ctx, VIEW.w - 252, 18, 230, 64, 14);
  label(ctx, 'SCORE', VIEW.w - 232, 42, 12, DIM);
  label(ctx, String(mission.score).padStart(6, '0'), VIEW.w - 42, 58, 30, INK, 'right', 800);
  const mm = String(Math.floor(f.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(f.time % 60)).padStart(2, '0');
  label(ctx, `${mm}:${ss}`, VIEW.w - 232, 68, 15, AMBER, 'left', 700);
}
