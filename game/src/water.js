// Water and sky: the mood of the reach. The sky is a phase gradient with a
// sun or moon and drifting clouds; the water is layered waves, light
// glitter, and a darkening depth where fish show as shadows.
import { VIEW_W, VIEW_H, WATER_Y, PHASES } from './config.js';
import { clamp } from './random.js';

export function phaseOf(t) {
  return PHASES[t.phaseIndex % PHASES.length];
}

/** Sky gradient for the current phase, plus sun/moon and clouds. */
export function drawSky(ctx, t, time) {
  const ph = phaseOf(t);
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, ph.sky[0]);
  g.addColorStop(0.55, ph.sky[1]);
  g.addColorStop(1, ph.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y);

  // Sun at dawn/noon/dusk, moon at night.
  const sunX = 1020;
  const sunY = t.phaseIndex === 3 ? 90 : 120 - t.phaseIndex * 18;
  if (t.phaseIndex === 3) {
    ctx.fillStyle = '#e8ecf5';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9d2e8';
    ctx.beginPath();
    ctx.arc(sunX - 10, sunY - 6, 7, 0, Math.PI * 2);
    ctx.arc(sunX + 8, sunY + 10, 5, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 197) % VIEW_W;
      const sy = (i * 131) % 150;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.7 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255, 240, 190, 0.9)');
    glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds.
  ctx.fillStyle = t.phaseIndex === 3 ? 'rgba(200, 210, 240, 0.16)' : 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * (6 + i * 2)) % (VIEW_W + 320)) - 160;
    const cy = 46 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, cy + 6, 52, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44, cy + 7, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far bank: treeline and the old mill wheel silhouette.
  ctx.fillStyle = 'rgba(38, 58, 48, 0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const h = 26 + 18 * Math.abs(Math.sin(x * 0.021 + 2));
    ctx.lineTo(x, WATER_Y - h);
    ctx.lineTo(x + 20, WATER_Y - h * 0.6);
  }
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // The broken mill wheel at the far right.
  ctx.strokeStyle = 'rgba(30, 44, 38, 0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(1150, WATER_Y - 26, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(1150, WATER_Y - 26);
    ctx.lineTo(1150 + Math.cos(a) * 26, WATER_Y - 26 + Math.sin(a) * 26);
    ctx.stroke();
  }
}

/** The water: layered sine waves, sun glitter, and depth darkening. */
export function drawWater(ctx, t, time) {
  const ph = phaseOf(t);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, ph.water[0]);
  g.addColorStop(1, ph.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Light glitter on the surface.
  ctx.fillStyle = `rgba(255, 244, 200, ${0.25 * ph.light})`;
  for (let i = 0; i < 26; i += 1) {
    const gx = (i * 173 + Math.sin(time * 0.9 + i * 2.2) * 22) % VIEW_W;
    const gy = WATER_Y + 8 + ((i * 67) % 60);
    const gw = 26 + 18 * Math.sin(time * 1.3 + i);
    ctx.fillRect(gx, gy, gw, 2);
  }

  // Wave lines, three layers drifting at different speeds.
  const layers = [
    { amp: 3, speed: 0.9, alpha: 0.28, y: WATER_Y + 26 },
    { amp: 4, speed: 0.6, alpha: 0.2, y: WATER_Y + 90 },
    { amp: 5, speed: 0.4, alpha: 0.14, y: WATER_Y + 170 },
  ];
  for (const L of layers) {
    ctx.strokeStyle = `rgba(220, 240, 255, ${L.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 8) {
      const y = L.y + Math.sin(x * 0.02 + time * L.speed) * L.amp + Math.sin(x * 0.043 - time * L.speed * 0.7) * L.amp * 0.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Depth darkening: the deeper the darker, so fish shadows read.
  const dg = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  dg.addColorStop(0, 'rgba(10, 30, 50, 0)');
  dg.addColorStop(1, 'rgba(6, 18, 34, 0.55)');
  ctx.fillStyle = dg;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
}

/** Reeds and rocks at the waterline, left and right of the dock. */
export function drawBanks(ctx, t, time) {
  // Reeds, left bank.
  ctx.strokeStyle = '#3d6b34';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const x = 18 + i * 14;
    const sway = Math.sin(time * 0.8 + i) * 4;
    const h = 34 + (i % 3) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway, WATER_Y - h * 0.5, x + sway * 1.6, WATER_Y - h);
    ctx.stroke();
  }
  // Rocks, right bank.
  ctx.fillStyle = '#6d7a72';
  for (const [rx, ry, rr] of [[1120, WATER_Y + 40, 22], [1160, WATER_Y + 58, 16], [1080, WATER_Y + 62, 13]]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Submerged weeds swaying under the water.
  ctx.strokeStyle = 'rgba(46, 110, 66, 0.5)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i += 1) {
    const x = 420 + i * 90;
    const sway = Math.sin(time * 0.7 + i * 1.7) * 10;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H);
    ctx.quadraticCurveTo(x + sway, VIEW_H - 70, x + sway * 1.4, VIEW_H - 120 - (i % 2) * 30);
    ctx.stroke();
  }
}

/** Splash rings at (x, y); `rings` is a mutable list the caller steps. */
export function spawnSplash(rings, x, y, big) {
  rings.push({ x, y, r: 4, max: big ? 46 : 26, a: 0.7 });
}

export function drawSplashes(ctx, rings, dt) {
  for (let i = rings.length - 1; i >= 0; i -= 1) {
    const s = rings[i];
    s.r += dt * 55;
    s.a -= dt * 0.9;
    if (s.r >= s.max || s.a <= 0) {
      rings.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(230, 244, 255, ${clamp(s.a, 0, 0.7)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r, s.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
