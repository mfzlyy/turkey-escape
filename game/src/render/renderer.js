// Paints a frame. It fits the 1280x720 field to the window (letterboxed, sharp on high-density
// screens), follows Gus with the camera, layers the scenery, props, the farmer, Gus, overhead
// hazards, thrown knives and effects, then the HUD and whichever screen is up.
import { GROUND_Y, TURKEY, VIEW } from '../config.js';
import { MODE_APPROACH, MODE_CONFUSED, MODE_GRAB, MODE_LUNGE, MODE_POUNCE, MODE_SEARCH, MODE_STUNNED, MODE_THROW, MODE_WINDUP } from '../farmer.js';
import { isHideSpot } from '../hazards.js';
import { COURSE_LENGTH, stageBounds } from '../stages.js';
import { SCREEN_END, SCREEN_HOWTO, SCREEN_PAUSED, SCREEN_TITLE } from '../ui.js';
import { DOOR_X, PHASE_CAUGHT, PHASE_ESCAPED } from '../world.js';
import { drawBackdrop, drawDoorway } from './backdrops.js';
import { drawFarmerRimmed } from './farmerArt.js';
import { drawBanner, drawCues, drawHud } from './hud.js';
import { ellipse, INK, TAU } from './ink.js';
import { drawText, measureText } from './lettering.js';
import { drawCorn, drawPropBack, drawPropFront, drawThrownKnife } from './propArt.js';
import { drawEnd, drawHowto, drawPause, drawTitle } from './screens.js';
import { drawTurkey, drawTurkeyRimmed } from './turkeyArt.js';

const G = GROUND_Y;
const BOUNDS = stageBounds();
/** The sticker rim each stage lights its characters with: sunset cream, lantern gold, kitchen white. */
const RIMS = ['#fff1d2', '#ffd27a', '#fff8ea'];

function farmerPose(farmer) {
  switch (farmer.mode) {
    case MODE_WINDUP: return 'windup';
    case MODE_LUNGE: return 'lunge';
    case MODE_STUNNED: return 'flop';
    case MODE_THROW: return 'throw';
    case MODE_SEARCH: return 'search';
    case MODE_CONFUSED: return 'confused';
    case MODE_GRAB: return 'grab';
    case MODE_POUNCE: return 'pounce';
    case MODE_APPROACH: return 'run';
    default: return 'run';
  }
}

function turkeyPose(turkey) {
  if (turkey.stumble > 0) return 'hit';
  if (turkey.ducking) return 'duck';
  if (!turkey.onGround) return turkey.flapTime > 0 ? 'flap' : 'jump';
  return 'run';
}

function drawParticles(ctx, fx, camX) {
  for (const p of fx.particles) {
    const x = p.x - camX;
    const y = G - p.y;
    const fade = 1 - p.life / p.max;
    ctx.save();
    ctx.globalAlpha = Math.min(1, fade * 1.6);
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    if (p.kind === 'feather') ellipse(ctx, p.color ?? '#c8602a', 0, 0, 6 * p.size, 16 * p.size, 0, 2.5);
    else if (p.kind === 'dust' || p.kind === 'smoke') {
      ctx.fillStyle = p.kind === 'smoke' ? 'rgba(60,60,60,0.6)' : 'rgba(240,215,170,0.8)';
      ctx.beginPath();
      ctx.arc(0, 0, (10 + p.life * 30) * p.size, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'star') {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 ? 6 : 15;
        ctx.lineTo(Math.cos((i * TAU) / 10) * r, Math.sin((i * TAU) / 10) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color ?? '#ffe066';
      ctx.fillRect(-5 * p.size, -3 * p.size, 10 * p.size, 6 * p.size);
    }
    ctx.restore();
  }
}

function drawBursts(ctx, fx, camX) {
  for (const b of fx.bursts) {
    const k = b.life / b.max;
    const r = (34 + 46 * k) * b.size;
    ctx.save();
    ctx.translate(b.x - camX, G - b.y);
    ctx.rotate(b.spin);
    ctx.globalAlpha = 1 - k * k;
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const radius = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos((i * TAU) / 16) * radius, Math.sin((i * TAU) / 16) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }
}

/** Speed streaks: horizontal ink-edged slashes trailing behind something moving fast. */
function streaks(ctx, x, y, count, length, color, t) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const ly = y - i * 34;
    const lx = x - ((t * 1100 + i * 47) % 70);
    for (const [width, stroke] of [[11, INK], [6, color]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - length + (i % 2) * 30, ly);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Score pop-ups rise over Gus: one spawned where he was is held from drifting back behind him,
 * so it never lands on the farmer, and every one stays inside the screen's safe margins.
 */
function drawPopups(ctx, fx, camX, gx) {
  for (const pop of fx.popups) {
    const k = pop.life / pop.max;
    const scale = k < 0.15 ? 0.6 + k * 2.7 : 1;
    const half = measureText(pop.text, pop.size) / 2 + 12;
    const x = Math.min(VIEW.width - half, Math.max(half, Math.max(pop.x - camX, gx + 30)));
    drawText(ctx, pop.text, x, Math.max(250, G - pop.y), { size: pop.size * scale, align: 'center', fill: pop.color, alpha: k > 0.75 ? (1 - k) * 4 : 1 });
  }
}

/** Where the camera's left edge is on the course. */
export function cameraX(state) {
  const turkey = state.turkey;
  const x = state.phase === PHASE_ESCAPED ? Math.min(turkey.x, DOOR_X + 60) : turkey.x;
  return x - TURKEY.screenX;
}

export function drawPlayScene(ctx, state, t) {
  const camX = cameraX(state);
  const turkey = state.turkey;
  const farmer = state.farmer;
  const fx = state.fx;
  const rim = RIMS[state.stageIndex];

  const outsideStart = COURSE_LENGTH - camX;
  BOUNDS.forEach(({ start, end }, index) => {
    const x0 = index === 0 ? 0 : Math.max(0, start - camX);
    const x1 = Math.min(VIEW.width, end - camX);
    if (x1 > x0) drawBackdrop(ctx, index, camX, x0, x1, t);
  });
  if (outsideStart < VIEW.width) drawBackdrop(ctx, 3, camX, Math.max(0, outsideStart), VIEW.width, t);
  BOUNDS.forEach(({ end }, index) => {
    const sx = (index === 2 ? DOOR_X + 120 : end) - camX;
    if (sx > -300 && sx < VIEW.width + 300) drawDoorway(ctx, index, sx, t);
  });

  const visible = state.course.entities.filter((e) => e.x - camX < VIEW.width + 320 && e.x + e.w - camX > -320);
  for (const entity of visible) if (isHideSpot(entity)) drawPropBack(ctx, entity, entity.x - camX, G, state.time);
  for (const entity of visible) if (!isHideSpot(entity)) drawPropBack(ctx, entity, entity.x - camX, G, state.time);
  for (const cob of state.course.corn) {
    const sx = cob.x - camX;
    if (!cob.taken && sx > -40 && sx < VIEW.width + 40) drawCorn(ctx, sx, G - cob.y, t, cob.golden);
  }

  const gx = turkey.x - camX;
  const fxs = gx - farmer.gap;
  if (fxs > -260) {
    ellipse(ctx, 'rgba(42,18,10,0.28)', fxs, G + 8, 90, 12, 0, 0);
    if (farmer.mode === MODE_WINDUP) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 30);
      ellipse(ctx, null, fxs + 20, G + 4, 120, 18, 0, 0);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ff3b2f';
      ctx.stroke();
      ctx.restore();
    }
    if (farmer.mode === MODE_LUNGE) streaks(ctx, fxs - 150, G - 60, 3, 200, '#fff4dc', t);
    const pose = state.phase === PHASE_CAUGHT ? 'grab' : farmerPose(farmer);
    drawFarmerRimmed(ctx, fxs, G + 6, { pose, facing: farmer.facing, cycle: farmer.cycle, t, gleam: farmer.mode === MODE_WINDUP ? 1 : 0.3 + 0.3 * Math.sin(t * 5) }, rim);
  }

  if (turkey.hidden) {
    const spot = turkey.hideSpot;
    drawTurkey(ctx, gx, G - (spot.kind === 'hay' ? 64 : spot.kind === 'table' ? 0 : 70), { pose: 'peek', look: farmer.mode === MODE_SEARCH ? 'back' : 'ahead', t });
  } else if (state.phase !== PHASE_CAUGHT || state.phaseTime < 0.4) {
    ellipse(ctx, 'rgba(42,18,10,0.28)', gx, G + 6, 44 * Math.max(0.4, 1 - turkey.y / 300), 8, 0, 0);
    const blink = turkey.hurt > 0 && Math.floor(t * 18) % 2 === 0;
    const close = farmer.gap < 330 || turkey.stumble > 0;
    drawTurkeyRimmed(ctx, gx, G - turkey.y, { pose: turkeyPose(turkey), look: close && turkey.onGround && !turkey.ducking ? 'back' : 'ahead', cycle: turkey.cycle, t, alpha: blink ? 0.45 : 1 }, rim);
    if (turkey.sprinting) streaks(ctx, gx - 150, G - turkey.y - 40, 3, 90, '#fff4dc', t);
  }
  if (state.phase === PHASE_CAUGHT && state.phaseTime >= 0.4) {
    ctx.save();
    ctx.translate(fxs + 136, G - 294);
    ctx.rotate(Math.sin(t * 6) * 0.15);
    drawTurkeyRimmed(ctx, 0, 0, { pose: 'carried', t, scale: 0.9, mood: 'scared' }, rim);
    ctx.restore();
  }

  for (const entity of visible) drawPropFront(ctx, entity, entity.x - camX, G, state.time);
  for (const knife of state.knives) drawThrownKnife(ctx, knife.x - camX, G - knife.y, knife.spin);
  drawParticles(ctx, fx, camX);
  drawBursts(ctx, fx, camX);

  const focusX = Math.max(260, Math.min(900, gx - Math.min(farmer.gap, 500) / 2));
  const focus = ctx.createRadialGradient(focusX, G - 170, 320, focusX, G - 170, 920);
  focus.addColorStop(0, 'rgba(30,10,4,0)');
  focus.addColorStop(1, 'rgba(30,10,4,0.38)');
  ctx.fillStyle = focus;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  drawCues(ctx, state, camX, t);
  drawPopups(ctx, fx, camX, gx);

  const danger = farmer.mode === MODE_WINDUP || farmer.mode === MODE_LUNGE ? 1 : Math.max(0, 1 - (farmer.gap - 120) / 180);
  if (danger > 0 && !turkey.hidden) {
    const vignette = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
    vignette.addColorStop(0, 'rgba(200,20,10,0)');
    vignette.addColorStop(1, `rgba(200,20,10,${0.45 * danger * (0.75 + 0.25 * Math.sin(t * 14))})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (turkey.hidden) {
    const hush = ctx.createRadialGradient(gx, G - 60, 120, gx, G - 60, 900);
    hush.addColorStop(0, 'rgba(10,20,40,0)');
    hush.addColorStop(1, 'rgba(10,20,40,0.55)');
    ctx.fillStyle = hush;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function fit() {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }
  fit();
  window.addEventListener('resize', fit);

  return {
    /** A pointer position in page pixels, as a point on the 1280x720 field. */
    toField(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const ratio = canvas.width / rect.width;
      return { x: ((clientX - rect.left) * ratio - offsetX) / scale, y: ((clientY - rect.top) * ratio - offsetY) / scale };
    },
    draw(view) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1a0d08';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, VIEW.height);
      ctx.clip();
      if (view.screen === SCREEN_TITLE) drawTitle(ctx, view);
      else if (view.screen === SCREEN_HOWTO) drawHowto(ctx, view);
      else if (view.screen === SCREEN_END) drawEnd(ctx, view);
      else {
        const state = view.state;
        const fx = state.fx;
        ctx.save();
        if (fx.shake > 0) ctx.translate(Math.sin(view.clock * 91) * fx.shake * 0.6, Math.cos(view.clock * 77) * fx.shake * 0.5);
        drawPlayScene(ctx, state, view.clock);
        ctx.restore();
        drawHud(ctx, state, view.shownScore, view.muted, view.hover, view.clock, view.record?.furthest ?? 0);
        drawBanner(ctx, state);
        if (fx.flash > 0) {
          ctx.globalAlpha = Math.min(0.5, fx.flash);
          ctx.fillStyle = fx.flashColor;
          ctx.fillRect(0, 0, VIEW.width, VIEW.height);
          ctx.globalAlpha = 1;
        }
        if (view.screen === SCREEN_PAUSED) drawPause(ctx, view);
      }
      ctx.restore();
    },
  };
}
