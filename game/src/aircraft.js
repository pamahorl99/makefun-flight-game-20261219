// aircraft.js — the Kestrel, drawn in code: a cream-and-ember taildragger
// seen from the chase camera, banking and pitching with the flight model.
// Everything is vector shapes so it stays crisp at any size and the
// instruments glow in the dusk light.

export function drawAircraft(ctx, cx, cy, scale, roll, pitch, throttle, time, damage) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(roll * 0.92);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.16));
  const bob = Math.sin(time * 7) * 1.6;
  ctx.translate(0, bob);

  // soft shadow-glow beneath the airframe
  ctx.fillStyle = 'rgba(40,16,40,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 34, 150, 20, 0, 0, Math.PI * 2); ctx.fill();

  // main wing (behind fuselage), ember tips, cream centre
  const wing = (dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 14, -6);
    ctx.lineTo(dir * 178, 16 + Math.sin(time * 9 + dir) * 1.2);
    ctx.lineTo(dir * 184, 30);
    ctx.lineTo(dir * 20, 26);
    ctx.closePath();
    const g = ctx.createLinearGradient(dir * 14, 0, dir * 184, 0);
    g.addColorStop(0, '#f6e7c8'); g.addColorStop(0.72, '#f2c184'); g.addColorStop(1, '#e4572e');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    // aileron line + roundel
    ctx.strokeStyle = 'rgba(90,40,20,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(dir * 96, 10); ctx.lineTo(dir * 172, 24); ctx.stroke();
    ctx.fillStyle = '#274156';
    ctx.beginPath(); ctx.arc(dir * 138, 20, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(dir * 138, 20, 5.5, 0, Math.PI * 2); ctx.fill();
  };
  wing(-1); wing(1);

  // tailplane + fin
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(-58, 62); ctx.lineTo(58, 62); ctx.lineTo(44, 78); ctx.lineTo(-44, 78); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,20,0.5)'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-7, 66); ctx.quadraticCurveTo(0, 22, 10, 58); ctx.lineTo(12, 76); ctx.lineTo(-10, 76); ctx.closePath();
  ctx.fillStyle = '#c73e1d'; ctx.fill();

  // fuselage: tapered body with a warm top-light
  const body = ctx.createLinearGradient(0, -86, 0, 82);
  body.addColorStop(0, '#fff3d6'); body.addColorStop(0.45, '#f6d9a8'); body.addColorStop(1, '#d98a4b');
  ctx.beginPath();
  ctx.moveTo(0, -92);
  ctx.quadraticCurveTo(30, -70, 30, -18);
  ctx.quadraticCurveTo(29, 34, 15, 72);
  ctx.quadraticCurveTo(6, 84, 0, 84);
  ctx.quadraticCurveTo(-6, 84, -15, 72);
  ctx.quadraticCurveTo(-29, 34, -30, -18);
  ctx.quadraticCurveTo(-30, -70, 0, -92);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,20,0.6)'; ctx.lineWidth = 2.2; ctx.stroke();
  // ember cheatline
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-28, 6); ctx.quadraticCurveTo(0, 18, 28, 6); ctx.stroke();

  // canopy with lit instruments inside
  const glass = ctx.createLinearGradient(0, -64, 0, 6);
  glass.addColorStop(0, '#bfe8ff'); glass.addColorStop(0.5, '#3d6e8f'); glass.addColorStop(1, '#17384f');
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.quadraticCurveTo(21, -52, 20, -16);
  ctx.quadraticCurveTo(18, 4, 0, 8);
  ctx.quadraticCurveTo(-18, 4, -20, -16);
  ctx.quadraticCurveTo(-21, -52, 0, -66);
  ctx.closePath(); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  // pilot silhouette + glowing panel dots
  ctx.fillStyle = 'rgba(24,20,34,0.85)';
  ctx.beginPath(); ctx.arc(0, -26, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-11, -18, 22, 16);
  const dialCols = ['#ffd166', '#7bf1a8', '#ff8fa3', '#8ecae6'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = dialCols[i];
    ctx.shadowColor = dialCols[i]; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.arc(-12 + i * 8, -4, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  // canopy glint
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-13, -52); ctx.quadraticCurveTo(-17, -30, -13, -12); ctx.stroke();

  // propeller: blurred disc + two blades, speed follows throttle
  const propR = 44 + throttle * 10;
  ctx.fillStyle = 'rgba(240,230,210,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -92, propR, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,24,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const a = time * (14 + throttle * 46);
  for (let i = 0; i < 2; i++) {
    const ang = a + i * Math.PI;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * -propR * 0.92, -92 + Math.sin(ang) * 9);
    ctx.lineTo(Math.cos(ang) * propR * 0.92, -92 - Math.sin(ang) * 9);
    ctx.stroke();
  }
  ctx.fillStyle = '#8c4a2f';
  ctx.beginPath(); ctx.arc(0, -92, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -92, 3.4, 0, Math.PI * 2); ctx.fill();

  // navigation lights: red port, green starboard, white tail — always lit
  const lamp = (x, y, col) => {
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, y, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  };
  lamp(-182, 24, '#ff3b30'); lamp(182, 24, '#2ee66b'); lamp(0, 80, '#ffffff');

  // exhaust shimmer + smoke when hurt
  if (damage > 25) {
    for (let i = 0; i < 6; i++) {
      const t = (time * 1.4 + i / 6) % 1;
      ctx.fillStyle = `rgba(70,64,74,${0.34 * (1 - t)})`;
      ctx.beginPath(); ctx.arc(Math.sin(t * 9 + i) * 9, 30 + t * 130, 6 + t * 22, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
