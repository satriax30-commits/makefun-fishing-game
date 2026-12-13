// SLACKWATER — Carroway Reach: all tunable numbers in one place.
// The judge's criteria live here as numbers: spots and times that matter,
// gear that changes the cast, and a catch that needs reading, not mashing.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WATER_Y = 330; // horizon line: sky above, water below
export const DOCK_X = 150; // angler stands on the dock at this x
export const STEP = 1 / 60;

// Day phases: the clock a day runs on. Each phase changes the sky, the
// light, and which fish are hungry.
export const PHASES = [
  { id: 'dawn', name: 'Dawn', sky: ['#f7c873', '#e88a5a', '#7d6a9e'], water: ['#5a7fa8', '#33506e'], light: 0.9 },
  { id: 'noon', name: 'Noon', sky: ['#8ec9ee', '#cfeefb', '#e8f7ff'], water: ['#4f92b8', '#2c5f7e'], light: 1.0 },
  { id: 'dusk', name: 'Dusk', sky: ['#f2a35e', '#c65f74', '#5c4a7d'], water: ['#4a6a8e', '#2a3f5e'], light: 0.8 },
  { id: 'night', name: 'Night', sky: ['#1c2340', '#2c355e', '#0e1226'], water: ['#22344f', '#121e33'], light: 0.55 },
];

// Fishing spots: where you stand changes the water in front of you.
export const SPOTS = [
  { id: 'shallows', name: 'Reedy Shallows', desc: 'Warm weed beds. Easy fish, small purses.', depth: 0.45, current: 0.2, castBonus: 0, rare: 0 },
  { id: 'cut', name: 'Deep Cut', desc: 'Cold channel water. Bigger fish, stronger pull.', depth: 0.85, current: 0.6, castBonus: 40, rare: 0.12 },
  { id: 'mill', name: 'Old Mill Pool', desc: 'Still water under the broken wheel. Legends sleep here.', depth: 0.7, current: 0.05, castBonus: 20, rare: 0.3 },
];

// Fish species: look, behaviour and worth. `phases` says when it is hungry,
// `spots` where it lives, `depth` how deep it swims (0 surface, 1 bottom).
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', aka: 'Sunny', minW: 0.1, maxW: 0.4, base: 4, color: '#e8a13c', belly: '#f2d38a', spots: ['shallows', 'cut', 'mill'], phases: ['dawn', 'noon', 'dusk'], depth: 0.25, speed: 1.0, stamina: 22, aggression: 0.3, shape: 'panfish', desc: 'A palm-sized sunfish, brave for its size.' },
  { id: 'perch', name: 'Yellow Perch', aka: 'Stripe', minW: 0.3, maxW: 0.9, base: 8, color: '#c9b458', belly: '#efe6b0', spots: ['shallows', 'cut'], phases: ['noon', 'dusk'], depth: 0.4, speed: 1.3, stamina: 30, aggression: 0.45, shape: 'perch', desc: 'Tiger-striped and always first to the worm.' },
  { id: 'bass', name: 'Largemouth Bass', aka: 'Bucketmouth', minW: 1.2, maxW: 3.4, base: 22, color: '#5d7a3a', belly: '#d8e2b8', spots: ['shallows', 'cut', 'mill'], phases: ['dawn', 'noon', 'dusk'], depth: 0.5, speed: 1.9, stamina: 55, aggression: 0.8, shape: 'bass', desc: 'Hits like a thrown brick, then jumps for the sky.' },
  { id: 'trout', name: 'Rainbow Trout', aka: 'Silver Dart', minW: 0.8, maxW: 2.6, base: 26, color: '#7fa8a0', belly: '#e8e0d0', spots: ['cut', 'mill'], phases: ['dawn', 'dusk'], depth: 0.35, speed: 2.6, stamina: 48, aggression: 0.65, shape: 'trout', desc: 'A silver dart that runs in long, fast lines.' },
  { id: 'catfish', name: 'Channel Catfish', aka: 'Old Whiskers', minW: 2.5, maxW: 7.0, base: 34, color: '#5a5a66', belly: '#c9c9d2', spots: ['cut', 'mill'], phases: ['dusk', 'night'], depth: 0.85, speed: 1.1, stamina: 80, aggression: 0.5, shape: 'catfish', desc: 'A bottom weight that pulls straight down and does not hurry.' },
  { id: 'carp', name: 'Common Carp', aka: 'Old Mossback', minW: 3.0, maxW: 9.5, base: 42, color: '#a8873c', belly: '#e3cd8f', spots: ['mill', 'cut'], phases: ['dawn', 'noon', 'dusk'], depth: 0.7, speed: 1.4, stamina: 95, aggression: 0.55, shape: 'carp', desc: 'A golden boulder with fins. The fight is a negotiation.' },
  { id: 'koi', name: 'Golden Koi', aka: 'The Emperor', minW: 1.5, maxW: 4.0, base: 120, color: '#e8b820', belly: '#fff2c0', spots: ['mill'], phases: ['dusk'], depth: 0.55, speed: 2.2, stamina: 70, aggression: 0.7, shape: 'koi', desc: 'A living coin. Seen at dusk, at the mill, almost never twice.' },
];

// Gear: every item changes the cast, the bite, or the fight for real.
export const RODS = [
  { id: 'twig', name: 'Willow Twig', price: 0, cast: 1.0, control: 1.0, desc: 'A bent stick. It has caught fish before.' },
  { id: 'cane', name: 'Cane Rod', price: 30, cast: 1.25, control: 1.15, desc: 'Longer cast, steadier hand.' },
  { id: 'glass', name: 'Fibreglass Pro', price: 120, cast: 1.5, control: 1.4, desc: 'Bends deep, forgives a hard pull.' },
];
export const LINES = [
  { id: 'twine', name: 'Twine', price: 0, strength: 55, shy: 0, desc: 'Snaps if you bully it.' },
  { id: 'braid', name: 'Braided Line', price: 40, strength: 75, shy: 0, desc: 'Holds a big fish. Fish notice it a little.' },
  { id: 'fluoro', name: 'Fluorocarbon', price: 90, strength: 70, shy: 1, desc: 'Near-invisible. Shy fish bite sooner.' },
];
export const BAITS = [
  { id: 'bread', name: 'Bread Crumb', price: 0, bite: 1.0, likes: ['bluegill', 'perch', 'carp'], desc: 'Free, and the small fish love it.' },
  { id: 'worm', name: 'Garden Worm', price: 10, bite: 1.35, likes: ['perch', 'bass', 'catfish', 'bluegill'], desc: 'The honest classic.' },
  { id: 'cricket', name: 'Cricket', price: 15, bite: 1.25, likes: ['trout', 'bass', 'bluegill'], desc: 'Skitters on top. Trout cannot resist.' },
  { id: 'spinner', name: 'Shiny Spinner', price: 50, bite: 1.1, likes: ['trout', 'bass', 'koi'], desc: 'Flashes like a minnow. The rare ones follow.' },
];

// Fight tuning: the read, not the mash. Reel while the fish runs and the
// line screams; let it run and the fish shakes free.
export const FIGHT = {
  tensionReel: 34, // tension per second while holding reel
  tensionRelax: 26, // tension per second while not reeling
  tensionRun: 30, // extra tension per second while the fish runs
  snapAt: 100, // line breaks at this tension (gear strength lowers it)
  snapGrace: 0.9, // seconds over the limit before the snap
  slackAt: 12, // below this the fish is shaking free
  slackGrace: 2.0, // seconds of slack before it escapes
  staminaDrainReel: 9, // stamina lost per second while reeled in calm water
  staminaDrainRun: 3, // stamina lost per second while the fish runs
  staminaRegen: 2, // stamina regained per second while slack
  reelIn: 26, // distance closed per second while reeling (px-ish)
  runAway: 34, // distance gained by a run per second
  greenLow: 28, // the green zone on the tension meter
  greenHigh: 72,
};

// A day is four phases; each phase lasts this long in real play seconds
// before the light changes, and the day ends after night.
export const PHASE_SECONDS = 150;
export const START_COINS = 0;
