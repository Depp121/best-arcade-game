// Everything on screen is drawn from code: a neon starfield, the light-skiff, glowing orbs,
// crystal storm shards, and the HUD (score on top, lives top-left, wave top-right, quota and
// combo under the score). The canvas keeps a fixed 1280x720 logical field and scales to fit
// the window.

import { FIELD, PALETTE } from './config.js';
import { comboMultiplier } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const NEBULA_COLORS = ['#2b1e63', '#3d1e5e', '#142e5e'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /** Field pixels per canvas CSS pixel (mouse coordinates come in CSS pixels). */
  function view() {
    const rect = canvas.getBoundingClientRect();
    return { scale: FIELD.width / rect.width, x: 0, y: 0 };
  }

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.backdropTop);
    g.addColorStop(0.55, PALETTE.backdropMid);
    g.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const n of state.nebulae) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      const color = NEBULA_COLORS[n.hue % NEBULA_COLORS.length];
      rg.addColorStop(0, color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = n.alpha;
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    ctx.globalAlpha = 1;

    for (const s of state.stars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.elapsed * 1.6 + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.warm ? PALETTE.starWarm : PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = PALETTE.dust;
    for (const d of state.dust) {
      ctx.globalAlpha = 0.25;
      ctx.fillRect(d.x, d.y, d.s * 2, d.s * 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawOrb(o) {
    const color = o.gold ? PALETTE.gold : PALETTE.orb;
    const core = o.gold ? PALETTE.goldCore : PALETTE.orbCore;
    const pulse = 1 + 0.12 * Math.sin(o.phase * 3 + o.y * 0.02);
    const r = o.r * pulse;
    const glow = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r * 2.4);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    if (o.gold) {
      ctx.strokeStyle = core;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(o.x + Math.cos(a) * (r + 4), o.y + Math.sin(a) * (r + 4));
        ctx.lineTo(o.x + Math.cos(a) * (r + 12), o.y + Math.sin(a) * (r + 12));
        ctx.stroke();
      }
    }
  }

  function drawShard(s) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.2);
    glow.addColorStop(0, PALETTE.shardGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const rr = i % 2 === 0 ? s.r : s.r * 0.55;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = PALETTE.shard;
    ctx.fill();
    ctx.strokeStyle = PALETTE.shardGlow;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.shardDark;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSkiff(state) {
    const p = state.player;
    if (state.over) return;
    // Blink while invulnerable after a hit (not while dashing).
    if (p.invuln > 0 && p.dashLeft <= 0 && Math.floor(state.elapsed * 14) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.tilt);
    // Engine flame, flickering with speed.
    const flame = 12 + Math.sin(state.elapsed * 40) * 4 + (p.dashLeft > 0 ? 14 : 0);
    ctx.fillStyle = PALETTE.skiffEngine;
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.lineTo(0, 14 + flame);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
    // Wings.
    ctx.fillStyle = PALETTE.skiffWing;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(-24, 16);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(24, 16);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
    // Hull: a dart pointing up.
    ctx.fillStyle = PALETTE.skiffBody;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(8, 8);
    ctx.lineTo(4, 14);
    ctx.lineTo(-4, 14);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    // Cockpit glow.
    ctx.fillStyle = PALETTE.skiffGlow;
    ctx.beginPath();
    ctx.arc(0, -6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Shield ring while dashing or invulnerable.
    if (p.invuln > 0 || p.dashLeft > 0) {
      ctx.strokeStyle = p.dashLeft > 0 ? PALETTE.skiffGlow : 'rgba(127,231,255,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30 + Math.sin(state.elapsed * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawMiniSkiff(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = PALETTE.skiffBody;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.skiffWing;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-14, 8);
    ctx.lineTo(-8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(14, 8);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, muted) {
    // Top strip.
    ctx.fillStyle = 'rgba(10,13,42,0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = 'rgba(127,231,255,0.18)';
    ctx.fillRect(0, 64, FIELD.width, 2);

    // Lives, top-left, as little skiffs.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('LIVES', 24, 20);
    for (let i = 0; i < state.player.lives; i++) {
      drawMiniSkiff(40 + i * 34, 42, 1);
    }

    // Score, top-center.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 20);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(String(state.score), FIELD.width / 2, 48);

    // Wave + quota, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, 20);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 24, 48);

    // Quota progress bar under the score.
    const barW = 200;
    const barX = FIELD.width / 2 - barW / 2;
    const barY = 56;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, barX, barY, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.orb;
    const frac = Math.min(1, state.quotaCollected / state.quota);
    if (frac > 0) {
      roundRect(ctx, barX, barY, barW * frac, 6, 3);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`ORBS ${state.quotaCollected}/${state.quota}`, FIELD.width / 2, barY + 18);

    // Combo, left under the lives.
    const mult = comboMultiplier(state.combo);
    if (state.combo >= 2) {
      ctx.textAlign = 'left';
      ctx.fillStyle = mult >= 3 ? PALETTE.goldText : PALETTE.orb;
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`COMBO x${mult}`, 24, 100);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(`${state.combo} in a row`, 24, 116);
    }

    // Dash cooldown, bottom-center.
    const dashFrac = state.player.dashCooldown > 0 ? 1 - state.player.dashCooldown / 2.0 : 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 10px ${FONT}`;
    ctx.fillText('DASH — SPACE / CLICK', FIELD.width / 2, FIELD.height - 26);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, FIELD.width / 2 - 60, FIELD.height - 20, 120, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = dashFrac >= 1 ? PALETTE.skiffGlow : PALETTE.skiffWing;
    if (dashFrac > 0) {
      roundRect(ctx, FIELD.width / 2 - 60, FIELD.height - 20, 120 * dashFrac, 5, 2.5);
      ctx.fill();
    }

    if (muted) {
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText('MUTED (M)', FIELD.width - 24, FIELD.height - 14);
    }
  }

  function drawBanner(state) {
    if (state.banner === null) return;
    const a = Math.min(1, state.banner.t / 0.4, (2.4 - state.banner.t) / 0.2 + 0.4);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.shadowColor = PALETTE.skiffGlow;
    ctx.shadowBlur = 24;
    ctx.fillText(state.banner.text, FIELD.width / 2, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(state.banner.sub, FIELD.width / 2, 332);
    ctx.globalAlpha = 1;
  }

  function dim(alpha) {
    ctx.fillStyle = `rgba(6,8,24,${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function centerText(text, y, font, color) {
    ctx.textAlign = 'center';
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, FIELD.width / 2, y);
  }

  function drawTitle(state, best) {
    dim(0.45);
    ctx.shadowColor = PALETTE.skiffGlow;
    ctx.shadowBlur = 30;
    centerText('LUMEN DRIFT', 250, `800 84px ${FONT}`, PALETTE.text);
    ctx.shadowBlur = 0;
    centerText('Harvest the starlight. Dodge the storm.', 296, `600 22px ${FONT}`, PALETTE.skiffGlow);
    centerText('Fly with WASD / arrows or the mouse — catch the glowing orbs,', 380, `600 18px ${FONT}`, PALETTE.text);
    centerText('dodge the red storm shards. SPACE or click to dash through danger.', 408, `600 18px ${FONT}`, PALETTE.text);
    centerText(`Clear each wave by collecting its orb quota — combos multiply your score.`, 436, `600 18px ${FONT}`, PALETTE.muted);
    if (best > 0) centerText(`BEST SCORE  ${best}`, 492, `700 20px ${FONT}`, PALETTE.goldText);
    const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = blink;
    centerText('PRESS SPACE OR CLICK TO START', 560, `700 24px ${FONT}`, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    dim(0.55);
    centerText('PAUSED', 330, `800 56px ${FONT}`, PALETTE.text);
    centerText('Press P or Space to keep flying', 380, `600 18px ${FONT}`, PALETTE.muted);
  }

  function drawOver(state, best) {
    dim(0.6);
    centerText('SIGNAL LOST', 250, `800 72px ${FONT}`, PALETTE.danger);
    centerText('The storm took your skiff.', 300, `600 20px ${FONT}`, PALETTE.muted);
    centerText('FINAL SCORE', 380, `600 14px ${FONT}`, PALETTE.muted);
    centerText(String(state.score), 432, `800 64px ${FONT}`, PALETTE.text);
    centerText(`Wave ${state.wave}  ·  ${state.orbsCollected} orbs harvested  ·  ${state.goldCollected} gold`, 486, `600 18px ${FONT}`, PALETTE.text);
    if (state.score >= best && state.score > 0) {
      centerText('NEW BEST!', 524, `700 22px ${FONT}`, PALETTE.goldText);
    } else {
      centerText(`Best score  ${best}`, 524, `600 18px ${FONT}`, PALETTE.muted);
    }
    const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 4);
    ctx.globalAlpha = blink;
    centerText('PRESS ENTER TO FLY AGAIN', 590, `700 22px ${FONT}`, PALETTE.text);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best, muted) {
    ctx.save();
    if (state.shake > 0) {
      const m = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    drawBackground(state);
    for (const o of state.orbs) drawOrb(o);
    for (const s of state.shards) drawShard(s);
    drawParticles(state);
    drawSkiff(state);
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawHud(state, muted);
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, muted);
      drawBanner(state);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, muted);
      drawOver(state, best);
    } else {
      drawHud(state, muted);
      drawBanner(state);
    }
  }

  return { draw, view };
}
