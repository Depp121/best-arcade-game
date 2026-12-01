// LUMEN DRIFT's rules: a light-skiff harvests falling starlight orbs while storm shards,
// drawn toward the ship, rain down. Orbs build a combo multiplier; a missed orb or a shard
// hit breaks it. Collect the wave's quota of orbs to clear the wave and face a faster storm.
// Three lives; the run ends when they are gone.
//
// The world is stepped in fixed 1/60 s steps. `armed` is false on the title and game-over
// screens: the field still drifts behind them, but nothing can be collected or hit.

import { COMBO, FIELD, ORB, PLAYER, SHARD, WAVE, WORLD_GEN } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_GOLD = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_DASH = 32;
export const EVENT_MISS = 64;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function quotaForWave(wave) {
  return WAVE.quotaBase + WAVE.quotaPerWave * (wave - 1);
}

export function comboMultiplier(combo) {
  return Math.min(1 + Math.floor(combo / COMBO.perMultiplier), COMBO.maxMultiplier);
}

function orbSpawnInterval(wave, random) {
  const base = Math.max(ORB.spawnBase + ORB.spawnPerWave * (wave - 1), ORB.spawnMin);
  return base * (0.8 + random() * 0.4);
}

function shardSpawnInterval(wave, random) {
  const base = Math.max(SHARD.spawnBase + SHARD.spawnPerWave * (wave - 1), SHARD.spawnMin);
  return base * (0.8 + random() * 0.4);
}

export function createWorld(random) {
  const state = {
    player: { x: 640, y: 600, vx: 0, vy: 0, lives: PLAYER.lives, invuln: 0, dashLeft: 0, dashCooldown: 0, dashX: 0, dashY: -1, tilt: 0 },
    orbs: [],
    shards: [],
    particles: [],
    stars: [],
    nebulae: [],
    dust: [],
    score: 0,
    combo: 0,
    wave: 1,
    quota: quotaForWave(1),
    quotaCollected: 0,
    orbsCollected: 0,
    goldCollected: 0,
    shardsHit: 0,
    elapsed: 0,
    over: false,
    armed: false,
    banner: null,
    shake: 0,
    orbTimer: 0.6,
    shardTimer: 2.2,
    orbSpawns: 0,
  };

  function scatterSky() {
    state.stars = [];
    for (let i = 0; i < WORLD_GEN.stars; i++) {
      state.stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        r: 0.6 + random() * 1.7,
        phase: random() * Math.PI * 2,
        warm: random() < 0.25,
      });
    }
    state.nebulae = [];
    for (let i = 0; i < WORLD_GEN.nebulae; i++) {
      state.nebulae.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        r: 140 + random() * 220,
        hue: i % 3,
        alpha: 0.10 + random() * 0.08,
      });
    }
    state.dust = [];
    for (let i = 0; i < WORLD_GEN.dust; i++) {
      state.dust.push({ x: random() * FIELD.width, y: random() * FIELD.height, s: 0.2 + random() * 0.5 });
    }
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.4 + random() * 0.35,
        maxLife: 0.75,
        color,
        size: 2 + random() * 3,
      });
    }
    if (state.particles.length > 320) state.particles.splice(0, state.particles.length - 320);
  }

  function spawnOrb() {
    state.orbSpawns += 1;
    const gold = state.orbSpawns % ORB.goldEvery === 0;
    state.orbs.push({
      x: 40 + random() * (FIELD.width - 80),
      y: -24,
      vy: ORB.fallBase + ORB.fallPerWave * (state.wave - 1) + random() * ORB.fallRandom,
      phase: random() * Math.PI * 2,
      wobble: 14 + random() * 22,
      gold,
      r: gold ? ORB.goldRadius : ORB.radius,
    });
  }

  function spawnShard() {
    state.shards.push({
      x: 40 + random() * (FIELD.width - 80),
      y: -30,
      vx: (random() - 0.5) * 40,
      vy: SHARD.fallBase + SHARD.fallPerWave * (state.wave - 1) + random() * SHARD.fallRandom,
      spin: random() * Math.PI * 2,
      spinSpeed: (random() - 0.5) * 4,
      r: SHARD.radius,
    });
  }

  function collectOrb(orb) {
    state.combo += orb.gold ? 2 : 1;
    const mult = comboMultiplier(state.combo);
    state.score += (orb.gold ? ORB.goldPoints : ORB.points) * mult;
    state.orbsCollected += 1;
    if (orb.gold) state.goldCollected += 1;
    burst(orb.x, orb.y, orb.gold ? '#ffd23e' : '#5ff2d6', orb.gold ? 22 : 12, 180);
    state.quotaCollected += 1;
    if (state.quotaCollected >= state.quota) {
      state.score += WAVE.clearBonus * state.wave;
      state.banner = { text: `WAVE ${state.wave} CLEAR`, sub: `+${WAVE.clearBonus * state.wave} bonus`, t: 2.2 };
      state.wave += 1;
      state.quota = quotaForWave(state.wave);
      state.quotaCollected = 0;
      return EVENT_WAVE;
    }
    return 0;
  }

  function hitShard(shard) {
    const p = state.player;
    p.lives -= 1;
    state.shardsHit += 1;
    state.combo = 0;
    p.invuln = PLAYER.invulnerable;
    state.shake = 0.4;
    burst(p.x, p.y, '#ff4d6d', 26, 260);
    burst(shard.x, shard.y, '#ff8fa3', 12, 160);
    if (p.lives <= 0) {
      state.over = true;
      state.armed = false;
      burst(p.x, p.y, '#e8f4ff', 40, 320);
      return EVENT_OVER;
    }
    return 0;
  }

  function reset() {
    state.player = { x: 640, y: 600, vx: 0, vy: 0, lives: PLAYER.lives, invuln: 0, dashLeft: 0, dashCooldown: 0, dashX: 0, dashY: -1, tilt: 0 };
    state.orbs = [];
    state.shards = [];
    state.particles = [];
    state.score = 0;
    state.combo = 0;
    state.wave = 1;
    state.quota = quotaForWave(1);
    state.quotaCollected = 0;
    state.orbsCollected = 0;
    state.goldCollected = 0;
    state.shardsHit = 0;
    state.elapsed = 0;
    state.over = false;
    state.armed = false;
    state.banner = null;
    state.shake = 0;
    state.orbTimer = 0.6;
    state.shardTimer = 2.2;
    state.orbSpawns = 0;
    scatterSky();
  }

  function arm() {
    state.armed = true;
    state.banner = { text: 'WAVE 1', sub: `Collect ${state.quota} orbs — dodge the shards`, t: 2.4 };
  }

  /**
   * Advance the world one fixed step. `input` is { mx, my, dash, mouse, now }:
   * mx/my -1..1 from keys, mouse {x, y, at} in field pixels (or null).
   * Returns an EVENT_* bitmask.
   */
  function step(dt, input) {
    let events = 0;
    const p = state.player;
    state.elapsed += dt;
    if (state.banner !== null) {
      state.banner.t -= dt;
      if (state.banner.t <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // --- steering: keys win; otherwise ease toward the mouse pointer ---
    let mx = input.mx;
    let my = input.my;
    if (mx === 0 && my === 0 && input.mouse !== null && input.now - input.mouse.at < 2500) {
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        const ease = Math.min(1, d / 70);
        mx = (dx / d) * ease;
        my = (dy / d) * ease;
      }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    if (len > 0.05) {
      p.dashX = mx / (len || 1);
      p.dashY = my / (len || 1);
    }

    // --- dash: a burst of speed plus brief invulnerability ---
    if (input.dash && state.armed && p.dashCooldown <= 0 && p.dashLeft <= 0) {
      p.dashLeft = PLAYER.dashSeconds;
      p.dashCooldown = PLAYER.dashCooldown;
      burst(p.x, p.y, '#7fe7ff', 14, 140);
      events |= EVENT_DASH;
    }
    const speed = PLAYER.speed * (p.dashLeft > 0 ? PLAYER.dashMultiplier : 1);
    if (p.dashLeft > 0) p.dashLeft -= dt;
    const dirX = p.dashLeft > 0 ? p.dashX : mx;
    const dirY = p.dashLeft > 0 ? p.dashY : my;
    p.vx = dirX * speed;
    p.vy = dirY * speed;
    p.x = clamp(p.x + p.vx * dt, PLAYER.minX, PLAYER.maxX);
    p.y = clamp(p.y + p.vy * dt, PLAYER.minY, PLAYER.maxY);
    p.tilt += ((mx * 0.35) - p.tilt) * Math.min(1, 10 * dt);

    // --- spawning ---
    state.orbTimer -= dt;
    if (state.orbTimer <= 0) {
      spawnOrb();
      state.orbTimer = orbSpawnInterval(state.wave, random);
    }
    state.shardTimer -= dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = shardSpawnInterval(state.wave, random);
    }

    // --- orbs drift down, wobbling ---
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.y += o.vy * dt;
      o.x += Math.sin(state.elapsed * 2.2 + o.phase) * o.wobble * dt;
      if (o.y > FIELD.height + 32) {
        state.orbs.splice(i, 1);
        if (state.armed && state.combo > 0) {
          state.combo = 0;
          events |= EVENT_MISS;
        }
      }
    }

    // --- shards fall and steer gently toward the skiff ---
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const s = state.shards[i];
      const wantVx = clamp((p.x - s.x) * 0.5, -SHARD.homeMaxVx, SHARD.homeMaxVx);
      s.vx += (wantVx - s.vx) * Math.min(1, 1.4 * dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.spin += s.spinSpeed * dt;
      if (s.y > FIELD.height + 44) state.shards.splice(i, 1);
    }

    // --- particles ---
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 2.2 * dt;
      pt.vy *= 1 - 2.2 * dt;
    }

    if (!state.armed) return events;

    // --- pickups ---
    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < o.r + PLAYER.radius) {
        state.orbs.splice(i, 1);
        events |= o.gold ? EVENT_GOLD : EVENT_PICKUP;
        events |= collectOrb(o);
      }
    }

    // --- shard hits (dash and post-hit invulnerability both protect) ---
    if (p.invuln <= 0 && p.dashLeft <= 0) {
      for (let i = state.shards.length - 1; i >= 0; i--) {
        const s = state.shards[i];
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < s.r + PLAYER.radius - 4) {
          state.shards.splice(i, 1);
          events |= EVENT_HIT;
          events |= hitShard(s);
          break;
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, arm, step };
}
