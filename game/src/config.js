// Spice Rush Kart: every tuning number, colour and name in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Laps of one race. */
export const LAPS = 3;

/** Half-width of the main road and of the shortcut alley, in pixels. */
export const ROAD_HALF = 46;
export const ALLEY_HALF = 28;

/** The morning-market circuit, clockwise. Catmull-Rom points; track.js samples them. */
export const TRACK_POINTS = [
  [250, 205], [470, 152], [730, 150], [990, 185], [1095, 330],
  [1030, 505], [895, 578], [770, 528], [712, 428], [566, 424],
  [486, 522], [362, 580], [228, 522], [176, 360],
];

/** Gang Rempah, the narrow shortcut: it leaves the main road near the
 *  south-east bend and rejoins it on the south straight. Its ends sit on
 *  the main loop, so a kart can only enter it by driving through the gap. */
export const ALLEY_POINTS = [
  [838, 556], [742, 536], [636, 528], [540, 534], [452, 552],
];

/** Where the grid sits: the start line crosses the road just before the
 *  first bend, karts in two columns behind it. */
export const START_POINT = [250, 205];

/** The eight racers, in grid order: the player first, then seven rivals. */
export const RACERS = [
  { name: 'Cabai Merah', short: 'Cabai', color: '#e23b2e', dark: '#8f1d14', accent: '#ffd23e' },
  { name: 'Kunyit Kuning', short: 'Kunyit', color: '#f2b705', dark: '#8a6500', accent: '#7a4a00' },
  { name: 'Daun Teal', short: 'Daun', color: '#0e9a8b', dark: '#07584f', accent: '#d8fff6' },
  { name: 'Terong Ungu', short: 'Terong', color: '#7b4fd0', dark: '#452a7d', accent: '#ffd23e' },
  { name: 'Jahe Oranye', short: 'Jahe', color: '#f27a1a', dark: '#8f4305', accent: '#fff3d6' },
  { name: 'Pandan Hijau', short: 'Pandan', color: '#37a83c', dark: '#1d5c20', accent: '#eaffea' },
  { name: 'Bawang Putih', short: 'Bawang', color: '#f2ede2', dark: '#8a8378', accent: '#e23b2e' },
  { name: 'Lada Hitam', short: 'Lada', color: '#2e2a26', dark: '#100d0b', accent: '#f2b705' },
];

export const KART = {
  length: 34,
  width: 22,
  radius: 15,
  accel: 430,
  brake: 620,
  maxSpeed: 415,
  reverseSpeed: 120,
  turnRate: 2.9,
  driftTurn: 1.65,
  driftChargeTime: 0.55,
  miniBoostTime: 0.75,
  miniBoostSpeed: 150,
  offRoadDrag: 1.9,
  spinTime: 1.0,
  boostTime: 1.25,
  boostSpeed: 230,
  shieldTime: 8,
};

/** Item crates: where they float over the road, as fractions of the lap. */
export const CRATE_SPOTS = [0.08, 0.24, 0.38, 0.52, 0.68, 0.84, 0.94];
export const CRATE_RESPAWN = 4;

export const ITEM = {
  BOOST: 'boost',
  SHIELD: 'shield',
  DURIAN: 'durian',
  MISSILE: 'missile',
};

export const ITEM_NAMES = {
  boost: 'Sambal Boost',
  shield: 'Perisai Kerupuk',
  durian: 'Bom Durian',
  missile: 'Cabai Rudal',
};

export const ITEM_COLORS = {
  boost: '#e23b2e',
  shield: '#f2b705',
  durian: '#7a9a3a',
  missile: '#f27a1a',
};

export const HAZARD_LIFE = 12;
export const MISSILE_SPEED = 640;

export const PALETTE = {
  backdrop: '#241a12',
  ground: '#c9a86a',
  groundDark: '#b08d55',
  stallRoof: ['#c0392b', '#e67e22', '#27ae60', '#2980b9', '#8e44ad', '#d35400'],
  road: '#4a4a52',
  roadEdge: '#f5f0e1',
  roadLine: '#f5f0e1',
  alley: '#6e3b2a',
  alleyEdge: '#e8c37a',
  grass: '#7da65c',
  panel: '#1d130c',
  panelEdge: '#e8c37a',
  text: '#fff6e0',
  muted: '#d8c49a',
  gold: '#f2b705',
  red: '#e23b2e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best race time is kept between visits (this browser only). */
export const BEST_KEY = 'spice-rush-kart.best-ms';
