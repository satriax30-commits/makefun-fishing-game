// Render: the interface that stays out of the water. Top bar (coins, phase,
// catches), the day log on the right, the shop overlay, the catch card, and
// the title and day-end screens. All panels sit at the edges; the water is
// left alone for the fish.
import { VIEW_W, VIEW_H, WATER_Y, PHASES, SPOTS, RODS, LINES, BAITS } from './config.js';
import { rodOf, lineOf, baitOf, dayWorth, bestCatch } from './shop.js';
import { drawFish } from './fish.js';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(12, 22, 32, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

/** Top bar: coins, day phase, catches, tackle, mute hint. */
export function drawTopBar(ctx, t) {
  panel(ctx, 12, 10, VIEW_W - 24, 44);
  const ph = PHASES[t.phaseIndex % PHASES.length];
  text(ctx, 'SLACKWATER · Carroway Reach', 26, 38, 'bold 17px system-ui, sans-serif', '#f2e8c8');
  text(ctx, `${ph.name}  ·  ${SPOTS.find((s) => s.id === t.spot).name}`, 330, 38, '15px system-ui, sans-serif', '#bcd6e8');
  text(ctx, `🐟 ${t.purse.catches.length} caught`, 620, 38, '15px system-ui, sans-serif', '#bcd6e8');
  text(ctx, `🪙 ${t.purse.coins} coins`, 760, 38, 'bold 16px system-ui, sans-serif', '#ffd94a');
  text(ctx, `${rodOf(t.purse).name} · ${lineOf(t.purse).name} · ${baitOf(t.purse).name}`, 1180, 38, '13px system-ui, sans-serif', '#bcd6e8', 'right');
  // Phase progress: how much light is left before the phase turns.
  const frac = t.phaseT / t.phaseLen;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(330, 46, 220, 3);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(330, 46, 220 * frac, 3);
}

/** The day log: every catch and the running worth of the day. */
export function drawLog(ctx, t) {
  const x = VIEW_W - 268;
  const y = 66;
  const w = 256;
  const rows = t.purse.catches.slice(-7);
  const h = 40 + Math.max(rows.length, 2) * 24 + 30;
  panel(ctx, x, y, w, h);
  text(ctx, "THE DAY'S CATCH", x + 14, y + 24, 'bold 14px system-ui, sans-serif', '#f2e8c8');
  if (rows.length === 0) {
    text(ctx, 'Nothing yet. Cast a line —', x + 14, y + 52, '13px system-ui, sans-serif', '#9fb6c8');
    text(ctx, 'the river is waiting.', x + 14, y + 70, '13px system-ui, sans-serif', '#9fb6c8');
  }
  rows.forEach((c, i) => {
    const cy = y + 52 + i * 24;
    text(ctx, `${c.name} ${c.weight.toFixed(1)}kg`, x + 14, cy, '13px system-ui, sans-serif', '#dfe9f0');
    text(ctx, `+${c.value} 🪙`, x + w - 14, cy, '13px system-ui, sans-serif', '#ffd94a', 'right');
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + h - 30);
  ctx.lineTo(x + w - 14, y + h - 30);
  ctx.stroke();
  text(ctx, "Day's worth:", x + 14, y + h - 10, 'bold 14px system-ui, sans-serif', '#f2e8c8');
  text(ctx, `${dayWorth(t.purse)} coins`, x + w - 14, y + h - 10, 'bold 14px system-ui, sans-serif', '#ffd94a', 'right');
}

/** Hint line at the bottom of the water, by state. */
export function drawHint(ctx, msg) {
  if (!msg) return;
  ctx.fillStyle = 'rgba(12, 22, 32, 0.6)';
  const w = ctx.measureText(msg).width + 28;
  ctx.beginPath();
  ctx.roundRect(640 - w / 2, VIEW_H - 34, w, 26, 8);
  ctx.fill();
  text(ctx, msg, 640, VIEW_H - 16, '14px system-ui, sans-serif', '#e8e4d8', 'center');
}

/** The catch card: the fish, its weight, its worth, and the running total. */
export function drawCatchCard(ctx, t, time) {
  const cx = 640;
  const cy = 330;
  const w = 460;
  const h = 250;
  const pop = 1 + Math.sin(Math.min(1, time * 4)) * 0.02;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  ctx.translate(-cx, -cy);
  panel(ctx, cx - w / 2, cy - h / 2, w, h, 0.92);
  const c = t.lastCatch;
  text(ctx, 'CAUGHT!', cx, cy - h / 2 + 34, 'bold 24px system-ui, sans-serif', '#ffd94a', 'center');
  if (c && c.fish) {
    const fish = c.fish;
    drawFish(ctx, fish, cx, cy - 18, 1, 1.5);
    text(ctx, `${fish.species.name} — “${fish.species.aka}”`, cx, cy + 42, 'bold 18px system-ui, sans-serif', '#f2e8c8', 'center');
    text(ctx, fish.species.desc, cx, cy + 64, '13px italic system-ui, sans-serif', '#bcd6e8', 'center');
    text(ctx, `${fish.weight.toFixed(2)} kg`, cx - 90, cy + 96, 'bold 17px system-ui, sans-serif', '#fff', 'center');
    text(ctx, `+${fish.value} coins`, cx + 90, cy + 96, 'bold 17px system-ui, sans-serif', '#ffd94a', 'center');
  }
  text(ctx, `Day's worth so far: ${dayWorth(t.purse)} coins  ·  click or Space to keep fishing`, cx, cy + h / 2 - 16, '13px system-ui, sans-serif', '#9fb6c8', 'center');
  ctx.restore();
}

/** The shop overlay: rods, lines and bait, with prices and effects. */
export function drawShop(ctx, t, input) {
  ctx.fillStyle = 'rgba(6, 12, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 190;
  const y = 50;
  const w = 900;
  const h = 620;
  panel(ctx, x, y, w, h, 0.96);
  text(ctx, 'TACKLE SHOP — Carroway General Store', x + 28, y + 38, 'bold 20px system-ui, sans-serif', '#f2e8c8');
  text(ctx, `Your coins: ${t.purse.coins}  ·  click an item to buy or equip  ·  S / Esc to close`, x + 28, y + 62, '14px system-ui, sans-serif', '#bcd6e8');
  let rowY = y + 84;
  const col = (items, owned, current, label, buy) => {
    text(ctx, label, x + 28, rowY, 'bold 15px system-ui, sans-serif', '#ffd94a');
    rowY += 24;
    for (const it of items) {
      const isOwned = owned.includes(it.id);
      const isCurrent = current === it.id;
      const afford = t.purse.coins >= it.price || isOwned;
      ctx.fillStyle = isCurrent ? 'rgba(255, 217, 74, 0.16)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(x + 28, rowY - 16, w - 56, 36, 8);
      ctx.fill();
      text(ctx, it.name, x + 44, rowY + 8, 'bold 15px system-ui, sans-serif', afford ? '#fff' : '#7d8a96');
      text(ctx, it.desc, x + 260, rowY + 8, '13px system-ui, sans-serif', '#9fb6c8');
      const tag = isCurrent ? 'EQUIPPED' : isOwned ? 'OWNED — click to equip' : `${it.price} coins`;
      text(ctx, tag, x + w - 44, rowY + 8, 'bold 13px system-ui, sans-serif', isCurrent ? '#ffd94a' : afford ? '#7ec850' : '#c0392b', 'right');
      it._hit = { x: x + 28, y: rowY - 16, w: w - 56, h: 36 };
      it._buy = buy;
      rowY += 42;
    }
    rowY += 8;
  };
  col(RODS, t.purse.ownedRods, t.purse.rod, 'RODS — longer cast, steadier hand', 'rod');
  col(LINES, t.purse.ownedLines, t.purse.line, 'LINES — stronger line, shyer fish notice braid', 'line');
  col(BAITS, t.purse.ownedBaits, t.purse.bait, 'BAIT — each bait is spent on the next cast', 'bait');
  text(ctx, t.shopMsg || '', x + 28, y + h - 18, '14px system-ui, sans-serif', '#ffd94a');
}

/** Title screen: name, premise, how to play, and the three spots. */
export function drawTitle(ctx, t, time) {
  ctx.fillStyle = 'rgba(6, 14, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'SLACKWATER', 640, 190, 'bold 64px Georgia, serif', '#f2e8c8', 'center');
  text(ctx, '— Carroway Reach —', 640, 228, 'italic 22px Georgia, serif', '#ffd94a', 'center');
  text(ctx, 'Read the line. Never mash the reel.', 640, 268, 'italic 17px Georgia, serif', '#dfe9f0', 'center');
  const lines = [
    'Cast with a click, wait for the bobber to plunge, then STRIKE.',
    'Hold to reel, ease off when the fish runs — a screaming line snaps,',
    'a slack line shakes free. Sell the day’s catch at the shop. Dusk brings',
    'the big ones. Night brings the catfish. The Emperor only comes at dusk,',
    'at the Old Mill Pool, and almost never twice.',
    'S opens the tackle shop · M mutes the sound · Space or click casts and strikes.',
  ];
  lines.forEach((ln, i) => text(ctx, ln, 640, 312 + i * 24, '15px system-ui, sans-serif', '#dfe9f0', 'center'));
  // Spot buttons.
  t.spotButtons = [];
  SPOTS.forEach((sp, i) => {
    const bx = 280 + i * 240;
    const by = 470;
    ctx.fillStyle = 'rgba(12, 22, 32, 0.8)';
    ctx.beginPath();
    ctx.roundRect(bx, by, 220, 92, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, `${i + 1}. ${sp.name}`, bx + 110, by + 32, 'bold 15px system-ui, sans-serif', '#f2e8c8', 'center');
    text(ctx, sp.desc, bx + 110, by + 58, '12px system-ui, sans-serif', '#bcd6e8', 'center');
    t.spotButtons.push({ x: bx, y: by, w: 220, h: 92, spot: sp.id });
  });
  const pulse = 0.6 + 0.4 * Math.sin(time * 2.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Pick a spot to begin — 1, 2, 3 or click', 640, 600, 'bold 15px system-ui, sans-serif', '#fff', 'center');
  ctx.globalAlpha = 1;
}

/** Day-end screen: the log, the best catch, and the day's worth. */
export function drawDayEnd(ctx, t) {
  ctx.fillStyle = 'rgba(6, 12, 20, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE DAY IS DONE', 640, 150, 'bold 40px Georgia, serif', '#f2e8c8', 'center');
  text(ctx, 'The river goes dark. The shopkeeper counts your coins.', 640, 188, 'italic 16px Georgia, serif', '#bcd6e8', 'center');
  const best = bestCatch(t.purse);
  if (best) {
    text(ctx, `Best catch: ${best.name} — ${best.weight.toFixed(2)} kg — ${best.value} coins (${best.phase}, ${best.spot})`, 640, 240, '16px system-ui, sans-serif', '#fff', 'center');
  }
  text(ctx, `${t.purse.catches.length} fish caught`, 640, 290, '18px system-ui, sans-serif', '#dfe9f0', 'center');
  text(ctx, `The day was worth ${dayWorth(t.purse)} coins`, 640, 330, 'bold 26px system-ui, sans-serif', '#ffd94a', 'center');
  if (t.purse.catches.length === 0) {
    text(ctx, 'Not a bite all day. The river keeps its secrets — try other bait,', 640, 290, '16px system-ui, sans-serif', '#dfe9f0', 'center');
    text(ctx, 'another spot, or another hour. It will not stay empty forever.', 640, 316, '16px system-ui, sans-serif', '#dfe9f0', 'center');
  }
  text(ctx, 'Press Enter or click to fish another day', 640, 420, 'bold 15px system-ui, sans-serif', '#fff', 'center');
  // The log, small, at the bottom.
  const rows = t.purse.catches.slice(-8);
  rows.forEach((c, i) => {
    text(ctx, `${c.name} ${c.weight.toFixed(1)}kg — ${c.phase} — +${c.value}`, 640, 460 + i * 20, '13px system-ui, sans-serif', '#9fb6c8', 'center');
  });
}
