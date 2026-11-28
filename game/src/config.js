// Every tuning number in one place. The playfield is a fixed 1280x720 logical area that the
// renderer scales to the window, so no rule depends on the screen size. Distances are in
// logical pixels, times in seconds; 40 pixels make one metre on the HUD.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 612;
export const PIXELS_PER_METRE = 40;

/** The simulation's fixed step: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const TURKEY = {
  screenX: 540,
  width: 58,
  height: 100,
  duckHeight: 52,
  cruise: 385,
  sprint: 590,
  brake: 215,
  stumble: 150,
  mud: 205,
  accel: 1500,
  gravity: 2900,
  holdGravity: 2050,
  jumpSpeed: 1050,
  flapSpeed: 720,
  flapCost: 16,
  coyote: 0.1,
  jumpBuffer: 0.14,
  staminaMax: 100,
  sprintDrain: 33,
  staminaRegen: 10,
  hideRegen: 45,
  feathers: 3,
  invulnerable: 1.25,
  stumbleTime: 0.5,
  hideReach: 30,
};

export const FARMER = {
  startGap: 470,
  contactGap: 92,
  lungeRange: 250,
  lungeWindup: 0.55,
  lungeTime: 0.3,
  lungeReach: 330,
  dodgeHeight: 66,
  stunTime: 1.45,
  shortStunTime: 0.95,
  lungeCooldown: 1.4,
  grabHold: 0.8,
  catchUpGap: 880,
  catchUpBoost: 230,
  throwWindup: 0.7,
  throwMinGap: 280,
  knifeSpeed: 820,
  searchStand: 150,
  searchTime: 5.4,
  searchLook: [1.05, 1.25],
  confusedTime: 2.3,
  pounceBoost: 1.2,
  foundGap: 110,
};

export const KNIFE = {
  width: 74,
  height: 18,
  highY: 74,
  lowY: 28,
};

export const SCORE = {
  metre: 1,
  corn: 25,
  lungeDodge: 250,
  sneak: 400,
  trick: 600,
  knifeDodge: 100,
  timedPass: 60,
  stageClear: 500,
  escape: 3000,
  featherBonus: 1000,
  parTime: 95,
  timeBonus: 30,
  streakMax: 5,
};

export const CORN = { size: 26, stamina: 12 };

/** Where best score, medals and the mute switch are kept between visits (this browser only). */
export const STORAGE_KEY = 'not-on-the-menu.v1';
