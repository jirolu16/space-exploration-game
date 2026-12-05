// Boot and the one loop: input is read every frame, the world moves
// in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there, with the HUD over it. The
// game moves between four screens: title, play, paused and the
// expedition report.
//
// ?seed=N fixes the sky. ?shot=map|flight|discovery|report (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld,
  EVENT_COMPLETE,
  EVENT_DISCOVERY,
  EVENT_FUEL_LOW,
  EVENT_STRANDED,
  EVENT_WARPED,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_WARP, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createEffects } from './effects.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE } from './render.js';
import { createHud } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const effects = createEffects();
const renderer = createRenderer(canvas, random, effects);
const hud = createHud();
const audio = createAudio();
// Test hook: play-tests read fuel, discoveries and ship position here.
window.__atlas = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 1.2);
    hud.draw(renderer.ctx, world.state, scene.screen, 1.2);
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
      // Storage can be off: the best then lasts this visit only.
    }
  }

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.click();
    announce('Playing. Scan every world. Fuel burns only while you thrust.');
  }

  function endGame(won) {
    screen = SCREEN_REPORT;
    if (world.state.data > best) {
      best = world.state.data;
      saveBest(best);
    }
    announce(won ? `Atlas complete. ${world.state.discoveries} discoveries, ${world.state.data} data.` : `Expedition over. ${world.state.discoveries} discoveries.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_REPORT)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_WARP && screen === SCREEN_PLAY) {
      const events = world.warp();
      if (events & EVENT_WARPED) {
        audio.warp();
        announce('Warped to the next system.');
      }
    }
    // A click on a planet sets it as the nav target.
    const click = input.takeClick();
    if (click && screen === SCREEN_PLAY) {
      let picked = null;
      for (const site of world.state.sites) {
        if (site.hidden) continue;
        const d = Math.hypot(site.x - click.x, site.y - click.y);
        if (d <= site.radius + 34 && (!picked || d < picked.d)) picked = { site, d };
      }
      if (picked) {
        world.state.target = picked.site;
        announce(`Course set for ${picked.site.name}.`);
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 });
      return;
    }
    const events = world.step(STEP, input.direction());
    if (world.state.ship.thrusting) effects.thrust(world.state.ship);
    if (events & EVENT_DISCOVERY) {
      audio.discovery();
      const site = world.state.sites.find((s) => s.justFound > 2.9 && s.scanned);
      if (site) effects.burst(site.x, site.y, site.color);
    }
    if (events & EVENT_FUEL_LOW) announce('Fuel low. A discovery salvages fuel.');
    if (events & EVENT_COMPLETE) endGame(true);
    else if (events & EVENT_STRANDED) {
      audio.stranded();
      endGame(false);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    accumulator += dt;
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const t = now / 1000;
    effects.update(dt);
    renderer.draw(world.state, screen, t);
    hud.draw(renderer.ctx, world.state, screen, t);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Slingshot Atlas. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
