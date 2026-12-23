// The karts: one body of physics for the player and the seven rivals.
// A kart has a position, a heading and a speed; steering turns it, the
// throttle pushes it, and the road (or the alley, or the market floor)
// decides how fast it may go. Lap counting is one unwrapped number: the
// distance along the loop, so crossing the line just adds to it, and the
// shortcut is a forward jump in that same number.

import { KART, LAPS, RACERS } from './config.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function createKart(index, track) {
  const slot = track.gridSlot(index);
  const loc = track.locate(slot.x, slot.y, track.startIndex);
  const kart = {
    index,
    ...RACERS[index],
    x: slot.x,
    y: slot.y,
    angle: slot.angle,
    speed: 0,
    steerVisual: 0,
    drifting: false,
    driftCharge: 0,
    driftDir: 0,
    boostTimer: 0,
    miniBoostTimer: 0,
    shieldTimer: 0,
    spinTimer: 0,
    spinDir: 1,
    item: null,
    itemTimer: 0,
    lap: 1,
    progress: 0,
    prevEff: track.main[loc.index].arc,
    onAlley: false,
    alleyArc: 0,
    hint: loc.index,
    offRoad: false,
    finished: false,
    finishTime: 0,
    place: index + 1,
    wobble: 0,
  };
  return kart;
}

/** Reset a kart to its grid slot for a fresh race. */
export function resetKart(kart, track) {
  const fresh = createKart(kart.index, track);
  for (const key of Object.keys(fresh)) kart[key] = fresh[key];
}

/**
 * One fixed step of kart physics. `control` is {throttle, brake, steer,
 * drift, useItem} for the player, or the AI's own answer. `track` locates
 * the kart on the road and counts its progress. Returns true when the kart
 * crossed the finish line for the last lap this step.
 */
export function stepKart(kart, dt, control, track) {
  if (kart.finished) return false;

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.angle += kart.spinDir * 7 * dt;
    kart.speed = Math.max(0, kart.speed - 320 * dt);
  } else {
    const drifting = control.drift && Math.abs(control.steer) > 0.15 && kart.speed > 140;
    if (drifting && !kart.drifting) {
      kart.drifting = true;
      kart.driftCharge = 0;
      kart.driftDir = Math.sign(control.steer);
    } else if (!drifting && kart.drifting) {
      kart.drifting = false;
      if (kart.driftCharge >= KART.driftChargeTime) kart.miniBoostTimer = KART.miniBoostTime;
      kart.driftCharge = 0;
    }
    if (kart.drifting) kart.driftCharge += dt;

    const grip = kart.drifting ? 0.55 : 1;
    const turn = control.steer * KART.turnRate * (kart.drifting ? KART.driftTurn : 1);
    const speedFactor = clamp(kart.speed / KART.maxSpeed, -0.4, 1);
    kart.angle += turn * speedFactor * grip * dt;
    kart.steerVisual += (control.steer - kart.steerVisual) * Math.min(1, dt * 10);

    if (control.throttle) kart.speed += KART.accel * dt;
    else if (control.brake) kart.speed -= KART.brake * dt;
    else kart.speed -= kart.speed * 0.55 * dt;
    if (control.brake && kart.speed < 0) kart.speed = Math.max(-KART.reverseSpeed, kart.speed);
  }

  let maxSpeed = KART.maxSpeed;
  if (kart.boostTimer > 0) {
    kart.boostTimer -= dt;
    maxSpeed += KART.boostSpeed;
  }
  if (kart.miniBoostTimer > 0) {
    kart.miniBoostTimer -= dt;
    maxSpeed += KART.miniBoostSpeed;
  }
  if (kart.shieldTimer > 0) kart.shieldTimer -= dt;
  if (kart.itemTimer > 0) kart.itemTimer -= dt;
  kart.speed = clamp(kart.speed, -KART.reverseSpeed, maxSpeed);

  kart.x += Math.cos(kart.angle) * kart.speed * dt;
  kart.y += Math.sin(kart.angle) * kart.speed * dt;

  // Where is it on the road?
  const loc = track.locate(kart.x, kart.y, kart.hint);
  kart.hint = loc.index;
  kart.offRoad = loc.offRoad;

  if (!kart.onAlley && loc.nearAlley && loc.alleyDist < 24) {
    const arc = track.main[loc.index].arc;
    const forward = (arc - track.entryArc + track.total) % track.total;
    if (forward < track.total * 0.6) {
      kart.onAlley = true;
      kart.alleyArc = track.alleySamples[loc.alleyIndex].arc;
    }
  } else if (kart.onAlley) {
    kart.alleyArc = track.alleySamples[Math.max(0, loc.alleyIndex)].arc;
    if (kart.alleyArc >= track.alleyTotal - 10) {
      kart.onAlley = false;
      kart.hint = track.exitIndex;
    } else if (loc.alleyDist > 40) {
      kart.onAlley = false;
    }
  }

  if (kart.offRoad && kart.speed > 0) {
    kart.speed -= kart.speed * KART.offRoadDrag * dt;
    kart.wobble = Math.min(1, kart.wobble + dt * 4);
  } else {
    kart.wobble = Math.max(0, kart.wobble - dt * 4);
  }

  // Unwrapped progress: the lap is just how many loop-lengths it holds.
  const eff = kart.onAlley
    ? track.effectiveArc(true, 0, kart.alleyArc)
    : track.main[loc.index].arc;
  let delta = eff - kart.prevEff;
  if (delta < -track.total / 2) delta += track.total;
  else if (delta > track.total / 2) delta -= track.total;
  kart.prevEff = eff;
  kart.progress += Math.max(-80 * dt, delta);
  kart.lap = Math.min(LAPS, Math.floor(kart.progress / track.total) + 1);
  if (kart.progress >= LAPS * track.total) {
    kart.finished = true;
    return true;
  }
  return false;
}

/** Push two overlapping karts apart so they cannot drive through each other. */
export function separateKarts(karts) {
  for (let i = 0; i < karts.length; i += 1) {
    for (let j = i + 1; j < karts.length; j += 1) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = KART.radius * 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        a.speed *= 0.985;
        b.speed *= 0.985;
      }
    }
  }
}

/** Rank karts by progress: 1st is the furthest along the race. */
export function rankKarts(karts) {
  const order = [...karts].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    return b.progress - a.progress;
  });
  for (let i = 0; i < order.length; i += 1) order[i].place = i + 1;
  return order;
}

/** Where a kart's nose points, for the AI's look-ahead. */
export function angleTo(kart, x, y) {
  return wrapAngle(Math.atan2(y - kart.y, x - kart.x) - kart.angle);
}

export { clamp, wrapAngle };
