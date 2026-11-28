// Gus the turkey: running speed (cruise, dash on stamina, brake, stumble, mud), a jump that
// goes higher while the key is held, one mid-air wing flap, ducking, and hiding. Height is
// measured up from the floor; x is the middle of the turkey on the course.
import { TURKEY } from './config.js';

export function createTurkey() {
  return {
    x: 0, y: 0, vy: 0, speed: TURKEY.cruise, onGround: true, ducking: false, hidden: false, disguised: false, hideSpot: null,
    feathers: TURKEY.feathers, stamina: TURKEY.staminaMax, invulnerable: 0, stumble: 0, flapped: false,
    coyote: 0, jumpBuffer: 0, cycle: 0, sprinting: false, braking: false, flapTime: 0, landTime: 0, bounce: 0, hurt: 0,
  };
}

export function resetTurkey(turkey, x) {
  Object.assign(turkey, createTurkey(), { x });
}

/** The box hazards hit: narrower than the drawing, so a near miss stays a miss. */
export function turkeyBox(turkey) {
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
  return { x0: turkey.x - TURKEY.width / 2, x1: turkey.x + TURKEY.width / 2, y0: turkey.y, y1: turkey.y + height };
}

function targetSpeed(turkey, controls, inMud) {
  if (turkey.stumble > 0) return TURKEY.stumble;
  let speed = TURKEY.cruise;
  turkey.sprinting = controls.sprint && turkey.stamina > 0.5 && !controls.brake;
  turkey.braking = controls.brake && !controls.sprint;
  if (turkey.sprinting) speed = TURKEY.sprint;
  else if (turkey.braking) speed = TURKEY.brake;
  if (inMud && turkey.onGround) speed = Math.min(speed, TURKEY.mud);
  return speed;
}

/** One fixed step of running and jumping; pushes 'jump', 'flap' and 'land' onto events. */
export function stepTurkey(turkey, dt, controls, inMud, events) {
  turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
  turkey.stumble = Math.max(0, turkey.stumble - dt);
  turkey.flapTime = Math.max(0, turkey.flapTime - dt);
  turkey.landTime = Math.max(0, turkey.landTime - dt);
  turkey.bounce = Math.max(0, turkey.bounce - dt);
  turkey.hurt = Math.max(0, turkey.hurt - dt);
  if (turkey.hidden) {
    turkey.speed = 0;
    turkey.sprinting = false;
    turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + TURKEY.hideRegen * dt);
    return;
  }

  const target = targetSpeed(turkey, controls, inMud);
  const change = TURKEY.accel * dt;
  turkey.speed += Math.max(-change, Math.min(change, target - turkey.speed));
  if (turkey.sprinting) turkey.stamina = Math.max(0, turkey.stamina - TURKEY.sprintDrain * dt);
  else turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + TURKEY.staminaRegen * dt);

  if (controls.jumpPressed) {
    const nearLanding = !turkey.onGround && turkey.vy < 0 && turkey.y < 42;
    if (!turkey.onGround && turkey.coyote <= 0 && !nearLanding && !turkey.flapped && turkey.stamina >= TURKEY.flapCost) {
      turkey.vy = Math.max(turkey.vy, TURKEY.flapSpeed);
      turkey.flapped = true;
      turkey.stamina -= TURKEY.flapCost;
      turkey.flapTime = 0.35;
      events.push('flap');
    } else turkey.jumpBuffer = TURKEY.jumpBuffer;
  }
  turkey.jumpBuffer = Math.max(0, turkey.jumpBuffer - dt);
  turkey.coyote = turkey.onGround ? TURKEY.coyote : Math.max(0, turkey.coyote - dt);
  if (turkey.jumpBuffer > 0 && (turkey.onGround || turkey.coyote > 0)) {
    turkey.vy = TURKEY.jumpSpeed;
    turkey.onGround = false;
    turkey.coyote = 0;
    turkey.jumpBuffer = 0;
    events.push('jump');
  }

  if (!turkey.onGround) {
    let gravity = controls.jumpHeld && turkey.vy > 0 ? TURKEY.holdGravity : TURKEY.gravity;
    if (controls.duck) gravity += 2600;
    turkey.vy -= gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y <= 0) {
      turkey.y = 0;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.flapped = false;
      turkey.landTime = 0.16;
      events.push('land');
    }
  }
  turkey.ducking = controls.duck && turkey.onGround;
  turkey.x += turkey.speed * dt;
  turkey.cycle += (turkey.speed * dt) / 70;
}

/** A boost straight up, as when Gus bounces off the farmer's back. */
export function bounceTurkey(turkey, speed) {
  turkey.vy = speed;
  turkey.y = Math.max(turkey.y, 1);
  turkey.onGround = false;
  turkey.flapped = false;
  turkey.bounce = 0.3;
}
