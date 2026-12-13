// Fish: species behaviour, the bite, and the fight. A fish is a small state
// machine — cruising, curious, nibbling, hooked, running, tired — and the
// fight is won by reading which state it is in, not by holding the reel.
import { SPECIES, SPOTS, FIGHT } from './config.js';
import { clamp, pickWeighted } from './random.js';

/** Which species can bite right now, weighted by spot, phase, bait and gear. */
export function biteTable(spotId, phaseId, baitId, lineId) {
  const spot = SPOTS.find((s) => s.id === spotId);
  const rows = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(spotId)) continue;
    if (!sp.phases.includes(phaseId)) continue;
    let w = 10;
    if (sp.id === 'koi' || sp.id === 'carp') w = 3 + spot.rare * 14;
    if (baitId && sp.id && baitLikes(baitId).includes(sp.id)) w *= 1.8;
    if (lineId === 'fluoro') w *= 1.15;
    if (lineId === 'braid' && (sp.id === 'koi' || sp.id === 'trout')) w *= 0.85;
    rows.push([sp, w]);
  }
  return rows;
}

function baitLikes(baitId) {
  const table = {
    bread: ['bluegill', 'perch', 'carp'],
    worm: ['perch', 'bass', 'catfish', 'bluegill'],
    cricket: ['trout', 'bass', 'bluegill'],
    spinner: ['trout', 'bass', 'koi'],
  };
  return table[baitId] ?? [];
}

/** Roll one fish for the current cast, or null when nothing is hungry. */
export function rollFish(rng, spotId, phaseId, baitId, lineId) {
  const table = biteTable(spotId, phaseId, baitId, lineId);
  if (table.length === 0) return null;
  const sp = pickWeighted(rng, table);
  const weight = sp.minW + rng() * (sp.maxW - sp.minW);
  const value = Math.max(1, Math.round(sp.base * (weight / sp.minW) * (0.9 + rng() * 0.25)));
  return makeFish(sp, weight, value, rng);
}

export function makeFish(sp, weight, value, rng) {
  return {
    species: sp,
    weight,
    value,
    // swim state
    x: 0,
    y: 0,
    dir: rng() > 0.5 ? 1 : -1,
    speed: sp.speed,
    state: 'cruising', // cruising | curious | nibbling | hooked | running | tired
    stateT: 0,
    nibbles: 0,
    nibblesNeeded: 1 + Math.floor(rng() * 3),
    // fight state
    stamina: sp.stamina,
    tension: 0,
    distance: 0, // how far out the fish is, in cast units
    runT: 0,
    runDir: 0,
    jumpT: 0,
    snapT: 0,
    slackT: 0,
    phase: 0, // swim-cycle phase for the tail
  };
}

/** The fish's swim-cycle phase advances with time; the tail follows it. */
export function swimPhase(fish, dt) {
  fish.phase += dt * (4 + fish.speed * 2.4);
}

/**
 * Decide the fish's next move in the fight. Returns 'run' when it bolts,
 * 'jump' when it clears the water, 'calm' when it is tired or circling.
 * Aggressive fish run often; tired fish (low stamina) barely run at all.
 */
export function fightMove(fish, rng, dt) {
  fish.stateT += dt;
  if (fish.stamina <= 12) {
    fish.state = 'tired';
    return 'calm';
  }
  const runChance = fish.species.aggression * 0.55 * dt * (fish.stamina / fish.species.stamina + 0.4);
  if (fish.state !== 'running' && rng() < runChance) {
    fish.state = 'running';
    fish.stateT = 0;
    fish.runT = 0.7 + rng() * 1.1;
    fish.runDir = rng() > 0.5 ? 1 : -1;
    return 'run';
  }
  if (fish.state === 'running') {
    fish.runT -= dt;
    if (fish.runT <= 0) {
      fish.state = 'hooked';
      fish.stateT = 0;
      if ((fish.species.shape === 'bass' || fish.species.shape === 'trout') && rng() < 0.5) {
        fish.jumpT = 0.55;
        return 'jump';
      }
    }
    return 'run';
  }
  return 'calm';
}

/**
 * Step the fight one tick. `reeling` is true while the player holds the
 * reel. Returns 'fighting' | 'caught' | 'snapped' | 'escaped'.
 */
export function stepFight(fish, reeling, rodControl, lineStrength, dt) {
  // Tension: reeling pulls it up, a run pulls it up faster, easing lets it fall.
  let dTension = 0;
  if (reeling) dTension += FIGHT.tensionReel * rodControl;
  else dTension -= FIGHT.tensionRelax;
  if (fish.state === 'running') dTension += FIGHT.tensionRun;
  fish.tension = clamp(fish.tension + dTension * dt, 0, 120);

  // Distance: reeling closes it, a run opens it, a calm fish holds.
  if (reeling) fish.distance -= FIGHT.reelIn * rodControl * dt;
  if (fish.state === 'running') fish.distance += FIGHT.runAway * dt;
  fish.distance = clamp(fish.distance, 0, 320);

  // Stamina: reeling in calm water tires the fish; a run tires it less.
  if (reeling && fish.state !== 'running') fish.stamina -= FIGHT.staminaDrainReel * dt;
  else if (fish.state === 'running') fish.stamina -= FIGHT.staminaDrainRun * dt;
  else fish.stamina = Math.min(fish.species.stamina, fish.stamina + FIGHT.staminaRegen * dt);

  // The line snaps when tension stays past what the line can hold.
  const snapLimit = Math.min(FIGHT.snapAt, lineStrength + 30);
  if (fish.tension >= snapLimit) {
    fish.snapT += dt;
    if (fish.snapT >= FIGHT.snapGrace) return 'snapped';
  } else {
    fish.snapT = 0;
  }
  // The fish shakes free when the line stays slack too long.
  if (fish.tension <= FIGHT.slackAt) {
    fish.slackT += dt;
    if (fish.slackT >= FIGHT.slackGrace) return 'escaped';
  } else {
    fish.slackT = 0;
  }
  if (fish.distance <= 0 && fish.stamina <= 14) return 'caught';
  if (fish.distance <= 0 && fish.state === 'tired') return 'caught';
  return 'fighting';
}

/** A one-line read on the fight for the HUD: what the fish is doing now. */
export function fightReadout(fish) {
  if (fish.state === 'running') return fish.runDir > 0 ? 'RUNNING RIGHT — ease off!' : 'RUNNING LEFT — ease off!';
  if (fish.state === 'tired') return 'TIRED — reel it in now!';
  if (fish.jumpT > 0) return 'IT JUMPS!';
  if (fish.tension >= 72) return 'LINE SCREAMING — let go!';
  if (fish.tension <= 12) return 'TOO SLACK — it will shake free!';
  return 'Steady… reel when it calms.';
}

/** Draw one fish at (x, y), facing `dir`, at `scale`, mid-swim-cycle. */
export function drawFish(ctx, fish, x, y, dir, scale) {
  const sp = fish.species;
  const wag = Math.sin(fish.phase) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(wag * 0.4);
  const body = sp.color;
  const belly = sp.belly;
  // Tail: wagging fin.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-40, -11 - Math.sin(fish.phase) * 6);
  ctx.lineTo(-40, 11 + Math.sin(fish.phase) * 6);
  ctx.closePath();
  ctx.fill();
  // Body: species shape.
  ctx.beginPath();
  if (sp.shape === 'panfish') ctx.ellipse(0, 0, 27, 17, 0, 0, Math.PI * 2);
  else if (sp.shape === 'perch') ctx.ellipse(0, 0, 32, 13, 0, 0, Math.PI * 2);
  else if (sp.shape === 'bass') ctx.ellipse(0, 0, 36, 14, 0, 0, Math.PI * 2);
  else if (sp.shape === 'trout') ctx.ellipse(0, 0, 34, 12, -0.06, 0, Math.PI * 2);
  else if (sp.shape === 'catfish') ctx.ellipse(0, 0, 38, 12, 0, 0, Math.PI * 2);
  else if (sp.shape === 'carp') ctx.ellipse(0, 0, 34, 16, 0, 0, Math.PI * 2);
  else ctx.ellipse(0, 0, 32, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(2, 6, 24, 8, 0, 0, Math.PI);
  ctx.fill();
  // Species marks: perch stripes, trout spots, koi patches, carp scales.
  ctx.fillStyle = 'rgba(20, 30, 20, 0.35)';
  if (sp.shape === 'perch') {
    for (let i = -1; i < 2; i += 1) {
      ctx.fillRect(i * 11 - 3, -12, 5, 24);
    }
  } else if (sp.shape === 'trout') {
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(-18 + i * 6, -4 + ((i * 7) % 9) - 4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.shape === 'koi') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-6, -5, 10, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.shape === 'carp') {
    ctx.strokeStyle = 'rgba(20, 30, 20, 0.25)';
    for (let i = -2; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(i * 10, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Dorsal fin.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.lineTo(6, -20);
  ctx.lineTo(14, -10);
  ctx.closePath();
  ctx.fill();
  // Catfish whiskers.
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = 'rgba(230,230,230,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(32, 2);
    ctx.quadraticCurveTo(44, 6, 48, 12);
    ctx.moveTo(32, -2);
    ctx.quadraticCurveTo(44, -6, 48, -12);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(22, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(23, -5, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
