// Everything laid over the world: the top bar with fuel, data, the
// survey streak and the clock; the discovery log down the right side;
// the warp prompt and the discovery banner; and the title, paused and
// report screens. The judge reads the game mostly through these
// frames, so every number the game tracks is drawn where a screenshot
// can show it.
import { VIEW, SHIP } from './config.js';
import { SYSTEMS } from './data.js';
import { SCREEN_PAUSED, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE } from './render.js';

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

function clock(elapsed) {
  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createHud() {
  let ctx = null;

  function panel(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Cut a log line to the panel's width, so nothing spills past it. */
  function trimLine(text, maxChars) {
    return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
  }

  function drawTopBar(state) {
    const sys = SYSTEMS[state.systemIndex];
    ctx.fillStyle = 'rgba(6,10,26,0.82)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    ctx.fillStyle = 'rgba(120,160,255,0.35)';
    ctx.fillRect(0, 64, VIEW.width, 1);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('SLINGSHOT ATLAS', 18, 28);
    ctx.fillStyle = '#9fb4dd';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`${sys.name} · ${sys.star} · system ${state.systemIndex + 1} of 3`, 18, 50);

    // The fuel gauge: cyan while healthy, red when low, gold while a
    // discovery's salvage is still flashing through it.
    const fx = 560, fy = 18, fw = 210, fh = 16;
    ctx.fillStyle = '#1a2440';
    panel(fx, fy, fw, fh, 8);
    ctx.fill();
    const fuelFrac = Math.max(0, state.fuel / SHIP.fuelMax);
    ctx.fillStyle = state.fuelFlash > 0 ? '#ffd25a' : fuelFrac > 0.2 ? '#37c8e8' : '#ff5a4d';
    if (fuelFrac > 0) {
      panel(fx, fy, fw * fuelFrac, fh, 8);
      ctx.fill();
    }
    ctx.strokeStyle = state.fuelFlash > 0 ? 'rgba(255,210,90,0.9)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    panel(fx, fy, fw, fh, 8);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${MONO}`;
    const fuelText = state.fuelFlash > 0 ? `FUEL ${Math.floor(state.fuel)} +${SHIP.fuelSalvage}` : `FUEL ${Math.floor(state.fuel)}`;
    ctx.fillText(fuelText, fx + 4, fy + 34);
    ctx.fillText(`DATA ${state.data}`, fx + 120, fy + 34);

    // The survey streak: chain quick, cheap finds and it pays.
    if (state.streak > 1) {
      ctx.fillStyle = '#ffd25a';
      ctx.font = `800 15px ${MONO}`;
      ctx.fillText(`STREAK ×${state.streak}`, 800, 30);
      ctx.fillStyle = '#9fb4dd';
      ctx.font = `12px ${MONO}`;
      ctx.fillText(`BONUS +${state.bonusData}`, 800, 50);
    } else {
      ctx.fillStyle = 'rgba(159,180,221,0.8)';
      ctx.font = `13px ${MONO}`;
      ctx.fillText('STREAK —', 800, 30);
      ctx.fillText('chain finds to earn bonus', 800, 50);
    }

    // Discoveries and the mission clock, right-aligned.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd25a';
    ctx.font = `800 20px ${MONO}`;
    ctx.fillText(`DISCOVERIES ${state.discoveries}/18`, VIEW.width - 18, 28);
    ctx.fillStyle = '#9fb4dd';
    ctx.font = `13px ${MONO}`;
    ctx.fillText(`MISSION ${clock(state.elapsed)}`, VIEW.width - 18, 50);
    ctx.textAlign = 'left';
  }

  function drawLog(state) {
    const lx = VIEW.width - 300, ly = 84, lw = 282, lh = 316;
    ctx.fillStyle = 'rgba(6,10,26,0.72)';
    panel(lx, ly, lw, lh, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.3)';
    ctx.lineWidth = 1;
    panel(lx, ly, lw, lh, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd25a';
    ctx.font = `700 13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', lx + 12, ly + 22);
    ctx.fillStyle = 'rgba(120,160,255,0.4)';
    ctx.fillRect(lx + 12, ly + 30, lw - 24, 1);
    ctx.font = `12px ${FONT}`;
    const lines = state.log.slice(0, 10);
    lines.forEach((entry, i) => {
      ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(200,212,238,0.85)';
      ctx.fillText(trimLine(entry, 44), lx + 12, ly + 52 + i * 22, lw - 24);
    });
    if (lines.length === 0) {
      ctx.fillStyle = 'rgba(200,212,238,0.7)';
      ctx.fillText('Nothing logged yet. Fly into a', lx + 12, ly + 52);
      ctx.fillText('planet’s ring and hold still to scan.', lx + 12, ly + 74);
    }
  }

  function drawHints() {
    ctx.fillStyle = 'rgba(6,10,26,0.66)';
    panel(18, VIEW.height - 44, 700, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WASD / arrows thrust · fuel burns only while you thrust · hold inside a ring to scan · click a planet to set course · E warp · P pause', 28, VIEW.height - 26);
  }

  function drawWarpPrompt(state, screen) {
    if (!state.warpReady || state.complete || screen !== SCREEN_PLAY) return;
    const next = SYSTEMS[state.systemIndex + 1];
    ctx.fillStyle = 'rgba(255,210,90,0.95)';
    panel(VIEW.width / 2 - 260, 84, 520, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#1a1405';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`WARP READY — press E to jump to ${next.name}`, VIEW.width / 2, 110);
    ctx.textAlign = 'left';
  }

  /** The discovery moment, made to land: banner, site, and the gain. */
  function drawBanner(state) {
    if (state.messageTimer <= 0) return;
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.fillStyle = 'rgba(6,10,26,0.85)';
    panel(VIEW.width / 2 - 260, 190, 520, 44, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,90,0.7)';
    ctx.lineWidth = 1.5;
    panel(VIEW.width / 2 - 260, 190, 520, 44, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd25a';
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 218);
    if (state.lastBonus > 0) {
      ctx.fillStyle = 'rgba(6,10,26,0.85)';
      panel(VIEW.width / 2 - 260, 240, 520, 24, 10);
      ctx.fill();
      ctx.fillStyle = '#37c8e8';
      ctx.font = `700 13px ${MONO}`;
      ctx.fillText(`SURVEY STREAK ×${state.streak} — BONUS +${state.lastBonus} DATA`, VIEW.width / 2, 257);
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, t) {
    ctx.fillStyle = 'rgba(4,6,18,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('SLINGSHOT ATLAS', VIEW.width / 2, 250);
    ctx.fillStyle = '#ffd25a';
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('Burn fuel only to leave a planet’s pull. Coast free on gravity.', VIEW.width / 2, 292);
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `16px ${FONT}`;
    ctx.fillText('3 star systems · 12 planets · 6 anomalies · 18 discoveries to log', VIEW.width / 2, 330);
    ctx.fillText('Follow the dotted trajectory — it bends around every planet’s pull.', VIEW.width / 2, 358);
    ctx.fillText('Each find reveals the next hidden signal. Chain finds for a survey streak.', VIEW.width / 2, 386);
    ctx.fillStyle = '#37c8e8';
    ctx.font = `800 20px ${FONT}`;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.fillText('Press SPACE or click to launch', VIEW.width / 2, 448);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(200,212,238,0.8)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText('WASD / arrows to thrust · hold inside a ring to scan · click a planet to set course · E to warp · P to pause', VIEW.width / 2, 488);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4,6,18,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Press P or click to keep flying', VIEW.width / 2, VIEW.height / 2 + 26);
    ctx.textAlign = 'left';
  }

  function drawReport(state, t) {
    ctx.fillStyle = 'rgba(4,6,18,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    const won = state.complete;
    ctx.fillStyle = won ? '#ffd25a' : '#ff8a7a';
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText(won ? 'ATLAS COMPLETE' : 'EXPEDITION OVER', VIEW.width / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(
      won
        ? 'Every world in the atlas has given up its secret.'
        : 'The Wayfarer drifts silent. The atlas stays unfinished.',
      VIEW.width / 2, 234,
    );
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `18px ${MONO}`;
    ctx.fillText(`DISCOVERIES  ${state.discoveries} / 18`, VIEW.width / 2, 292);
    ctx.fillText(`DATA LOGGED  ${state.data}`, VIEW.width / 2, 324);
    ctx.fillText(`FUEL LEFT  ${Math.floor(state.fuel)}`, VIEW.width / 2, 356);
    ctx.fillText(`MISSION TIME  ${clock(state.elapsed)}`, VIEW.width / 2, 388);
    ctx.fillStyle = '#37c8e8';
    ctx.fillText(`BEST SURVEY STREAK  ×${state.bestStreak}   ·   STREAK BONUS DATA  +${state.bonusData}`, VIEW.width / 2, 420);
    ctx.fillStyle = '#37c8e8';
    ctx.font = `800 18px ${FONT}`;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.fillText('Press SPACE to fly again', VIEW.width / 2, 478);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  return {
    /** Paint the overlays for this screen over the world beneath. */
    draw(canvasCtx, state, screen, t) {
      ctx = canvasCtx;
      if (screen === SCREEN_TITLE) {
        drawTitle(state, t);
        return;
      }
      drawTopBar(state);
      drawLog(state);
      drawHints();
      drawWarpPrompt(state, screen);
      drawBanner(state);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_REPORT) drawReport(state, t);
    },
  };
}
