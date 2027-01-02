// Every number that decides how the game feels. Change it here.
// Distances are in game pixels, times in seconds, speeds in pixels a second.

// ---- The world ----

export const TILE = 16;
export const HERO_W = 12;
export const HERO_H = 22;
/** The game moves in steps this long. */
export const STEP = 1 / 120;
/** A frame slower than this slows the game down instead of jumping ahead. */
export const LONGEST_FRAME = 0.1;

// ---- Running ----

export const WALK = 90;
export const RUN = 165;
/** How quickly the hero speeds up, stops with nothing held, and turns around. */
export const ACCEL = 700;
export const FRICTION = 900;
export const TURN = 1700;
/** The same in the air. */
export const AIR_ACCEL = 550;
export const AIR_FRICTION = 200;
export const AIR_TURN = 1000;

// ---- Jumping ----

/** Together these two make a fully held jump a little over four tiles high. */
export const JUMP = 360;
export const RISE_GRAVITY = 950;
/** On the way up once A is let go. Higher makes a tap a smaller hop. */
export const CUT_GRAVITY = 2850;
export const FALL_GRAVITY = 1500;
export const MAX_FALL = 330;
/** A jump still works this long after walking off a ledge... */
export const COYOTE = 0.09;
/** ...and when A is pressed this long before landing. */
export const BUFFER = 0.12;

// ---- The potatoes ----

export const ENEMY_W = 14;
export const ENEMY_H = 14;
export const ENEMY_WALK = 30;
/** One sets off once the hero is this close. A bit over half the width a phone shows. */
export const WAKE = 240;
/** Feet no deeper than this into one count as on top of it. The rest of its height hurts. */
export const STOMP_DEPTH = 10;
/** How far into its side the hero can be before it hurts. */
export const GRAZE = 3;
/** Off a stomp. Holding A makes it about three times as high, as with a jump. */
export const BOUNCE = 320;
/** How long a stomped one lies flat. */
export const SQUASH = 0.4;
/** How long everything stands still after the hero is hurt, before he is put back. */
export const HURT_PAUSE = 0.7;

// ---- The animals ----

/** A llama's width, and how far its back is off the ground. */
export const LLAMA_W = 24;
export const LLAMA_BACK = 12;
/** Off a llama. Holding A goes about seven tiles, and letting go only two. */
export const SPRING = 470;
export const CONDOR_W = 48;
export const CONDOR_FLY = 70;
/** How far along its back a rider can walk in flight, short of the head. */
export const CONDOR_NECK = 36;
/** How far behind the hero the schnauzer trots, and how quickly it catches up. */
export const DOG_BEHIND = 18;
export const DOG_KEEN = 8;
/** How long it is seen running home. */
export const DOG_GOES = 1.5;

// ---- The level ----

/** How long a coin takes to rise out of a block, and how far it goes. */
export const POP = 0.4;
export const POP_RISE = 24;
/** How long the hero cheers in the gate before the win screen. */
export const WIN_PAUSE = 2;

// ---- Touch: the pad, where 1 is from its middle to the end of an arm ----

/** How far from the middle a thumb does something. */
export const PAD_DEAD = 0.18;
/** Past this, left or right counts even when the thumb is mostly up or down. */
export const PAD_ARM = 0.34;
/** Left or right, once held, lasts until the thumb is this close to the middle line. */
export const PAD_KEEP = 0.06;

// ---- Touch: A and B ----

/** How far a button reaches, in its own radii. Above about 1.2, a thumb between them presses both. */
export const REACH = 1.55;

// ---- The picture ----

/** The least of the world to show. The rest of the screen shows more of it. */
export const VIEW_H = 192;
export const VIEW_W = 240;
/** Room kept between the hero and the controls at the ends of a level. */
export const CLEAR = 8;
