// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and race over.
//
// ?seed=N fixes the race. ?shot=start|play|item|finish (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOOST, EVENT_COUNT, EVENT_FINISH, EVENT_GO, EVENT_PICKUP } from './world.js';
import { ACTION_CONFIRM, ACTION_ITEM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// For playtests and screenshots: the live world, readable from the page.
window.__spice = { world, state: world.state };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const random = createRandom(seed);
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let playerSpinning = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and the finish.
  function announce(message) {
    status.textContent = message;
  }

  function startRace() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    playerSpinning = false;
    announce('Balapan dimulai. 3 lap di Pasar Pagi Circuit.');
  }

  function endRace() {
    screen = SCREEN_OVER;
    const timeMs = world.raceMs();
    if (best === 0 || timeMs < best) {
      best = timeMs;
      saveBest(best);
    }
    const place = world.state.results.place;
    announce(place === 1 ? `Juara 1! Waktu ${renderer.formatMs(timeMs)}.` : `Finis ke-${place}. Waktu ${renderer.formatMs(timeMs)}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) audio.unlock();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startRace();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut balapan.');
    }
    return actions;
  }

  function step(actions) {
    if (screen !== SCREEN_PLAY) return;
    const control = input.control();
    if (actions & ACTION_ITEM) control.useItem = true;
    const events = world.step(STEP, control);
    if (events & EVENT_COUNT) audio.count(false);
    if (events & EVENT_GO) audio.count(true);
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_BOOST) audio.boost();
    if (events & EVENT_FINISH) {
      audio.finish();
      endRace();
    }
    const spinning = world.state.player.spinTimer > 0;
    if (spinning && !playerSpinning) audio.spin();
    playerSpinning = spinning;
    const player = world.state.player;
    audio.engine(Math.min(1, Math.max(0, player.speed / 500)), world.state.phase === 'race');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running race rather than letting karts race unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Spice Rush Kart. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
