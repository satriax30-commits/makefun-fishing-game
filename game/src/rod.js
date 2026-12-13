// Rod, line and bobber: the tackle the player reads. The rod bends with
// tension, the line sags in a curve to the bobber, and the bobber dips,
// plunges and skitters with what is happening below it.
import { VIEW_H, WATER_Y, DOCK_X } from './config.js';
import { clamp } from './random.js';

const ROD_TIP_X = DOCK_X + 66;
const ROD_TIP_Y = 268;

/** Rod tip position, bent downward by tension (0..120). */
export function rodTip(tension) {
  const bend = clamp(tension, 0, 120) / 120;
  return { x: ROD_TIP_X - bend * 26, y: ROD_TIP_Y + bend * 52 };
}

/** Draw the angler on the dock: a simple original figure, back to the water. */
export function drawAngler(ctx, t, time) {
  const bob = Math.sin(time * 1.1) * 1.5;
  // Dock planks.
  ctx.fillStyle = '#7a5c38';
  ctx.fillRect(30, WATER_Y - 14, 260, 14);
  ctx.fillStyle = '#6b4e2e';
  for (let x = 30; x < 290; x += 34) ctx.fillRect(x, WATER_Y - 14, 3, 14);
  ctx.fillStyle = '#5d4226';
  ctx.fillRect(44, WATER_Y, 10, 60);
  ctx.fillRect(262, WATER_Y, 10, 60);
  // Legs.
  ctx.strokeStyle = '#3a3230';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(DOCK_X - 4, WATER_Y - 62 + bob);
  ctx.lineTo(DOCK_X - 8, WATER_Y - 14);
  ctx.moveTo(DOCK_X + 10, WATER_Y - 62 + bob);
  ctx.lineTo(DOCK_X + 14, WATER_Y - 14);
  ctx.stroke();
  // Body: waxed coat.
  ctx.fillStyle = '#b5893c';
  ctx.beginPath();
  ctx.moveTo(DOCK_X - 16, WATER_Y - 60 + bob);
  ctx.quadraticCurveTo(DOCK_X, WATER_Y - 128 + bob, DOCK_X + 18, WATER_Y - 60 + bob);
  ctx.closePath();
  ctx.fill();
  // Head + hat.
  ctx.fillStyle = '#d9a986';
  ctx.beginPath();
  ctx.arc(DOCK_X + 2, WATER_Y - 136 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4a26';
  ctx.beginPath();
  ctx.ellipse(DOCK_X + 2, WATER_Y - 146 + bob, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(DOCK_X - 8, WATER_Y - 158 + bob, 20, 12);
  // Arm to the rod.
  ctx.strokeStyle = '#b5893c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(DOCK_X + 8, WATER_Y - 104 + bob);
  ctx.lineTo(ROD_TIP_X - 52, ROD_TIP_Y + 26);
  ctx.stroke();
}

/** Draw the rod from the angler's hands to the bent tip. */
export function drawRod(ctx, tension) {
  const tip = rodTip(tension);
  const bend = clamp(tension, 0, 120) / 120;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(DOCK_X + 22, WATER_Y - 84);
  ctx.quadraticCurveTo(ROD_TIP_X - 10, ROD_TIP_Y - 6 + bend * 30, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8c8d0';
  ctx.beginPath();
  ctx.arc(DOCK_X + 40, WATER_Y - 62, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33333a';
  ctx.beginPath();
  ctx.arc(DOCK_X + 40, WATER_Y - 62, 4, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw the line from the rod tip to the bobber (or to the hooked fish),
 * sagging in a curve. Returns the bobber point.
 */
export function drawLine(ctx, tip, bx, by, slack) {
  const midX = (tip.x + bx) / 2;
  const midY = Math.min(tip.y, by) + Math.abs(bx - tip.x) * 0.08 + slack * 26;
  ctx.strokeStyle = 'rgba(240, 240, 230, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, bx, by);
  ctx.stroke();
  return { x: bx, y: by };
}

/** The bobber: red-and-white, dipping with nibbles, plunging on a bite. */
export function drawBobber(ctx, x, y, dip, biteFlash) {
  const d = dip;
  ctx.save();
  ctx.translate(x, y + d);
  if (biteFlash) {
    ctx.fillStyle = 'rgba(255, 220, 80, 0.9)';
    ctx.beginPath();
    ctx.arc(0, -14, 16 + Math.sin(Date.now() / 90) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // White lower half under water, red top above.
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath();
  ctx.ellipse(0, 2, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d83a2e';
  ctx.beginPath();
  ctx.ellipse(0, -4, 9, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.fillRect(-1.5, -16, 3, 8);
  ctx.restore();
  // Ripple under the bobber.
  ctx.strokeStyle = 'rgba(230, 244, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 16 + d * 0.4, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Cast power meter: an arc the player stops with a click or Space. */
export function drawCastMeter(ctx, power, phase) {
  const cx = 640;
  const cy = 600;
  ctx.fillStyle = 'rgba(10, 20, 30, 0.55)';
  ctx.beginPath();
  ctx.roundRect(cx - 190, cy - 26, 380, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAST POWER — click or press SPACE to cast', cx, cy - 8);
  const g = ctx.createLinearGradient(cx - 170, 0, cx + 170, 0);
  g.addColorStop(0, '#7ec850');
  g.addColorStop(0.6, '#e8c33c');
  g.addColorStop(1, '#d83a2e');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(cx - 170, cy + 2, 340, 12);
  ctx.fillStyle = g;
  ctx.fillRect(cx - 170, cy + 2, 340 * clamp(power, 0, 1), 12);
  // Sweet spot marker.
  ctx.fillStyle = '#fff';
  ctx.fillRect(cx - 170 + 340 * 0.78, cy - 2, 3, 20);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('sweet spot', cx - 170 + 340 * 0.78, cy + 30);
}

/** The tension meter, shown only while a fish is on: green is safe. */
export function drawTensionMeter(ctx, tension, snapLimit) {
  const x = 440;
  const y = 648;
  const w = 400;
  ctx.fillStyle = 'rgba(10, 20, 30, 0.6)';
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 30, w + 20, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LINE TENSION — hold to reel, release to ease off', 640, y - 12);
  // Zones: red slack, green safe, red snap.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x, y, w * 0.12, 14);
  ctx.fillStyle = '#2e9e5b';
  ctx.fillRect(x + w * 0.28, y, w * 0.44, 14);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x + w * (snapLimit / 120), y, w * (1 - snapLimit / 120), 14);
  // Needle.
  const nx = x + (clamp(tension, 0, 120) / 120) * w;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 6);
  ctx.lineTo(nx - 6, y - 16);
  ctx.lineTo(nx + 6, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 1, y, 2, 14);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.textAlign = 'left';
  ctx.fillText('SLACK', x, y + 30);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP', x + w, y + 30);
  void VIEW_H;
}
