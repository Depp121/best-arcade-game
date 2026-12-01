// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real rules
// forward from a fresh world for a fixed amount of game time, steered by a simple autopilot
// (chase the nearest orb, gold first; veer away from shards that get close; dash out of a
// shard's path), so the frame is what a real game looks like and the same seed always gives
// the same frame.

import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 40;
const WAVE_EXTRA_SECONDS = 8;
const END_PLAY_SECONDS = 25;
const END_LIMIT_SECONDS = 600;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** No input at all: stand still, dash never. */
function idle() {
  return { mx: 0, my: 0, dash: false, mouse: null, now: 0 };
}

/** The autopilot's one step of input for the current state. */
function pilot(state) {
  const p = state.player;
  let mx = 0;
  let my = 0;
  let dash = false;

  // Chase the nearest orb; a gold orb is worth a detour.
  let target = null;
  let bestScore = Infinity;
  for (const o of state.orbs) {
    const d = dist(p.x, p.y, o.x, o.y);
    const weighted = o.gold ? d * 0.55 : d;
    if (weighted < bestScore) {
      bestScore = weighted;
      target = o;
    }
  }
  if (target !== null) {
    const d = Math.max(1, dist(p.x, p.y, target.x, target.y));
    mx += ((target.x - p.x) / d) * 1.0;
    my += ((target.y - p.y) / d) * 1.0;
  } else {
    // Nothing to chase: drift toward the middle of the field.
    const d = Math.max(1, dist(p.x, p.y, 640, 420));
    mx += ((640 - p.x) / d) * 0.5;
    my += ((420 - p.y) / d) * 0.5;
  }

  // Shards: push away from any that get close, and dash when one is right on top of us.
  for (const s of state.shards) {
    const d = dist(p.x, p.y, s.x, s.y);
    if (d < 150) {
      const w = (150 - d) / 150;
      mx += ((p.x - s.x) / Math.max(1, d)) * w * 1.8;
      my += ((p.y - s.y) / Math.max(1, d)) * w * 1.8;
      if (d < 85 && p.dashCooldown <= 0) dash = true;
    }
  }

  // Stay inside the field: steer back from the edges.
  if (p.x < 120) mx += 0.8;
  if (p.x > 1160) mx -= 0.8;
  if (p.y < 160) my += 0.8;
  if (p.y > 640) my -= 0.8;

  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  return { mx, my, dash, mouse: null, now: 0 };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  world.arm();
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) world.step(STEP, pilot(world.state));
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    // Play until wave 2 (or later) starts, then keep flying a little so the storm is thick.
    let steps = 0;
    const maxSteps = Math.ceil(240 / STEP);
    let extra = 0;
    while (steps < maxSteps) {
      world.step(STEP, pilot(world.state));
      steps += 1;
      if (world.state.over) break;
      if (world.state.wave >= 2) {
        extra += 1;
        if (extra >= WAVE_EXTRA_SECONDS / STEP) break;
      }
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // Fly well first (so the run has a real score), then go idle: the homing shards
    // find the still skiff on their own.
    for (let index = 0; index < END_PLAY_SECONDS / STEP; index += 1) {
      if (world.step(STEP, pilot(world.state)) & EVENT_OVER) break;
    }
    if (!world.state.over) {
      for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
        if (world.step(STEP, idle()) & EVENT_OVER) break;
      }
    }
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // start: a few calm seconds behind the title.
  world.state.armed = false;
  for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, idle());
  return { screen: SCREEN_TITLE, best: 0 };
}
