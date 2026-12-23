// The items: floating crates over the road, the four things inside them,
// and what they do once a kart carries one. A crate gives the kart that
// touches it one item; the item it gives depends on the kart's place, so
// the back of the field gets the comeback tools and the front gets the
// defence. A hit spins a kart exactly once: the shield eats it instead.

import { CRATE_RESPAWN, CRATE_SPOTS, HAZARD_LIFE, ITEM, KART, MISSILE_SPEED } from './config.js';
import { weightedPick } from './random.js';

const CRATE_RADIUS = 26;
const HAZARD_RADIUS = 17;

function itemForPlace(place, random) {
  if (place <= 3) {
    return weightedPick(random, [[ITEM.BOOST, 40], [ITEM.SHIELD, 35], [ITEM.DURIAN, 15], [ITEM.MISSILE, 10]]);
  }
  if (place <= 5) {
    return weightedPick(random, [[ITEM.BOOST, 30], [ITEM.SHIELD, 20], [ITEM.DURIAN, 25], [ITEM.MISSILE, 25]]);
  }
  return weightedPick(random, [[ITEM.BOOST, 20], [ITEM.SHIELD, 10], [ITEM.DURIAN, 25], [ITEM.MISSILE, 45]]);
}

export function createItems(track) {
  const crates = CRATE_SPOTS.map((spot) => {
    const s = track.sampleAhead(spot * track.total, 0);
    return { x: s.x, y: s.y, spot, active: true, timer: 0 };
  });
  return { crates, hazards: [], missiles: [] };
}

export function resetItems(items, track) {
  const fresh = createItems(track);
  items.crates = fresh.crates;
  items.hazards = fresh.hazards;
  items.missiles = fresh.missiles;
}

/** Spin a kart once, unless its shield eats the hit. Returns what happened. */
export function hitKart(kart, random) {
  if (kart.spinTimer > 0 || kart.finished) return null;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    return 'shield';
  }
  kart.spinTimer = KART.spinTime;
  kart.spinDir = random() < 0.5 ? -1 : 1;
  kart.speed *= 0.4;
  return 'spin';
}

/** Use the item a kart carries. Returns an event name for sound and text. */
export function useItem(kart, items, karts, random) {
  const kind = kart.item;
  if (kind === null) return null;
  kart.item = null;
  if (kind === ITEM.BOOST) {
    kart.boostTimer = KART.boostTime;
    return 'boost';
  }
  if (kind === ITEM.SHIELD) {
    kart.shieldTimer = KART.shieldTime;
    return 'shield';
  }
  if (kind === ITEM.DURIAN) {
    items.hazards.push({
      x: kart.x - Math.cos(kart.angle) * 34,
      y: kart.y - Math.sin(kart.angle) * 34,
      life: HAZARD_LIFE,
    });
    return 'durian';
  }
  if (kind === ITEM.MISSILE) {
    const ahead = [...karts]
      .filter((other) => other !== kart && !other.finished && other.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    const target = ahead ?? null;
    items.missiles.push({
      x: kart.x + Math.cos(kart.angle) * 26,
      y: kart.y + Math.sin(kart.angle) * 26,
      angle: kart.angle,
      target,
      life: 3,
    });
    return 'missile';
  }
  return null;
}

/** One fixed step: crates respawn, hazards age, missiles hunt, pickups. */
export function stepItems(items, karts, dt, random) {
  for (const crate of items.crates) {
    if (!crate.active) {
      crate.timer -= dt;
      if (crate.timer <= 0) crate.active = true;
    }
  }
  for (let i = items.hazards.length - 1; i >= 0; i -= 1) {
    items.hazards[i].life -= dt;
    if (items.hazards[i].life <= 0) items.hazards.splice(i, 1);
  }
  for (let i = items.missiles.length - 1; i >= 0; i -= 1) {
    const missile = items.missiles[i];
    missile.life -= dt;
    const target = missile.target;
    if (target !== null && !target.finished) {
      const want = Math.atan2(target.y - missile.y, target.x - missile.x);
      let diff = want - missile.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      missile.angle += Math.max(-4.5 * dt, Math.min(4.5 * dt, diff));
    }
    missile.x += Math.cos(missile.angle) * MISSILE_SPEED * dt;
    missile.y += Math.sin(missile.angle) * MISSILE_SPEED * dt;
    let spent = missile.life <= 0;
    if (target !== null && !target.finished) {
      const d = Math.hypot(target.x - missile.x, target.y - missile.y);
      if (d < 24) {
        hitKart(target, random);
        spent = true;
      }
    }
    if (spent) items.missiles.splice(i, 1);
  }
  for (const kart of karts) {
    if (kart.finished) continue;
    for (const crate of items.crates) {
      if (!crate.active) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < CRATE_RADIUS + 12) {
        crate.active = false;
        crate.timer = CRATE_RESPAWN;
        if (kart.item === null) kart.item = itemForPlace(kart.place, random);
        break;
      }
    }
    for (let i = items.hazards.length - 1; i >= 0; i -= 1) {
      const hazard = items.hazards[i];
      if (Math.hypot(kart.x - hazard.x, kart.y - hazard.y) < HAZARD_RADIUS + 12) {
        const result = hitKart(kart, random);
        if (result !== null) items.hazards.splice(i, 1);
        break;
      }
    }
  }
}

export { CRATE_RADIUS, HAZARD_RADIUS };
