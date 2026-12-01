// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// viewport; the whole game happens inside it, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  /** Base cruise speed, pixels per second. */
  speed: 430,
  /** Dash multiplies speed for DASH_SECONDS and grants invulnerability. */
  dashMultiplier: 2.6,
  dashSeconds: 0.22,
  dashCooldown: 2.0,
  /** Invulnerability after taking a hit, in seconds. */
  invulnerable: 1.6,
  lives: 3,
  /** The skiff may fly anywhere in this band (the top strip is the HUD). */
  minY: 96,
  maxY: 688,
  minX: 28,
  maxX: 1252,
};

export const ORB = {
  radius: 13,
  goldRadius: 17,
  /** Points for a plain orb, before the combo multiplier. */
  points: 10,
  goldPoints: 50,
  /** Falling speed at wave 1, plus this much per extra wave. */
  fallBase: 95,
  fallPerWave: 12,
  fallRandom: 45,
  /** Seconds between orb spawns at wave 1; shrinks per wave to a floor. */
  spawnBase: 0.95,
  spawnPerWave: -0.06,
  spawnMin: 0.45,
  /** A gold orb appears roughly this often (one spawn in N orb spawns). */
  goldEvery: 7,
};

export const SHARD = {
  radius: 17,
  fallBase: 145,
  fallPerWave: 18,
  fallRandom: 55,
  spawnBase: 1.7,
  spawnPerWave: -0.11,
  spawnMin: 0.7,
  /** How hard a shard steers sideways toward the skiff (pixels per second squared). */
  homeSteer: 55,
  homeMaxVx: 85,
};

export const WAVE = {
  /** Orbs to collect to clear wave 1; each later wave needs this many more. */
  quotaBase: 12,
  quotaPerWave: 4,
  /** Wave-clear bonus: this many points times the wave just cleared. */
  clearBonus: 100,
};

/** Combo: every orb raises it by 1; the multiplier is 1 + floor(combo / 4), capped at 5. */
export const COMBO = { perMultiplier: 4, maxMultiplier: 5 };

export const WORLD_GEN = {
  stars: 130,
  nebulae: 7,
  dust: 60,
};

export const PALETTE = {
  backdropTop: '#0a0d2a',
  backdropMid: '#141238',
  backdropBottom: '#1d1445',
  nebulaA: '#2b1e63',
  nebulaB: '#3d1e5e',
  nebulaC: '#142e5e',
  star: '#dfe8ff',
  starWarm: '#ffe9b8',
  dust: '#8fa3d9',
  skiffBody: '#e8f4ff',
  skiffWing: '#59c2ff',
  skiffGlow: '#7fe7ff',
  skiffEngine: '#ffb347',
  orb: '#5ff2d6',
  orbCore: '#eafffb',
  gold: '#ffd23e',
  goldCore: '#fff7d6',
  shard: '#ff4d6d',
  shardDark: '#b81f3f',
  shardGlow: '#ff8fa3',
  panel: '#12162e',
  panelEdge: '#3a4a7a',
  text: '#f2f5ff',
  muted: '#a9b4d8',
  danger: '#ff5340',
  goldText: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-drift.best-score';
