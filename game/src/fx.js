// Cosmetic effects the simulation sets off: flying feathers, dust, sparks, splinters and stars,
// floating score pop-ups, screen shake, white flashes and hit-stop. Positions are on the course
// (x) and above the floor (y). They have their own seeded random numbers, so effects never
// change the course and a screenshot scene always looks the same.
import { createRandom } from './random.js';

const GRAVITY = { feather: -160, dust: 60, spark: -1400, splinter: -1800, star: 0, corn: -300, smoke: 90, flame: 220 };

export function createFx(seed) {
  const rng = createRandom(seed ^ 0x5eed);
  const fx = {
    particles: [],
    popups: [],
    shake: 0,
    flash: 0,
    flashColor: '#ffffff',
    hitstop: 0,
    vignette: 0,
    reset() {
      fx.particles.length = 0;
      fx.popups.length = 0;
      fx.bursts.length = 0;
      fx.shake = 0;
      fx.flash = 0;
      fx.hitstop = 0;
      fx.vignette = 0;
    },
    emit(kind, x, y, count, spread = 1, colors = null) {
      for (let i = 0; i < count; i += 1) {
        const angle = rng.range(0, Math.PI * 2);
        const power = rng.range(0.35, 1) * spread;
        fx.particles.push({
          kind, x, y,
          vx: Math.cos(angle) * 320 * power + (kind === 'dust' ? -120 : 0),
          vy: Math.abs(Math.sin(angle)) * 420 * power + (kind === 'feather' ? 120 : 0),
          life: 0, max: kind === 'feather' ? rng.range(1.1, 1.8) : kind === 'star' ? 1.2 : rng.range(0.35, 0.8),
          rot: rng.range(0, 6.28), vr: rng.range(-9, 9), size: rng.range(0.7, 1.3),
          color: colors ? rng.pick(colors) : null, sway: rng.range(0, 6.28),
        });
      }
    },
    bursts: [],
    /** A spiky comic impact star that pops and fades in a quarter of a second. */
    burst(x, y, color = '#fff4c2', size = 1) {
      fx.bursts.push({ x, y, color, size, life: 0, max: 0.28, spin: rng.range(0, 6.28) });
    },
    popup(x, y, text, color = '#ffe066', size = 30) {
      const crowd = fx.popups.filter((pop) => Math.abs(pop.x - x) < 400 && pop.life < 0.8).length;
      fx.popups.push({ x, y: y + crowd * 40, text, color, size, life: 0, max: 1.1 });
    },
    kick(shake, flash = 0, color = '#ffffff', hitstop = 0) {
      fx.shake = Math.max(fx.shake, shake);
      if (flash > fx.flash) {
        fx.flash = flash;
        fx.flashColor = color;
      }
      fx.hitstop = Math.max(fx.hitstop, hitstop);
    },
    step(dt) {
      fx.shake = Math.max(0, fx.shake - dt * 60);
      fx.flash = Math.max(0, fx.flash - dt * 3);
      for (const p of fx.particles) {
        p.life += dt;
        if (p.kind === 'feather') {
          p.vx *= 1 - 2.2 * dt;
          p.vy = Math.max(p.vy - 520 * dt, -90);
          p.x += (p.vx + Math.sin(p.life * 6 + p.sway) * 60) * dt;
        } else {
          p.vy += (GRAVITY[p.kind] ?? 0) * dt;
          p.x += p.vx * dt;
        }
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y < 0 && p.kind !== 'smoke') {
          p.y = 0;
          p.vy *= -0.3;
          p.vx *= 0.6;
        }
      }
      fx.particles = fx.particles.filter((p) => p.life < p.max);
      for (const pop of fx.popups) {
        pop.life += dt;
        pop.y += 70 * dt;
      }
      fx.popups = fx.popups.filter((pop) => pop.life < pop.max);
      for (const b of fx.bursts) b.life += dt;
      fx.bursts = fx.bursts.filter((b) => b.life < b.max);
      if (fx.particles.length > 400) fx.particles.splice(0, fx.particles.length - 400);
    },
  };
  return fx;
}
