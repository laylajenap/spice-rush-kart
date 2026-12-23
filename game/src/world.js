// The race itself, with no drawing and no browser in it: the track, the
// eight karts, the items on it, the countdown and the clock. step() moves
// one fixed step and returns what happened as bit flags, so the caller can
// react (and play the sound) without the world knowing about screens.

import { LAPS, STEP } from './config.js';
import { createTrack } from './track.js';
import { createKart, rankKarts, resetKart, separateKarts, stepKart } from './karts.js';
import { aiControl, aiSpeedCap } from './ai.js';
import { createItems, resetItems, stepItems, useItem } from './items.js';

export const EVENT_FINISH = 1;
export const EVENT_SPIN = 2;
export const EVENT_PICKUP = 4;
export const EVENT_BOOST = 8;
export const EVENT_COUNT = 16;
export const EVENT_GO = 32;

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACE = 'race';
export const PHASE_DONE = 'done';

/** A rival's nerve: 0.72 is cautious, 0.95 nearly matches the player. */
const AI_SKILL = [0, 0.86, 0.8, 0.9, 0.76, 0.93, 0.83, 0.88];

export function createWorld(random) {
  const track = createTrack();
  const karts = [];
  for (let i = 0; i < 8; i += 1) {
    const kart = createKart(i, track);
    kart.skill = AI_SKILL[i];
    karts.push(kart);
  }
  const items = createItems(track);
  const state = {
    track,
    karts,
    items,
    player: karts[0],
    phase: PHASE_COUNTDOWN,
    countdown: 3,
    countdownShown: 3,
    time: 0,
    elapsed: 0,
    results: null,
    countTick: 0,
    /** When true the rivals drive but never fire an item (staging only). */
    peaceful: false,
  };

  function reset() {
    for (const kart of karts) {
      resetKart(kart, track);
      kart.skill = AI_SKILL[kart.index];
    }
    resetItems(items, track);
    state.phase = PHASE_COUNTDOWN;
    state.countdown = 3;
    state.countdownShown = 3;
    state.time = 0;
    state.elapsed = 0;
    state.results = null;
    state.countTick = 0;
    state.peaceful = false;
    rankKarts(karts);
  }

  /** The race clock, in milliseconds. */
  function raceMs() {
    return Math.round(state.time * 1000);
  }

  function finishRace() {
    state.phase = PHASE_DONE;
    const order = rankKarts(karts);
    state.results = {
      place: state.player.place,
      timeMs: raceMs(),
      order: order.map((kart) => ({
        name: kart.name,
        color: kart.color,
        timeMs: kart.finished ? Math.round(kart.finishTime * 1000) : null,
        place: kart.place,
      })),
    };
  }

  /**
   * One fixed step. `playerControl` steers the player's kart; the rivals
   * drive themselves. During the countdown the karts hold still. Returns
   * event flags for the caller.
   */
  function step(dt, playerControl) {
    let events = 0;
    state.elapsed += dt;

    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      const shown = Math.ceil(state.countdown);
      if (shown !== state.countdownShown && shown > 0) {
        state.countdownShown = shown;
        events |= EVENT_COUNT;
      }
      if (state.countdown <= 0) {
        state.phase = PHASE_RACE;
        events |= EVENT_GO;
      }
      return events;
    }
    if (state.phase === PHASE_DONE) return events;

    state.time += dt;
    const playerHadItem = state.player.item;
    const playerHadBoost = state.player.boostTimer > 0;

    for (const kart of karts) {
      let control;
      if (kart === state.player) control = playerControl;
      else control = aiControl(kart, track, karts, kart.skill, random, !state.peaceful);
      if (control.useItem) {
        const event = useItem(kart, items, karts, random);
        if (event === 'boost' && kart === state.player) events |= EVENT_BOOST;
      }
      const finishedNow = stepKart(kart, dt, control, track);
      if (kart !== state.player && kart.speed > aiSpeedCap(kart.skill)) kart.speed = aiSpeedCap(kart.skill);
      if (finishedNow) {
        kart.finishTime = state.time;
        if (kart === state.player) events |= EVENT_FINISH;
      }
    }
    separateKarts(karts);
    stepItems(items, karts, dt, random);
    rankKarts(karts);

    if (state.player.item !== null && playerHadItem === null) events |= EVENT_PICKUP;
    if (state.player.boostTimer > 0 && !playerHadBoost) events |= EVENT_BOOST;
    if (state.phase === PHASE_RACE && state.player.finished) finishRace();
    return events;
  }

  reset();
  return { state, track, reset, step, raceMs, finishRace };
}

export { STEP, LAPS };
