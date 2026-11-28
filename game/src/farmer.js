// Farmer Brumley's mind. He chases at his stage's pace and puts on a burst when he falls far
// behind; close in, he crouches and dives (jump it and he belly-flops, outrun it and he falls
// short); at middle range he hurls a carving knife high or low. When Gus hides he either saw it
// (and pounces on the spot) or did not (and stands there searching, looking back and forth).
import { FARMER, TURKEY } from './config.js';

export const MODE_CHASE = 'chase';
export const MODE_WINDUP = 'windup';
export const MODE_LUNGE = 'lunge';
export const MODE_STUNNED = 'stunned';
export const MODE_GRAB = 'grab';
export const MODE_THROW = 'throw';
export const MODE_POUNCE = 'pounce';
export const MODE_APPROACH = 'approach';
export const MODE_SEARCH = 'search';
export const MODE_CONFUSED = 'confused';

export function createFarmer() {
  return {
    gap: FARMER.startGap, mode: MODE_CHASE, timer: 0, speed: 0, facing: 1, cycle: 0, sees: false,
    lungeCooldown: 2, throwCooldown: 5, throwHigh: true, searchTimer: 0, lookTimer: 0, lookAge: 0, faceplant: false,
  };
}

export function resetFarmer(farmer) {
  Object.assign(farmer, createFarmer());
}

function setMode(farmer, mode, timer = 0) {
  farmer.mode = mode;
  farmer.timer = timer;
}

/**
 * One fixed step. `hooks` lets the world answer what the farmer does to Gus:
 * grab() when his hands close, dodged(kind) when Gus beats a dive, throwKnife(high), and event(name).
 */
export function stepFarmer(farmer, dt, turkey, stage, rng, hooks) {
  const base = stage.farmerSpeed;
  farmer.lungeCooldown = Math.max(0, farmer.lungeCooldown - dt);
  farmer.timer = Math.max(0, farmer.timer - dt);
  let speed = 0;

  switch (farmer.mode) {
    case MODE_CHASE: {
      speed = base + (farmer.gap > FARMER.catchUpGap ? FARMER.catchUpBoost : 0);
      farmer.facing = 1;
      if (farmer.gap <= FARMER.contactGap) {
        hooks.grab();
        setMode(farmer, MODE_GRAB, FARMER.grabHold);
        break;
      }
      if (farmer.lungeCooldown <= 0 && farmer.gap < FARMER.lungeRange && hooks.clearToDive()) {
        setMode(farmer, MODE_WINDUP, FARMER.lungeWindup);
        hooks.event('windup');
        break;
      }
      farmer.throwCooldown -= dt;
      if (farmer.sees && farmer.throwCooldown <= 0 && farmer.gap > FARMER.throwMinGap && farmer.gap < stage.sight - 80) {
        const high = hooks.pickThrowHeight(rng.chance(0.5));
        if (high === null) farmer.throwCooldown = 0.5;
        else {
          farmer.throwHigh = high;
          setMode(farmer, MODE_THROW, FARMER.throwWindup);
          hooks.event('aim');
        }
      }
      break;
    }
    case MODE_WINDUP:
      speed = base * 0.55;
      if (farmer.timer <= 0) {
        farmer.lungeStart = farmer.gap;
        setMode(farmer, MODE_LUNGE, FARMER.lungeTime);
        hooks.event('lunge');
      }
      break;
    case MODE_LUNGE: {
      speed = TURKEY.cruise + FARMER.lungeReach / FARMER.lungeTime;
      if (farmer.gap + (turkey.speed - speed) * dt <= FARMER.contactGap) {
        if (turkey.y >= FARMER.dodgeHeight || turkey.hidden) {
          farmer.gap = 30;
          farmer.faceplant = true;
          setMode(farmer, MODE_STUNNED, FARMER.stunTime);
          farmer.lungeCooldown = FARMER.lungeCooldown + FARMER.stunTime;
          hooks.dodged('lunge');
        } else {
          hooks.grab();
          setMode(farmer, MODE_GRAB, FARMER.grabHold);
        }
        speed = 0;
      } else if (farmer.timer <= 0) {
        farmer.faceplant = true;
        setMode(farmer, MODE_STUNNED, FARMER.shortStunTime);
        farmer.lungeCooldown = FARMER.lungeCooldown + FARMER.shortStunTime;
        hooks.dodged('outran');
      }
      break;
    }
    case MODE_STUNNED:
    case MODE_GRAB:
      if (farmer.timer <= 0) {
        farmer.faceplant = false;
        farmer.lungeCooldown = Math.max(farmer.lungeCooldown, FARMER.lungeCooldown);
        setMode(farmer, turkey.hidden ? MODE_APPROACH : MODE_CHASE);
      }
      break;
    case MODE_THROW:
      speed = base * 0.8;
      if (farmer.timer <= 0) {
        hooks.throwKnife(farmer.throwHigh);
        farmer.throwCooldown = rng.range(stage.throwEvery[0], stage.throwEvery[1]);
        setMode(farmer, MODE_CHASE);
      }
      break;
    case MODE_POUNCE:
      speed = base * FARMER.pounceBoost;
      if (farmer.gap <= FARMER.foundGap) {
        hooks.found();
        setMode(farmer, MODE_GRAB, FARMER.grabHold);
      }
      break;
    case MODE_APPROACH:
      speed = farmer.gap > FARMER.searchStand + 40 ? base : base * 0.5;
      if (farmer.gap <= FARMER.searchStand) {
        speed = 0;
        farmer.searchTimer = FARMER.searchTime;
        farmer.facing = 1;
        farmer.lookTimer = FARMER.searchLook[0];
        setMode(farmer, MODE_SEARCH);
        hooks.event('search');
      }
      break;
    case MODE_SEARCH:
      farmer.searchTimer -= dt;
      farmer.lookTimer -= dt;
      farmer.lookAge += dt;
      if (farmer.lookTimer <= 0) {
        farmer.facing = -farmer.facing;
        farmer.lookTimer = farmer.facing === 1 ? FARMER.searchLook[0] : FARMER.searchLook[1];
        farmer.lookAge = 0;
        hooks.event('look');
      }
      if (farmer.searchTimer <= 0) {
        hooks.found();
        setMode(farmer, MODE_GRAB, FARMER.grabHold);
      }
      break;
    case MODE_CONFUSED:
      farmer.facing = Math.sin(farmer.timer * 9) > 0 ? 1 : -1;
      if (farmer.timer <= 0) {
        farmer.facing = 1;
        setMode(farmer, MODE_CHASE);
        hooks.event('resume');
      }
      break;
    default:
      setMode(farmer, MODE_CHASE);
  }

  farmer.speed = speed;
  farmer.gap += (turkey.speed - speed) * dt;
  farmer.cycle += (speed * dt) / 90;
  const looking = farmer.mode === MODE_CHASE || farmer.mode === MODE_THROW || farmer.mode === MODE_WINDUP || farmer.mode === MODE_LUNGE || farmer.mode === MODE_POUNCE;
  const sees = looking && farmer.gap < stage.sight;
  if (sees && !farmer.sees && farmer.mode === MODE_CHASE) hooks.event('spotted');
  farmer.sees = sees;
}

/**
 * Gus squatted in a pumpkin patch as a pumpkin. Seen or not, the farmer comes over to stare at
 * the odd pumpkin (he searches the patch); a stunned or grabbing farmer just carries on.
 */
export function noticeDisguise(farmer) {
  if (farmer.mode === MODE_STUNNED || farmer.mode === MODE_GRAB) return;
  setMode(farmer, MODE_APPROACH);
}

/** Gus ducked into a hiding place: did the farmer see him do it? */
export function noticeHiding(farmer, stage) {
  if (farmer.mode === MODE_STUNNED || farmer.mode === MODE_GRAB) return false;
  const watching = farmer.gap < stage.sight;
  setMode(farmer, watching ? MODE_POUNCE : MODE_APPROACH);
  return watching;
}

/** Gus came out of hiding: 'sneak' if the farmer had his back turned, 'spotted' if not, else 'none'. */
export function noticeLeaving(farmer, stage) {
  if (farmer.mode === MODE_SEARCH) {
    if (farmer.facing === -1) {
      setMode(farmer, MODE_CONFUSED, FARMER.confusedTime);
      return 'sneak';
    }
    farmer.lungeCooldown = 0;
    setMode(farmer, MODE_WINDUP, FARMER.lungeWindup * 0.8);
    return 'spotted';
  }
  if (farmer.mode === MODE_APPROACH || farmer.mode === MODE_POUNCE) {
    setMode(farmer, MODE_CHASE);
    return farmer.gap < stage.sight ? 'spotted' : 'none';
  }
  return 'none';
}
