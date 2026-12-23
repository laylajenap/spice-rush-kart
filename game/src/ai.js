// The rivals' driving, and the autopilot that steers the player for the
// screenshot scenes. A kart looks ahead down the road it is on, steers
// toward that point, and lifts off the throttle when the road ahead turns
// hard. It drifts through the sharp bends, and it uses the item it carries
// when the moment fits: a boost on a straight, a missile at the kart in
// front, a durian when someone is right behind it.

import { ITEM } from './config.js';
import { angleTo, clamp } from './karts.js';

function clampSteer(value) {
  return clamp(value, -1, 1);
}

/** The road point a kart aims at: ahead on the loop, or down the alley. */
function aimPoint(kart, track, ahead) {
  if (kart.onAlley) {
    const target = Math.min(track.alleyTotal - 4, kart.alleyArc + ahead);
    let best = track.alleySamples[0];
    let bestDist = Infinity;
    for (const s of track.alleySamples) {
      const d = Math.abs(s.arc - target);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }
  const arc = track.main[kart.hint].arc;
  return track.sampleAhead(arc, ahead);
}

/**
 * One step of driving for kart `kart`. `skill` (0-1) scales its top speed
 * and its nerve in the bends; `random` feeds its item timing. Returns the
 * same control shape stepKart takes, plus `useItem` when it fires one.
 */
export function aiControl(kart, track, karts, skill, random, allowItems = true) {
  const aim = aimPoint(kart, track, 110);
  const turn = angleTo(kart, aim.x, aim.y);
  const bend = kart.onAlley ? 0 : track.turnAhead(track.main[kart.hint].arc, 170);
  const sharp = Math.abs(bend) > 0.55;
  const verySharp = Math.abs(bend) > 0.85;

  const control = {
    throttle: true,
    brake: false,
    steer: clampSteer(turn * 2.6),
    drift: false,
    useItem: false,
  };
  // Lift off only when the road ahead really turns; brake only for the
  // hairpins, and drift through the bends to charge a mini-boost.
  if (sharp && kart.speed > 300) control.throttle = false;
  if (verySharp && kart.speed > 350) control.brake = true;
  if (Math.abs(turn) > 0.3 && kart.speed > 260) control.drift = true;
  // The alley is narrow: slow down and stay centred in it.
  if (kart.onAlley && kart.speed > 300) control.throttle = false;

  if (kart.item !== null && kart.spinTimer <= 0 && allowItems) {
    if (kart.item === ITEM.BOOST && !sharp && kart.speed > 200) control.useItem = true;
    else if (kart.item === ITEM.MISSILE) {
      const ahead = karts.some((other) => other !== kart && !other.finished && other.progress > kart.progress && other.progress - kart.progress < 420);
      if (ahead) control.useItem = true;
    } else if (kart.item === ITEM.DURIAN) {
      const behind = karts.some((other) => other !== kart && !other.finished && kart.progress - other.progress > 0 && kart.progress - other.progress < 130);
      if (behind || random() < 0.01) control.useItem = true;
    } else if (kart.item === ITEM.SHIELD && random() < 0.02) {
      control.useItem = true;
    }
  }
  return control;
}

/** The autopilot's speed cap for a kart of this skill: the player drives
 *  at full skill in the screenshot scenes. */
export function aiSpeedCap(skill) {
  return 300 + skill * 115;
}
