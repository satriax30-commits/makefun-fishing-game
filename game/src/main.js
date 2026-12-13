// SLACKWATER — Carroway Reach: the game itself. A state machine — title,
// casting, waiting, bite, fight, caught, shop, day end — over one river.
// The river is honest: a fish bites when its species, spot, phase, bait and
// line say so, and the fight is won by reading the fish, not mashing.
import { VIEW_W, VIEW_H, WATER_Y, DOCK_X, PHASES, SPOTS, PHASE_SECONDS, START_COINS, FIGHT } from './config.js';
import { mulberry32, hashSeed, clamp, lerp } from './random.js';
import { rollFish, makeFish, swimPhase, fightMove, stepFight, fightReadout, drawFish } from './fish.js';
import { drawSky, drawWater, drawBanks, spawnSplash, drawSplashes } from './water.js';
import { drawAngler, drawRod, drawLine, drawBobber, drawCastMeter, drawTensionMeter, rodTip } from './rod.js';
import { drawTopBar, drawLog, drawHint, drawCatchCard, drawShop, drawTitle, drawDayEnd } from './render.js';
import { newPurse, rodOf, lineOf, baitOf, logCatch, buyRod, buyLine, buyBait } from './shop.js';
import { ensureAudio, plink, splashSound, snapSound, coinSound, buySound, reelWhirr, toggleMute, isMuted } from './audio.js';
import { newInput, bindInput, endFrameInput, clickedRect } from './input.js';
import { stageShot } from './shots.js';

export function createGame(seedText = 'carroway-1') {
  const seed = hashSeed(seedText);
  const rng = mulberry32(seed);
  return {
    rng,
    seedText,
    time: 0,
    screen: 'title', // title | cast | wait | bite | fight | caught | shop | dayend
    prevScreen: 'title',
    spot: 'shallows',
    spotButtons: [],
    phaseIndex: 0,
    phaseT: 0,
    phaseLen: PHASE_SECONDS,
    purse: newPurse(),
    // cast state
    castPower: 0,
    castDir: 1,
    castX: 0,
    castY: 0,
    // waiting state
    waitT: 0,
    biteDelay: 0,
    fish: null, // the fish that is interested, or the hooked one
    shadows: [], // cruising fish silhouettes, visual only
    nibbleT: 0,
    biteT: 0,
    bobDip: 0,
    biteFlash: false,
    // fight state
    reeling: false,
    fightMsg: '',
    // caught state
    lastCatch: null,
    caughtT: 0,
    // fx
    rings: [],
    shake: 0,
    hint: '',
    hintT: 0,
    shopMsg: '',
    splashDone: false,
    dayCount: 1,
  };
}

/** The three spots' water: where the bobber can land for each spot. */
function castRange(t) {
  const rod = rodOf(t.purse);
  const spot = SPOTS.find((s) => s.id === t.spot);
  const base = 130 + t.castPower * 380 * rod.cast;
  return clamp(base + spot.castBonus, 130, 760);
}

function phaseName(t) {
  return PHASES[t.phaseIndex % PHASES.length].name;
}

function spotName(t) {
  return SPOTS.find((s) => s.id === t.spot).name;
}

function startCast(t) {
  t.screen = 'cast';
  t.castPower = 0;
  t.castDir = 1;
  t.hint = 'Click or press SPACE when the meter is in the sweet spot';
  t.hintT = 4;
}

function doCast(t) {
  const range = castRange(t);
  t.castX = DOCK_X + 60 + range;
  const spot = SPOTS.find((s) => s.id === t.spot);
  t.castY = WATER_Y + 16 + spot.depth * 90;
  t.screen = 'wait';
  t.waitT = 0;
  // How long until something gets curious: bait helps, shy line hurts.
  const bait = baitOf(t.purse);
  const line = lineOf(t.purse);
  t.biteDelay = (4 + t.rng() * 7) / bait.bite / (line.shy ? 1.15 : 1);
  t.fish = null;
  t.nibbleT = 0;
  t.bobDip = 0;
  t.biteFlash = false;
  t.splashDone = false;
  spawnSplash(t.rings, t.castX, WATER_Y + 4, true);
  splashSound(true);
  t.hint = 'Waiting… watch the bobber. A nibble is not a bite.';
  t.hintT = 5;
  // Cruising shadows for the wait.
  t.shadows = [];
  const n = 2 + Math.floor(t.rng() * 3);
  for (let i = 0; i < n; i += 1) {
    const sp = rollFish(t.rng, t.spot, PHASES[t.phaseIndex % PHASES.length].id, t.purse.bait, t.purse.line);
    const f = sp || makeFish({ id: 'bluegill', name: 'Bluegill', aka: 'Sunny', minW: 0.1, maxW: 0.4, base: 4, color: '#e8a13c', belly: '#f2d38a', spots: [], phases: [], depth: 0.3, speed: 1, stamina: 22, aggression: 0.3, shape: 'panfish', desc: '' }, 0.2, 4, t.rng);
    f.x = 500 + t.rng() * 600;
    f.y = WATER_Y + 60 + t.rng() * 220;
    f.dir = t.rng() > 0.5 ? 1 : -1;
    t.shadows.push(f);
  }
}

function startBite(t) {
  const phaseId = PHASES[t.phaseIndex % PHASES.length].id;
  const fish = rollFish(t.rng, t.spot, phaseId, t.purse.bait, t.purse.line);
  if (!fish) {
    // Nothing hungry right now: wait a little longer.
    t.biteDelay = 3 + t.rng() * 4;
    t.waitT = 0;
    t.hint = 'Quiet water… the fish are elsewhere right now.';
    t.hintT = 3;
    return;
  }
  t.fish = fish;
  fish.x = t.castX + 60;
  fish.y = t.castY + 40;
  fish.state = 'curious';
  t.screen = 'wait';
  t.nibbleT = 0.6 + t.rng() * 0.8;
  t.hint = 'Something is nosing the bait…';
  t.hintT = 3;
}

function startFight(t) {
  const fish = t.fish;
  fish.state = 'hooked';
  fish.distance = 120 + t.castPower * 120;
  fish.tension = 18;
  t.screen = 'fight';
  t.fightMsg = 'STRIKE! Hold to reel — ease off when it runs!';
  spawnSplash(t.rings, t.castX, WATER_Y + 4, true);
  splashSound(true);
  reelWhirr(false, 0);
}

function endFight(t, how) {
  reelWhirr(false, 0);
  const fish = t.fish;
  if (how === 'caught') {
    const entry = logCatch(t.purse, fish, phaseName(t), spotName(t));
    t.lastCatch = { fish, entry };
    t.screen = 'caught';
    t.caughtT = 0;
    coinSound();
    spawnSplash(t.rings, t.castX, WATER_Y + 4, true);
    // Bait is spent on a catch.
    if (t.purse.bait !== 'bread') t.purse.bait = 'bread';
  } else if (how === 'snapped') {
    t.hint = 'The line snapped! A stronger line would have held it.';
    t.hintT = 4;
    snapSound();
    t.fish = null;
    t.screen = 'wait';
    t.waitT = 0;
    t.biteDelay = 5 + t.rng() * 4;
  } else {
    t.hint = 'It shook free and vanished. Keep the line taut next time.';
    t.hintT = 4;
    t.fish = null;
    t.screen = 'wait';
    t.waitT = 0;
    t.biteDelay = 5 + t.rng() * 4;
  }
}

function advancePhase(t, dt) {
  t.phaseT += dt;
  if (t.phaseT >= t.phaseLen) {
    t.phaseT = 0;
    t.phaseIndex += 1;
    if (t.phaseIndex >= PHASES.length) {
      t.screen = 'dayend';
      t.dayendT = 0;
      return;
    }
    t.hint = `The light turns — ${phaseName(t)}. Different fish wake up.`;
    t.hintT = 4;
  }
}

export function updateGame(t, input, dt) {
  t.time += dt;
  if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 30);
  if (t.hintT > 0) t.hintT -= dt;
  if (input.keys.M) {
    const m = toggleMute();
    t.hint = m ? 'Sound off.' : 'Sound on.';
    t.hintT = 2;
  }
  if (input.keys.KeyS && (t.screen === 'wait' || t.screen === 'cast')) {
    t.prevScreen = t.screen;
    t.screen = 'shop';
    t.shopMsg = '';
  } else if (input.keys.Escape && t.screen === 'shop') {
    t.screen = t.prevScreen || 'wait';
  }

  // The phase clock runs while fishing.
  if (['cast', 'wait', 'bite', 'fight', 'caught'].includes(t.screen)) advancePhase(t, dt);

  // Shadows cruise under the water.
  for (const f of t.shadows) {
    swimPhase(f, dt);
    f.x += f.dir * f.speed * 14 * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 340) f.dir = 1;
  }

  switch (t.screen) {
    case 'title': {
      if (input.keys.Digit1) { t.spot = 'shallows'; t.screen = 'cast'; startCast(t); }
      else if (input.keys.Digit2) { t.spot = 'cut'; t.screen = 'cast'; startCast(t); }
      else if (input.keys.Digit3) { t.spot = 'mill'; t.screen = 'cast'; startCast(t); }
      else if (input.clicked) {
        for (const b of t.spotButtons) {
          if (input.clickX >= b.x && input.clickX <= b.x + b.w && input.clickY >= b.y && input.clickY <= b.y + b.h) {
            t.spot = b.spot;
            startCast(t);
            break;
          }
        }
      }
      break;
    }
    case 'cast': {
      t.castPower += t.castDir * dt * 1.4;
      if (t.castPower >= 1) { t.castPower = 1; t.castDir = -1; }
      if (t.castPower <= 0) { t.castPower = 0; t.castDir = 1; }
      if (input.clicked || input.spacePressed) doCast(t);
      break;
    }
    case 'wait': {
      t.waitT += dt;
      // The bobber settles back after the cast splash.
      t.bobDip = Math.max(0, t.bobDip - dt * 8);
      if (!t.fish) {
        if (t.waitT >= t.biteDelay) startBite(t);
      } else {
        const fish = t.fish;
        swimPhase(fish, dt);
        // The fish circles in toward the bobber.
        fish.x = lerp(fish.x, t.castX, dt * 0.8);
        fish.y = lerp(fish.y, t.castY + 30, dt * 0.8);
        if (fish.state === 'curious') {
          t.nibbleT -= dt;
          if (t.nibbleT <= 0) {
            fish.state = 'nibbling';
            fish.nibbles = 0;
            t.nibbleT = 0.7 + t.rng() * 0.7;
          }
        } else if (fish.state === 'nibbling') {
          t.nibbleT -= dt;
          if (t.nibbleT <= 0) {
            fish.nibbles += 1;
            t.bobDip = 7;
            plink();
            spawnSplash(t.rings, t.castX, WATER_Y + 4, false);
            if (fish.nibbles >= fish.nibblesNeeded) {
              fish.state = 'bite';
              t.screen = 'bite';
              t.biteT = 0.9;
              t.biteFlash = true;
              splashSound(false);
            } else {
              t.nibbleT = 0.7 + t.rng() * 0.7;
            }
          }
        }
        // A premature strike spooks the fish.
        if ((input.clicked || input.spacePressed) && fish.state !== 'bite') {
          t.hint = 'Too soon! That was a nibble — the fish is gone.';
          t.hintT = 3;
          t.fish = null;
          t.waitT = 0;
          t.biteDelay = 6 + t.rng() * 5;
        }
      }
      break;
    }
    case 'bite': {
      t.biteT -= dt;
      t.bobDip = 14;
      if (input.clicked || input.spacePressed) {
        t.biteFlash = false;
        startFight(t);
      } else if (t.biteT <= 0) {
        t.biteFlash = false;
        t.hint = 'It took the bait and left. Watch for the plunge next time.';
        t.hintT = 3;
        t.fish = null;
        t.screen = 'wait';
        t.waitT = 0;
        t.biteDelay = 5 + t.rng() * 4;
      }
      break;
    }
    case 'fight': {
      const fish = t.fish;
      t.reeling = input.reelHeld;
      swimPhase(fish, dt);
      const move = fightMove(fish, t.rng, dt);
      if (move === 'jump') {
        t.jumpT = 0.55;
        t.shake = 6;
        spawnSplash(t.rings, fish.x, WATER_Y + 4, true);
        splashSound(true);
      }
      if (t.jumpT > 0) t.jumpT -= dt;
      // The fish's place in the water follows the fight.
      const targetX = t.castX - (120 + t.castPower * 120 - fish.distance) * 0.9;
      fish.x = lerp(fish.x, clamp(targetX, 300, t.castX + 80), dt * 3);
      fish.y = lerp(fish.y, t.castY + 30 + Math.sin(t.time * 2) * 12, dt * 3);
      fish.dir = fish.state === 'running' ? fish.runDir : (fish.x < t.castX ? 1 : -1);
      const rod = rodOf(t.purse);
      const line = lineOf(t.purse);
      const outcome = stepFight(fish, t.reeling, rod.control, line.strength, dt);
      reelWhirr(t.reeling && fish.tension > 20, fish.tension);
      if (fish.tension >= 72) t.shake = Math.max(t.shake, 2);
      if (outcome !== 'fighting') {
        endFight(t, outcome);
      }
      break;
    }
    case 'caught': {
      t.caughtT += dt;
      if ((input.clicked || input.spacePressed) && t.caughtT > 0.6) {
        t.fish = null;
        t.lastCatch = null;
        startCast(t);
      }
      break;
    }
    case 'shop': {
      if (input.clicked) {
        // Row clicks: rods, lines, bait (hit rects set by drawShop).
        const rows = [...RODS, ...LINES, ...BAITS];
        for (const it of rows) {
          const h = it._hit;
          if (h && input.clickX >= h.x && input.clickX <= h.x + h.w && input.clickY >= h.y && input.clickY <= h.y + h.h) {
            let res;
            if (it._buy === 'rod') res = buyRod(t.purse, it.id);
            else if (it._buy === 'line') res = buyLine(t.purse, it.id);
            else res = buyBait(t.purse, it.id);
            if (res.ok) {
              t.shopMsg = res.spent > 0 ? `Bought ${it.name} for ${res.spent} coins.` : `${it.name} equipped.`;
              buySound();
            } else {
              t.shopMsg = res.reason || 'Cannot buy that.';
            }
            break;
          }
        }
      }
      if (input.keys.KeyB || input.keys.Enter) t.screen = t.prevScreen || 'wait';
      break;
    }
    case 'dayend': {
      t.dayendT = (t.dayendT || 0) + dt;
      if ((input.clicked || input.keys.Enter) && t.dayendT > 1) {
        // A new day: same river, fresh light, tackle kept.
        t.dayCount += 1;
        t.phaseIndex = 0;
        t.phaseT = 0;
        t.purse.catches = [];
        t.purse.sold = 0;
        t.fish = null;
        t.shadows = [];
        t.screen = 'title';
      }
      break;
    }
    default:
      break;
  }
}

export function renderGame(ctx, t) {
  const time = t.time;
  ctx.save();
  if (t.shake > 0) {
    ctx.translate((Math.random() - 0.5) * t.shake, (Math.random() - 0.5) * t.shake);
  }
  drawSky(ctx, t, time);
  drawWater(ctx, t, time);
  drawBanks(ctx, t, time);

  // Fish shadows cruising under the water.
  for (const f of t.shadows) {
    ctx.globalAlpha = 0.35;
    drawFish(ctx, f, f.x, f.y, f.dir, 0.9);
    ctx.globalAlpha = 1;
  }

  drawAngler(ctx, t, time);

  // The line, the bobber, the hooked fish.
  const tension = t.screen === 'fight' && t.fish ? t.fish.tension : 0;
  const tip = rodTip(tension);
  drawRod(ctx, tension);
  if (['wait', 'bite', 'fight'].includes(t.screen)) {
    const fish = t.fish;
    if (t.screen === 'fight' && fish) {
      // Line to the surface above the fish, then faintly down to it.
      const sx = clamp(fish.x, 320, 1240);
      drawLine(ctx, tip, sx, WATER_Y + 4, fish.tension > 70 ? 0.1 : 0.5);
      ctx.strokeStyle = 'rgba(240, 240, 230, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, WATER_Y + 4);
      ctx.lineTo(fish.x, fish.y - 6);
      ctx.stroke();
      // The fish, jumping clear of the water when it jumps.
      const jumpY = t.jumpT > 0 ? -34 * Math.sin((0.55 - t.jumpT) / 0.55 * Math.PI) : 0;
      drawFish(ctx, fish, fish.x, fish.y + jumpY, fish.dir, 1.15);
      if (t.jumpT > 0) spawnSplash(t.rings, fish.x, WATER_Y + 4, false);
    } else {
      drawLine(ctx, tip, t.castX, WATER_Y + 6, 0.6);
      drawBobber(ctx, t.castX, WATER_Y + 6, t.bobDip, t.biteFlash);
      if (fish && (fish.state === 'curious' || fish.state === 'nibbling')) {
        ctx.globalAlpha = 0.55;
        drawFish(ctx, fish, fish.x, fish.y, fish.dir, 0.9);
        ctx.globalAlpha = 1;
      }
    }
  }
  drawSplashes(ctx, t.rings, 1 / 60);

  drawTopBar(ctx, t);
  drawLog(ctx, t);

  if (t.screen === 'title') drawTitle(ctx, t, time);
  else if (t.screen === 'cast') drawCastMeter(ctx, t.castPower, t.phaseIndex);
  else if (t.screen === 'fight' && t.fish) {
    drawTensionMeter(ctx, t.fish.tension, Math.min(FIGHT.snapAt, lineOf(t.purse).strength + 30));
    drawHint(ctx, fightReadout(t.fish));
  } else if (t.screen === 'bite') {
    drawHint(ctx, 'STRIKE NOW — click or SPACE!');
  } else if (t.screen === 'caught') {
    drawCatchCard(ctx, t, time);
  } else if (t.hintT > 0) {
    drawHint(ctx, t.hint);
  }
  if (t.screen === 'shop') drawShop(ctx, t, null);
  if (t.screen === 'dayend') drawDayEnd(ctx, t);
  if (isMuted()) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('muted (M)', VIEW_W - 14, VIEW_H - 12);
  }
  ctx.restore();
}

/** Boot the game on a canvas. Returns the game state for tests and shots. */
export function boot(canvas, seedText) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed') || seedText || 'carroway-1';
  const t = createGame(seed);
  const input = newInput();
  bindInput(input, canvas);
  const shot = params.get('shot');
  if (shot) {
    // A staged screenshot: play the real game forward to the named scene,
    // then hold it still for the camera.
    stageShot(shot, t);
    renderGame(ctx, t);
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (shot) {
      // The staged frame is already rendered; keep rendering it so the
      // water keeps moving, but never advance the game past the shot.
      renderGame(ctx, t);
      requestAnimationFrame(frame);
      return;
    }
    ensureAudio();
    updateGame(t, input, dt);
    renderGame(ctx, t);
    endFrameInput(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { game: t, input, ctx };
}
