// The character rig: pure maths, no drawing. Used by the renderer (src/cast/Character.tsx)
// and by the frame-by-frame checker (tools/rig_check.mjs), so both always agree.
//
// Local units: the feet stand on y = 0, up is negative. A standard character is 600 units tall.
// Every joint is computed from the build, the pose and the time, so a head can only float,
// a hand can only miss its prop, or a foot can only leave the ground if an actor's offsets say so.
// The checker reports exactly those.

/** @typedef {[number, number]} V */

export const BUILDS = {
  slim: { shoulder: 64, hip: 34, belly: 0, torso: 1.0, limb: 1.0, head: 1.0 },
  average: { shoulder: 80, hip: 40, belly: 14, torso: 1.0, limb: 1.0, head: 1.0 },
  stout: { shoulder: 98, hip: 52, belly: 48, torso: 0.96, limb: 0.96, head: 1.05 },
  child: { shoulder: 52, hip: 30, belly: 4, torso: 0.72, limb: 0.72, head: 1.12 },
};

// lengths at height 1.0
export const L = { thigh: 150, shin: 142, torso: 212, neck: 16, head: 64, upper: 116, fore: 108, hand: 19 };

// Poses that may leave the ground (the checker allows feet off y = 0 for these).
export const AIRBORNE = new Set(['fall']);

const rad = (d) => (d * Math.PI) / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
// a limb segment: angle in degrees from straight down, positive = towards +x
const seg = (from, len, deg) => [from[0] + Math.sin(rad(deg)) * len, from[1] + Math.cos(rad(deg)) * len];
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Arm angles [upper, fore] for one side; side = +1 (character's left, screen right in front view) or -1.
 * Angles are mirrored for the left/right side so poses read naturally.
 */
function armAngles(pose, side, t, view) {
  const s = side;
  switch (pose) {
    case 'walk': {
      const sw = Math.sin(t * Math.PI * 2 * 0.9 + (s > 0 ? 0 : Math.PI)) * 10;
      return [s * (8 + sw), s * (10 + sw * 0.5)];
    }
    case 'arms-crossed':
      return [s * 22, -s * 118];
    case 'hands-on-hips':
      return [s * 46, -s * 38]; // elbows out, hands back on the hips
    case 'point':
      return s > 0 ? [s * 96, s * 92] : [s * 8, s * 8]; // a straight arm
    case 'wave': {
      if (s < 0) return [s * 8, s * 8];
      return [s * 150, s * (150 + Math.sin(t * Math.PI * 2 * 1.4) * 22)];
    }
    case 'paint': {
      if (s < 0) return [s * 10, s * 14];
      const k = Math.sin(t * Math.PI * 2 * 0.8);
      return [s * (104 + k * 14), s * (128 + k * 26)];
    }
    case 'aim':
      return s > 0 ? [s * 92, s * 92] : [s * 12, s * 14];
    case 'hold':
      return s > 0 ? [s * 18, -s * 70] : [s * 8, s * 10];
    case 'fall': {
      const k = Math.sin(t * Math.PI * 2 * 1.6) * 16;
      return [s * (130 + k), s * (160 + k)];
    }
    case 'shrug':
      return [s * 22, s * 100]; // forearms out, palms up
    case 'stand':
    default:
      return [s * 6, s * 3];
  }
}

/** Legs: returns [knee, foot] offsets from the hip joint for one side. */
function legPoints(pose, side, t, hipP, lim) {
  const thigh = L.thigh * lim;
  const shin = L.shin * lim;
  const spread = pose === 'fall' ? 46 : 22;
  if (pose === 'walk') {
    const ph = t * Math.PI * 2 * 0.9 + (side > 0 ? 0 : Math.PI);
    const lift = Math.max(0, Math.sin(ph)) * 34; // the knee comes up, the foot stays under the body
    const footX = hipP[0] + side * spread;
    const foot = [footX, -lift * 0.55];
    const knee = [footX + side * 4, hipP[1] + thigh - lift * 0.8];
    return [knee, foot];
  }
  const foot = [hipP[0] + side * spread, 0];
  const knee = [hipP[0] + side * (spread * 0.7), hipP[1] + thigh];
  // keep the shin length honest: if the knee-to-foot distance is off, place the knee on the line
  const d = Math.hypot(foot[0] - knee[0], foot[1] - knee[1]);
  if (Math.abs(d - shin) > 1) knee[1] = foot[1] - shin;
  return [knee, foot];
}

/**
 * The full pose of one actor at time t (seconds since the actor's shot started).
 * @param {object} member  cast entry: { build, height }
 * @param {object} actor   shot actor: { pose, view, turn, fallAt, headOffset, footOffset, holdOffset }
 * @param {number} t
 */
export function poseAt(member, actor, t) {
  const b = BUILDS[member.build || 'average'] || BUILDS.average;
  const h = member.height || 1;
  const lim = b.limb * h;
  const pose = actor.pose || 'stand';
  const view = actor.view || 'front';

  // breathing and bob
  const breathe = Math.sin(t * Math.PI * 2 * 0.22) * 2.2;
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * Math.PI * 2 * 0.9)) * 6 : 0;

  const hipY = -(L.thigh + L.shin) * lim + bob;
  const hip = [0, hipY];
  const torsoLen = L.torso * b.torso * h;
  const lean = pose === 'lean' ? -7 : pose === 'aim' ? -3 : 0;
  const neck = seg(hip, torsoLen, 180 + lean); // straight up
  neck[1] += -breathe * 0.4;
  const headBase = [neck[0], neck[1] - L.neck * h];
  const headR = L.head * b.head * h;
  const headC = [headBase[0], headBase[1] - headR * 0.92];

  const shY = neck[1] + 14 * h;
  const shL = [neck[0] - b.shoulder * h, shY];
  const shR = [neck[0] + b.shoulder * h, shY];
  const [aR1, aR2] = armAngles(pose, +1, t, view);
  const [aL1, aL2] = armAngles(pose, -1, t, view);
  const elR = seg(shR, L.upper * lim, aR1);
  const haR = seg(elR, L.fore * lim, aR2);
  const elL = seg(shL, L.upper * lim, aL1);
  const haL = seg(elL, L.fore * lim, aL2);

  const hipL = [hip[0] - b.hip * h, hip[1]];
  const hipR = [hip[0] + b.hip * h, hip[1]];
  const [knL, ftL] = legPoints(pose, -1, t, hipL, lim);
  const [knR, ftR] = legPoints(pose, +1, t, hipR, lim);

  // whole-body rotation for a fall (pivot at the feet) after actor.fallAt seconds
  let rot = 0;
  let lift = 0;
  if (pose === 'fall') {
    const k = ease((t - (actor.fallAt || 0)) / 0.55);
    rot = -82 * k * (actor.fallDir || 1);
    lift = Math.sin(k * Math.PI) * 30;
  }

  const head = {
    turn: actor.turn || 0, // -1 … 1, the face slides sideways
    tilt: (pose === 'fall' ? 10 : 0) + Math.sin(t * Math.PI * 2 * 0.13) * 1.2,
  };

  const j = { hip, hipL, hipR, neck, headBase, headC, headR, shL, shR, elL, elR, haL, haR, knL, knR, ftL, ftR };

  // deliberate faults (for testing the checker) or hand-placed tweaks from the episode file
  if (actor.headOffset) {
    j.headC = add(j.headC, actor.headOffset);
  }
  if (actor.footOffset) {
    j.ftL = add(j.ftL, actor.footOffset);
    j.ftR = add(j.ftR, actor.footOffset);
  }
  const holdAt = actor.holdOffset ? add(j.haR, actor.holdOffset) : j.haR;

  return { j, rot, lift, head, pose, view, holdAt, breathe, scale: h };
}

/** Distances the checker uses. Everything is in local units (600 = a standard character's height). */
export function faults(member, actor, t) {
  const p = poseAt(member, actor, t);
  const out = [];
  const headGap = Math.hypot(p.j.headC[0] - p.j.headBase[0], p.j.headC[1] - (p.j.headBase[1] - p.j.headR * 0.92)) ;
  if (headGap > 6) out.push({ kind: 'head', what: 'Floating head', gap: headGap });
  if (actor.hold) {
    const g = Math.hypot(p.holdAt[0] - p.j.haR[0], p.holdAt[1] - p.j.haR[1]);
    if (g > 6) out.push({ kind: 'hand', what: `Hand off the ${actor.hold}`, gap: g });
  }
  if (!AIRBORNE.has(p.pose)) {
    const lowest = Math.max(p.j.ftL[1], p.j.ftR[1]);
    const walkLift = p.pose === 'walk' ? 20 : 0;
    if (lowest < -6 - walkLift || lowest > 6) out.push({ kind: 'foot', what: lowest < 0 ? 'Feet off the ground' : 'Feet through the ground', gap: Math.abs(lowest) });
  }
  return out;
}
