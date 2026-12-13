// Shop and day log: what the day was worth. The shop sells rods, lines and
// bait that change the cast, the bite and the fight for real; the log lists
// every catch and the day's running total in coins.
import { RODS, LINES, BAITS } from './config.js';

/** The player's purse and tackle. */
export function newPurse() {
  return {
    coins: 0,
    rod: 'twig',
    line: 'twine',
    bait: 'bread',
    ownedRods: ['twig'],
    ownedLines: ['twine'],
    ownedBaits: ['bread'],
    catches: [], // {name, aka, weight, value, phase, spot}
    sold: 0,
  };
}

export function rodOf(purse) {
  return RODS.find((r) => r.id === purse.rod);
}
export function lineOf(purse) {
  return LINES.find((l) => l.id === purse.line);
}
export function baitOf(purse) {
  return BAITS.find((b) => b.id === purse.bait);
}

/** Buying bait spends coins and the bait is used up on the next cast. */
export function buyBait(purse, baitId) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || bait.price === 0) {
    purse.bait = baitId;
    return { ok: true, spent: 0 };
  }
  if (purse.coins < bait.price) return { ok: false, spent: 0, reason: 'Not enough coins.' };
  purse.coins -= bait.price;
  purse.bait = baitId;
  if (!purse.ownedBaits.includes(baitId)) purse.ownedBaits.push(baitId);
  return { ok: true, spent: bait.price };
}

export function buyRod(purse, rodId) {
  const rod = RODS.find((r) => r.id === rodId);
  if (!rod) return { ok: false, reason: 'No such rod.' };
  if (purse.ownedRods.includes(rodId)) {
    purse.rod = rodId;
    return { ok: true, spent: 0 };
  }
  if (purse.coins < rod.price) return { ok: false, reason: 'Not enough coins.' };
  purse.coins -= rod.price;
  purse.ownedRods.push(rodId);
  purse.rod = rodId;
  return { ok: true, spent: rod.price };
}

export function buyLine(purse, lineId) {
  const line = LINES.find((l) => l.id === lineId);
  if (!line) return { ok: false, reason: 'No such line.' };
  if (purse.ownedLines.includes(lineId)) {
    purse.line = lineId;
    return { ok: true, spent: 0 };
  }
  if (purse.coins < line.price) return { ok: false, reason: 'Not enough coins.' };
  purse.coins -= line.price;
  purse.ownedLines.push(lineId);
  purse.line = lineId;
  return { ok: true, spent: line.price };
}

/** A catch is counted at once: the log grows and the coins arrive. */
export function logCatch(purse, fish, phaseName, spotName) {
  const entry = {
    name: fish.species.name,
    aka: fish.species.aka,
    weight: fish.weight,
    value: fish.value,
    phase: phaseName,
    spot: spotName,
  };
  purse.catches.push(entry);
  purse.coins += fish.value;
  purse.sold += fish.value;
  return entry;
}

export function dayWorth(purse) {
  return purse.catches.reduce((sum, c) => sum + c.value, 0);
}

export function bestCatch(purse) {
  if (purse.catches.length === 0) return null;
  return purse.catches.reduce((best, c) => (c.value > best.value ? c : best), purse.catches[0]);
}
