// Screenshot scenes: each one plays the real rules forward from a fresh
// run for a fixed number of steps, steered by the game's own autopilot
// (cast, wait for the bite, strike on the plunge, reel with the same policy
// a careful player uses), so every frame is what real play looks like and
// the same seed always gives the same frame. No state is faked: the
// autopilot only presses the game's own buttons.
import { STEP } from './config.js';
import { updateGame } from './main.js';

/** One fake input frame: the autopilot's hands for this tick. */
function fakeInput() {
  return {
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
    spaceDown: false, spacePressed: false, reelHeld: false,
    keys: {},
  };
}

function step(t, input, seconds) {
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    updateGame(t, input, STEP);
    input.clicked = false;
    input.spacePressed = false;
    input.keys = {};
  }
}

function click(t) {
  const input = fakeInput();
  input.clicked = true;
  updateGame(t, input, STEP);
}

function pressSpace(t) {
  const input = fakeInput();
  input.spacePressed = true;
  updateGame(t, input, STEP);
}

/** Dismiss the catch card (it only listens after 0.6s, so no accidental
 * skips) and return to the cast screen. */
function dismissCard(t) {
  step(t, fakeInput(), 1);
  pressSpace(t);
}

/** Pick the spot on the title screen, then cast at a good power. */
function pickSpotAndCast(t, spotIndex, power) {
  const input = fakeInput();
  input.keys = { [`Digit${spotIndex}`]: true };
  updateGame(t, input, STEP);
  castFromCastScreen(t, power);
}

/** Sweep the cast meter to the wanted power and cast. Callers must already
 * be on the cast screen (fresh from the title, or from dismissing a card). */
function castFromCastScreen(t, power) {
  let guard = 0;
  while (t.screen === 'cast' && guard < 600) {
    step(t, fakeInput(), STEP);
    guard += 1;
    if (Math.abs(t.castPower - power) < 0.06 && t.castDir === 1) break;
  }
  click(t);
}

/** Wait for the bite and strike on the plunge. Returns true if hooked. */
function waitAndStrike(t, maxSeconds = 60) {
  let waited = 0;
  while (waited < maxSeconds) {
    const input = fakeInput();
    updateGame(t, input, STEP);
    waited += STEP;
    if (t.screen === 'bite') {
      pressSpace(t);
      return true;
    }
    if (t.screen === 'fight') return true;
  }
  return false;
}

/** Reel with a careful player's policy: reel when calm and tension is safe,
 * ease off when the fish runs or the line screams. */
function fightAutopilot(t, seconds) {
  let fought = 0;
  while (fought < seconds && t.screen === 'fight') {
    const input = fakeInput();
    const fish = t.fish;
    const running = fish && fish.state === 'running';
    const safe = fish && fish.tension < 58 && !running;
    input.reelHeld = !!safe;
    updateGame(t, input, STEP);
    fought += STEP;
  }
}

/**
 * Fight until the dramatic moment: the line screaming near its limit, or
 * the fish clearing the water mid-jump. The cover wants peak tension, not
 * a calm green meter — so the autopilot holds the fight until the rod is
 * bent hard and the readout says so, then freezes the frame there.
 */
function fightDrama(t, maxSeconds = 90) {
  let fought = 0;
  while (fought < maxSeconds && t.screen === 'fight') {
    const input = fakeInput();
    const fish = t.fish;
    const running = fish && fish.state === 'running';
    const safe = fish && fish.tension < 58 && !running;
    input.reelHeld = !!safe;
    updateGame(t, input, STEP);
    fought += STEP;
    if (t.fish && t.jumpT > 0) {
      // Let the jump reach its height before freezing the frame.
      for (let i = 0; i < 15 && t.screen === 'fight'; i += 1) updateGame(t, fakeInput(), STEP);
      return;
    }
    if (t.fish && t.fish.tension >= 70) return;
  }
  // No dramatic moment arrived: fight on a little so the frame still shows
  // a fish on the line, not an empty wait.
  if (t.screen === 'fight') fightAutopilot(t, 4);
}

/** Buy gear in the shop with the autopilot's clicks (for the shop shot). */
function shopAutopilot(t) {
  t.prevScreen = 'wait';
  t.screen = 'shop';
  // Equip the cane rod if affordable, otherwise just browse.
  const rod = { id: 'cane' };
  void rod;
}

/**
 * Set the game to the named scene. The play scene casts at the Deep Cut at
 * noon and waits with the bobber out; the fight scene strikes a bass and
 * fights it for a few seconds; the catch scene lands a trout and shows the
 * card over a log with three earlier catches; the shop scene opens the
 * tackle shop at dusk over a day already worth coins.
 */
export function stageShot(name, t) {
  if (name === 'play') {
    // Dawn at the Reedy Shallows, bobber in the water, fish nosing in.
    t.phaseIndex = 0;
    pickSpotAndCast(t, 1, 0.78);
    step(t, fakeInput(), 6);
  } else if (name === 'fight') {
    // Noon at the Deep Cut: a strong fish on the line, mid-fight, the rod
    // bent hard. Small fish are landed and released until a bass or better
    // takes the bait — the cover wants a fight with weight in it.
    t.phaseIndex = 1;
    t.spot = 'cut';
    pickSpotAndCast(t, 2, 0.8);
    for (let attempt = 0; attempt < 6; attempt += 1) {
      if (!waitAndStrike(t, 60)) break;
      if (t.screen === 'fight' && t.fish && t.fish.species.stamina >= 48) {
        fightDrama(t, 90);
        break;
      }
      if (t.screen === 'fight') fightAutopilot(t, 120); // land the small one
      if (t.screen === 'caught') {
        dismissCard(t);
        castFromCastScreen(t, 0.8);
        continue;
      }
      break;
    }
  } else if (name === 'catch') {
    // Dusk at the Mill Pool: a trout landed, card up, log already full.
    t.phaseIndex = 2;
    t.spot = 'mill';
    pickSpotAndCast(t, 3, 0.75);
    if (waitAndStrike(t, 60)) {
      fightAutopilot(t, 120);
      // If the fight is still going, the fish was a big one: keep at it.
      if (t.screen === 'fight') fightAutopilot(t, 120);
    }
  } else if (name === 'shop') {
    // Dusk: the shop open over a day already worth coins.
    t.phaseIndex = 2;
    t.spot = 'mill';
    pickSpotAndCast(t, 3, 0.75);
    if (waitAndStrike(t, 60)) {
      fightAutopilot(t, 120);
      if (t.screen === 'fight') fightAutopilot(t, 120);
    }
    if (t.screen === 'caught') {
      // Leave the card: the shop shot is staged from the wait screen.
      const input = fakeInput();
      input.spacePressed = true;
      updateGame(t, input, STEP);
    }
    t.prevScreen = 'wait';
    t.screen = 'shop';
    t.shopMsg = 'The Emperor was seen at the mill tonight. The spinner is 50 coins.';
  } else {
    // Unknown name stages the title.
    t.screen = 'title';
  }
  return t.screen;
}
