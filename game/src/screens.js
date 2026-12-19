// screens.js — title, pause and debrief overlays, drawn over the live
// scene so the coast is always behind the words. The title doubles as the
// flight manual: every control is on it, no separate help screen needed.

import { VIEW } from './render.js';
import { rankFor } from './missions.js';

const INK = '#fff3d6', DIM = 'rgba(255,243,214,0.78)', AMBER = '#ffb347';

function shade(ctx, alpha = 0.34) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, `rgba(16,10,34,${alpha + 0.22})`);
  g.addColorStop(0.55, `rgba(16,10,34,${alpha})`);
  g.addColorStop(1, `rgba(16,10,34,${alpha + 0.3})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
function text(ctx, s, x, y, size, col = INK, weight = 600, align = 'center') {
  ctx.fillStyle = col; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}
function card(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 20);
  ctx.fillStyle = 'rgba(18,14,34,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}

export function drawTitle(ctx, time) {
  shade(ctx, 0.3);
  const cx = VIEW.w / 2;
  text(ctx, 'THE EMBER COAST RELAY', cx, 128, 21, AMBER, 800);
  ctx.save();
  ctx.shadowColor = 'rgba(255,140,66,0.65)'; ctx.shadowBlur = 34;
  text(ctx, 'EMBER COAST', cx, 212, 96, INK, 900);
  text(ctx, 'RELAY', cx, 302, 96, AMBER, 900);
  ctx.restore();
  text(ctx, 'Thread eight ember rings down the sunset coast — then bring the Kestrel home.', cx, 352, 21, DIM);
  text(ctx, 'Fuel is finite. The ridge is real. The landing decides everything.', cx, 382, 21, DIM);

  const w = 760, x = cx - w / 2, y = 424, h = 196;
  card(ctx, x, y, w, h);
  const rows = [
    ['W / S', 'throttle up / down'],
    ['↑ / ↓', 'climb / descend'],
    ['A D  or  ← →', 'bank left / right  (banking is turning)'],
    ['Mouse', 'steer toward the pointer'],
    ['P · M', 'pause · mute'],
  ];
  rows.forEach(([key, what], i) => {
    const yy = y + 42 + i * 33;
    text(ctx, key, x + 238, yy, 19, AMBER, 800, 'right');
    text(ctx, what, x + 264, yy, 19, INK, 500, 'left');
  });

  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE TO FLY', cx, 692, 30, '#ffd166', 900);
  ctx.restore();
  text(ctx, 'Centre hits score more · a gentle landing on Ember Field 36 banks the bonus', cx, 730, 16, DIM);
}

export function drawPause(ctx) {
  shade(ctx, 0.42);
  const cx = VIEW.w / 2;
  text(ctx, 'PAUSED', cx, 330, 64, INK, 900);
  text(ctx, 'The coast holds its breath. Press P to fly on, R to restart the relay.', cx, 386, 20, DIM);
}

export function drawDebrief(ctx, f, m) {
  shade(ctx, 0.4);
  const cx = VIEW.w / 2;
  text(ctx, m.won ? 'RELAY COMPLETE' : 'RUN OVER', cx, 150, 22, AMBER, 800);
  text(ctx, m.won ? 'Home before dark.' : 'The coast keeps the score.', cx, 222, 62, INK, 900);
  text(ctx, m.verdict, cx, 272, 21, DIM);

  const w = 620, x = cx - w / 2, y = 304, h = 304;
  card(ctx, x, y, w, h);
  const mm = String(Math.floor(f.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(f.time % 60)).padStart(2, '0');
  const rows = [
    ['Rings threaded', `${m.ringsHit} / 8${m.perfect ? `  (${m.perfect} dead centre)` : ''}`],
    ['Flight time', `${mm}:${ss}  ·  ${(f.distance / 1000).toFixed(1)} km flown`],
    ['Fuel remaining', `${Math.round(f.fuel)}%`],
    ['Airframe', `${Math.round(100 - f.damage)}%`],
    ['Landing + bonuses', m.won ? `+${1200 + m.breakdown.fuelBonus + m.breakdown.hullBonus + m.breakdown.timeBonus}` : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const yy = y + 52 + i * 42;
    text(ctx, k, x + 44, yy, 20, DIM, 600, 'left');
    text(ctx, v, x + w - 44, yy, 20, INK, 800, 'right');
  });
  text(ctx, `SCORE  ${m.score}`, cx, y + h - 26, 34, '#ffd166', 900);
  text(ctx, rankFor(m.score, m.won).toUpperCase(), cx, 648, 24, AMBER, 800);
  text(ctx, 'PRESS SPACE TO FLY THE RELAY AGAIN', cx, 706, 24, INK, 800);
}
