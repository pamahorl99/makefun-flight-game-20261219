// render.js — chase-camera pseudo-3D over the Ember Coast at golden hour.
// Terrain is a camera-space mesh draped over the analytic heightfield:
// far rows first, each quad shaded by height, water, fields and slope.
// Rings, the runway, trees, houses and clouds are projected the same way.

import { WORLD, terrainHeight, fieldTone, scatterInCell, clamp } from './world.js';
import { drawAircraft } from './aircraft.js';

export const VIEW = { w: 1280, h: 800 };

export function makeCamera(f) {
  const back = 150, up = 46;
  return {
    x: f.x - Math.sin(f.heading) * back,
    z: f.z - Math.cos(f.heading) * back,
    alt: f.alt + up,
    heading: f.heading, pitch: f.pitch,
    fx: Math.sin(f.heading), fz: Math.cos(f.heading),   // forward
    rx: Math.cos(f.heading), rz: -Math.sin(f.heading),  // right
  };
}

// Project a world point. Returns null behind the camera.
export function project(cam, x, z, alt) {
  const dx = x - cam.x, dz = z - cam.z;
  const d = dx * cam.fx + dz * cam.fz;
  if (d < 24) return null;
  const l = dx * cam.rx + dz * cam.rz;
  const focal = 760;
  const horizon = VIEW.h * 0.46 + cam.pitch * 330;
  return {
    x: VIEW.w / 2 + (l / d) * focal,
    y: horizon - ((alt - cam.alt) / d) * focal,
    d, scale: focal / d,
  };
}

function sky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#2b3a6e'); g.addColorStop(0.34, '#7a5a9e');
  g.addColorStop(0.52, '#e97b63'); g.addColorStop(0.62, '#ffb26b');
  g.addColorStop(0.7, '#ffd9a0'); g.addColorStop(1, '#f7a56b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // low sun, west of frame, with a halo
  const sx = VIEW.w * 0.2, sy = VIEW.h * 0.5;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 330);
  halo.addColorStop(0, 'rgba(255,236,190,0.95)');
  halo.addColorStop(0.18, 'rgba(255,190,110,0.55)');
  halo.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  // early stars up top
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % VIEW.w, y = (i * 97.7) % (VIEW.h * 0.3);
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  void time;
}

function groundColour(x, z, h, slope) {
  if (h < 4) { // sea and river: dusk teal with a sunset lane
    const glint = Math.max(0, 1 - Math.abs(x + 4200) / 2600);
    return `rgb(${34 + glint * 120 | 0},${96 + glint * 60 | 0},${128 - glint * 20 | 0})`;
  }
  if (h < 26) return '#d9b878';                       // sand / shore
  if (h > 1050) return '#e8e2ea';                     // snowy crown
  if (h > 760) return slope > 0.5 ? '#7d6a72' : '#8a7a6a'; // rock
  if (h < 300 && fieldTone(x, z) > 0.42) {            // patchwork fields
    const tones = ['#a8a04c', '#7f9c46', '#c2a95a', '#6d8f4e', '#b5894a'];
    return tones[Math.floor(fieldTone(x, z) * tones.length) % tones.length];
  }
  const t = clamp(h / 760, 0, 1);
  const r = 62 + t * 78, g = 128 - t * 30, b = 58 + t * 14;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function terrain(ctx, cam) {
  const rows = [];
  for (let i = 0; i <= 30; i++) rows.push(90 * Math.pow(1.24, i)); // 90 m … ~13 km
  const cols = 25, half = 1.35; // lateral spread as a multiple of distance
  const grid = rows.map((d) => {
    const pts = [];
    for (let j = 0; j <= cols; j++) {
      const l = ((j / cols) * 2 - 1) * d * half;
      const wx = cam.x + cam.fx * d + cam.rx * l;
      const wz = cam.z + cam.fz * d + cam.rz * l;
      const h = Math.max(terrainHeight(wx, wz), 0);
      pts.push({ p: project(cam, wx, wz, h), wx, wz, h });
    }
    return pts;
  });
  for (let i = rows.length - 2; i >= 0; i--) {
    for (let j = 0; j < cols; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], e = grid[i + 1][j];
      if (!a.p || !b.p || !c.p || !e.p) continue;
      const h = (a.h + c.h) / 2;
      const slope = Math.abs(c.h - a.h) / Math.max(1, rows[i + 1] - rows[i]);
      ctx.fillStyle = groundColour((a.wx + c.wx) / 2, (a.wz + c.wz) / 2, h, slope);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(e.p.x, e.p.y);
      ctx.closePath(); ctx.fill();
      // sunset haze swallows distance, so far hills melt into the sky
      const haze = clamp((rows[i] - 2600) / 11000, 0, 0.62);
      if (haze > 0.01) { ctx.fillStyle = `rgba(247,165,107,${haze})`; ctx.fill(); }
      // faint facet line sells the low-poly relief
      ctx.strokeStyle = 'rgba(40,30,60,0.10)'; ctx.lineWidth = 1; ctx.stroke();
    }
  }
}

function dressing(ctx, cam, f) {
  // Trees and cottages in the cells around the aircraft, near ones only.
  const cell = 700, R = 3;
  const cx = Math.floor(f.x / cell), cz = Math.floor(f.z / cell);
  const items = [];
  for (let ix = cx - R; ix <= cx + R; ix++) for (let iz = cz - R; iz <= cz + R; iz++) {
    for (const s of scatterInCell(ix, iz, 7)) {
      const wx = s.x * cell, wz = s.z * cell;
      const h = terrainHeight(wx, wz);
      if (h < 18 || h > 720) continue;
      const p = project(cam, wx, wz, h);
      if (p && p.d < 3400) items.push({ p, h, kind: s.kind, size: s.size });
    }
  }
  items.sort((a, b) => b.p.d - a.p.d);
  for (const it of items) {
    const s = clamp(it.p.scale, 0.02, 2.4) * it.size;
    if (it.kind > 0.86) { // cottage with a lit window
      ctx.fillStyle = '#f3e2c2'; ctx.fillRect(it.p.x - 14 * s, it.p.y - 16 * s, 28 * s, 16 * s);
      ctx.fillStyle = '#a63d2a';
      ctx.beginPath(); ctx.moveTo(it.p.x - 17 * s, it.p.y - 16 * s);
      ctx.lineTo(it.p.x, it.p.y - 30 * s); ctx.lineTo(it.p.x + 17 * s, it.p.y - 16 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 8 * s;
      ctx.fillRect(it.p.x - 4 * s, it.p.y - 11 * s, 8 * s, 8 * s); ctx.shadowBlur = 0;
    } else { // pine: trunk + two dark tiers
      ctx.fillStyle = '#5a3d28'; ctx.fillRect(it.p.x - 1.6 * s, it.p.y - 10 * s, 3.2 * s, 10 * s);
      ctx.fillStyle = it.kind > 0.5 ? '#2e5d3a' : '#38684a';
      for (let t = 0; t < 2; t++) {
        const w = (15 - t * 4.5) * s, top = it.p.y - (30 + t * 13) * s, base = it.p.y - (8 + t * 12) * s;
        ctx.beginPath(); ctx.moveTo(it.p.x - w, base); ctx.lineTo(it.p.x, top);
        ctx.lineTo(it.p.x + w, base); ctx.closePath(); ctx.fill();
      }
    }
  }
}

function runway(ctx, cam, time, active) {
  const r = WORLD.runway;
  const corners = [
    [r.x - r.width / 2, r.z - r.length / 2], [r.x + r.width / 2, r.z - r.length / 2],
    [r.x + r.width / 2, r.z + r.length / 2], [r.x - r.width / 2, r.z + r.length / 2],
  ].map(([x, z]) => project(cam, x, z, 44));
  if (corners.some((p) => !p)) return;
  ctx.beginPath();
  corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = '#3c3f4a'; ctx.fill();
  ctx.strokeStyle = '#f6e7c8'; ctx.lineWidth = 2; ctx.stroke();
  // centreline dashes + threshold bars
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  for (let z = r.z - r.length / 2 + 90; z < r.z + r.length / 2 - 60; z += 150) {
    const a = project(cam, r.x, z, 45), b = project(cam, r.x, z + 70, 45);
    if (a && b) { ctx.lineWidth = clamp(a.scale * 3, 1, 7); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // edge lights, pulsing when the landing is the live objective
  for (let z = r.z - r.length / 2; z <= r.z + r.length / 2; z += 150) {
    for (const sx of [-1, 1]) {
      const p = project(cam, r.x + sx * (r.width / 2 + 8), z, 46);
      if (!p) continue;
      const glow = active ? 0.65 + Math.sin(time * 5 + z / 90) * 0.35 : 0.8;
      ctx.fillStyle = `rgba(255,209,102,${glow})`;
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 4, 1.6, 6), 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
}

function rings(ctx, cam, mission, time) {
  const order = WORLD.rings.map((ring, i) => ({ ring, i }))
    .map(({ ring, i }) => ({ ring, i, p: project(cam, ring.x, ring.z, ring.alt) }))
    .filter((o) => o.p && o.p.d < 16000)
    .sort((a, b) => b.p.d - a.p.d);
  for (const { ring, i, p } of order) {
    const state = i < mission.next ? 'done' : i === mission.next ? 'next' : 'later';
    const radius = ring.r * p.scale;
    if (radius < 3) continue;
    const pulse = state === 'next' ? 1 + Math.sin(time * 4) * 0.035 : 1;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.lineWidth = clamp(radius * 0.075, 2, 15);
    if (state === 'done') { ctx.strokeStyle = 'rgba(123,241,168,0.5)'; }
    else if (state === 'next') {
      ctx.strokeStyle = '#ffb347'; ctx.shadowColor = '#ff8c42'; ctx.shadowBlur = 26;
    } else ctx.strokeStyle = 'rgba(255,220,170,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    // ember beads around the hoop
    const beads = 12;
    for (let b = 0; b < beads; b++) {
      const a = (b / beads) * Math.PI * 2 + time * (state === 'next' ? 0.9 : 0.15);
      ctx.fillStyle = state === 'done' ? 'rgba(123,241,168,0.8)' : '#ffd166';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius * pulse, Math.sin(a) * radius * pulse, clamp(radius * 0.045, 1.4, 6), 0, Math.PI * 2);
      ctx.fill();
    }
    if (state === 'next' && p.d < 7000) {
      ctx.fillStyle = 'rgba(255,243,214,0.95)';
      ctx.font = `700 ${clamp(radius * 0.34, 13, 30)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(ring.name.toUpperCase(), 0, -radius * pulse - 14);
    }
    ctx.restore();
  }
}

function clouds(ctx, cam, time) {
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 3713) % 26000) - 13000 + Math.sin(time * 0.01 + i) * 60;
    const wz = ((i * 5297) % 26000) - 4000;
    const alt = 1250 + (i % 5) * 190;
    const p = project(cam, wx, wz, alt);
    if (!p || p.d > 15000 || p.y < -80) continue;
    const s = clamp(p.scale * 260, 18, 300);
    ctx.fillStyle = 'rgba(255,214,190,0.5)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.8, 0.16, 0.66], [0.85, 0.14, 0.72], [0.2, -0.3, 0.6]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.4, r * s, r * s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function birds(ctx, time) {
  ctx.strokeStyle = 'rgba(40,28,54,0.8)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = ((time * 26 + i * 211) % (VIEW.w + 240)) - 120;
    const y = 150 + Math.sin(i * 2.1 + time * 0.7) * 26 + i * 13;
    const flap = Math.sin(time * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - flap); ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 13, y - flap); ctx.stroke();
  }
}

// Full scene. `state` carries flight + mission + clock for the HUD-less world.
export function renderScene(ctx, state) {
  const { f, mission, time } = state;
  const cam = makeCamera(f);
  sky(ctx, time);
  terrain(ctx, cam);
  runway(ctx, cam, time, mission.next >= WORLD.rings.length);
  dressing(ctx, cam, f);
  rings(ctx, cam, mission, time);
  clouds(ctx, cam, time);
  birds(ctx, time);
  // the Kestrel herself, low-centre, big in frame
  const px = VIEW.w / 2 - f.roll * 46;
  const py = VIEW.h * 0.68 + f.pitch * 44;
  drawAircraft(ctx, px, py, 1.06, f.roll, f.pitch, f.throttle, time, f.damage);
  return cam;
}
