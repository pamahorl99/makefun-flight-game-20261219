// world.js — the Ember Coast: one deterministic island you can learn by heart.
// Terrain is a pure function of (x, z) so physics, rendering and the minimap
// always agree, and a seeded screenshot is identical every time.
// Units: metres. x east, z north, altitude above sea level.

export const WORLD = {
  // The relay course: eight ember rings strung down the coast, then home.
  rings: [
    { x: 0,     z: 2600,  alt: 420, r: 95,  name: 'Harbour Gate' },
    { x: -1400, z: 5200,  alt: 560, r: 90,  name: 'Gullwater Bend' },
    { x: -2600, z: 8200,  alt: 720, r: 85,  name: 'Pine Shelf' },
    { x: -900,  z: 11200, alt: 980, r: 85,  name: 'Ember Saddle' },
    { x: 1500,  z: 13800, alt: 860, r: 80,  name: 'Copper Falls' },
    { x: 3200,  z: 11200, alt: 640, r: 80,  name: 'Saltmarsh Turn' },
    { x: 3400,  z: 7600,  alt: 500, r: 75,  name: 'Lighthouse Reach' },
    { x: 1700,  z: 4200,  alt: 380, r: 75,  name: 'Homeward Arch' },
  ],
  runway: { x: 0, z: 0, heading: 0, length: 1500, width: 90, name: 'Ember Field 36' },
  start: { x: 0, z: -900, alt: 330, heading: 0 },
  bounds: 17000,
};

// Smooth value-noise from a hash lattice — cheap, tileable enough, no tables.
function hash(ix, iz) {
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function noise(x, z, scale) {
  const gx = x / scale, gz = z / scale;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = gx - ix, fz = gz - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// The river: a sine channel wandering north, carved into the hills.
export function riverCentreX(z) { return -1500 + Math.sin(z / 2600) * 900 + Math.sin(z / 900) * 220; }

export function terrainHeight(x, z) {
  // Island falloff: sea to the west and far out, a broad landmass in between.
  const coast = smooth(-7200, -2600, x) * (1 - smooth(9000, 15000, Math.abs(x)));
  const north = 1 - smooth(15500, 21000, Math.abs(z - 6000));
  let h = -60 + coast * north * 120;
  h += noise(x, z, 5200) * 620 * coast;              // rolling downs
  h += noise(x + 9000, z - 4000, 2100) * 340 * coast; // hill shoulders
  h += noise(x - 3000, z + 7000, 750) * 90 * coast;   // texture
  // A proud ridge inland so the middle rings demand real climbing.
  const ridge = Math.exp(-Math.pow((x + 600) / 2600, 2)) * Math.exp(-Math.pow((z - 11500) / 3400, 2));
  h += ridge * 780;
  // Carve the river valley.
  const rd = Math.abs(x - riverCentreX(z));
  const valley = Math.exp(-Math.pow(rd / 420, 2));
  h = h * (1 - valley * 0.82) + 6 * valley;
  // Flatten Ember Field and its approach so a landing is fair.
  const fd = Math.hypot(x - WORLD.runway.x, (z - 300) * 0.55);
  const flat = 1 - smooth(700, 2100, fd);
  h = h * (1 - flat) + 42 * flat;
  return h;
}

export function isWater(x, z) { return terrainHeight(x, z) < 4; }

// Patchwork fields near the coast: a checker of crop tones from cell noise.
export function fieldTone(x, z) { return hash(Math.floor(x / 620), Math.floor(z / 620)); }

// Deterministic scatter (trees, houses, rocks) inside a cell, for dressing.
export function scatterInCell(cx, cz, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = hash(cx * 7 + i * 131, cz * 13 - i * 57);
    const b = hash(cx * 3 - i * 71, cz * 11 + i * 97);
    out.push({ x: cx + a, z: cz + b, kind: hash(cx + i, cz - i), size: 0.7 + hash(cx - i, cz + i) * 0.8 });
  }
  return out;
}

export function compassName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
export { clamp, smooth };
