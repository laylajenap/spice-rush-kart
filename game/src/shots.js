// The screenshot scenes behind ?shot=start|play|item|finish. Each one plays
// the real rules forward from a fresh race for a fixed number of steps,
// steered by the same AI that drives the rivals (the player included), so
// the frame is what a short race really looks like and the same seed always
// gives the same frame.

import { LAPS, STEP } from './config.js';
import { aiControl } from './ai.js';
import { useItem } from './items.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const PLAY_SECONDS = 11;
const ITEM_SECONDS = 9;
const FINISH_LIMIT_SECONDS = 300;

/** Drive every kart with the AI for `seconds`, then return the events. */
function autopilotRace(world, seconds, random) {
  const state = world.state;
  let events = 0;
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const control = aiControl(state.player, state.track, state.karts, 1, random);
    events |= world.step(STEP, control);
    if (state.phase === 'done') break;
  }
  return events;
}

/** Skip the countdown so the staged race is already running. */
function skipCountdown(world) {
  const state = world.state;
  let guard = 0;
  while (state.phase === 'countdown' && guard < 600) {
    world.step(STEP, { throttle: false, brake: false, steer: 0, drift: false, useItem: false });
    guard += 1;
  }
}

/**
 * Set `world` to the named scene (start, play, item or finish; any other
 * name is start) and return the screen to draw over it and the best time
 * to show.
 */
export function stageShot(name, world, random) {
  world.reset();
  const state = world.state;

  if (name !== 'play' && name !== 'item' && name !== 'finish') {
    // The grid, the countdown at 3, the whole field waiting for GO.
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'play' || name === 'item') {
    // The rivals ease off a little in these stagings so the player sits
    // mid-pack, in the middle of the action, instead of last.
    for (const kart of state.karts) if (kart !== state.player) kart.skill *= 0.85;
  }
  if (name === 'finish') {
    // The rivals dawdle in this staging so the player's win is the frame,
    // and they hold their fire: the leader is the missile's favourite
    // target, and a staged win should not be decided by a lucky hit.
    for (const kart of state.karts) if (kart !== state.player) kart.skill = 0.55;
    state.peaceful = true;
  }
  skipCountdown(world);
  if (name === 'play') {
    autopilotRace(world, PLAY_SECONDS, random);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'item') {
    autopilotRace(world, ITEM_SECONDS, random);
    // The moment: boost flames on, a chilli missile away at the kart ahead.
    // Step a third of a second more so the missile is out in the open and
    // the flames are lit when the frame is painted.
    state.player.boostTimer = 1.0;
    state.player.item = 'missile';
    useItem(state.player, state.items, state.karts, random);
    autopilotRace(world, 0.35, random);
    return { screen: SCREEN_PLAY, best: 0 };
  }

  // Finish: race the full three laps. If the autopilot has not finished
  // by the limit, put the player a breath from the line and let the real
  // rules carry it over. If the player finishes but not first, race again
  // with slower rivals until the win is the frame.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    autopilotRace(world, FINISH_LIMIT_SECONDS, random);
    if (state.phase === 'done' && state.results.place === 1) break;
    if (state.phase !== 'done') {
      const track = state.track;
      const target = LAPS * track.total - 160;
      const sample = track.sampleAhead(target % track.total, 0);
      state.player.progress = target;
      state.player.prevEff = sample.arc;
      state.player.x = sample.x;
      state.player.y = sample.y;
      state.player.angle = sample.angle;
      state.player.speed = 380;
      state.player.lap = LAPS;
      let guard = 0;
      while (state.phase !== 'done' && guard < 1200) {
        const control = aiControl(state.player, track, state.karts, 1, random);
        world.step(STEP, control);
        guard += 1;
      }
      if (state.phase === 'done' && state.results.place === 1) break;
    }
    if (attempt < 2) {
      world.reset();
      for (const kart of state.karts) if (kart !== state.player) kart.skill = 0.4 - attempt * 0.15;
      state.peaceful = true;
      skipCountdown(world);
    }
  }
  return { screen: state.phase === 'done' ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}
