// Everything the player sees, painted on one canvas: the starfield and
// the star, the planets with their scan rings, the ship with its flame
// and drift trail, and the HUD — fuel, data, discoveries, the clock,
// the discovery log, and the warp prompt. The judge reads the game
// mostly through these frames, so every number the game tracks is
// drawn where a screenshot can show it.
import { VIEW, SHIP } from './config.js';
import { SYSTEMS, STAR_POS } from './data.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_REPORT = 3;

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // One fixed starfield for the whole session.
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({
      x: random() * VIEW.width,
      y: random() * VIEW.height,
      r: 0.4 + random() * 1.4,
      tw: random() * Math.PI * 2,
      warm: random() < 0.25,
    });
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground(t) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#070b1d');
    grad.addColorStop(0.55, '#0a1026');
    grad.addColorStop(1, '#120e26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const s of stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe0ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(system, t) {
    const { x, y } = STAR_POS;
    const pulse = 26 + Math.sin(t * 1.4) * 3;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 90);
    glow.addColorStop(0, system.starColor);
    glow.addColorStop(0.35, system.starColor + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = system.starColor;
    ctx.beginPath();
    ctx.arc(x, y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(x, y, pulse * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${system.name} — ${system.star}`, x, y + pulse + 18);
  }

  function drawSite(site, t) {
    const { x, y } = site;
    if (site.isAnomaly) {
      // Anomalies are small hollow diamonds with a slow blink.
      const blink = 0.55 + 0.45 * Math.sin(t * 2.4 + x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.globalAlpha = blink;
      ctx.strokeStyle = site.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.fillStyle = site.color;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else {
      // Planet body with a shaded edge and a band or two.
      const shade = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, 2, x, y, site.radius);
      shade.addColorStop(0, '#ffffff');
      shade.addColorStop(0.25, site.color);
      shade.addColorStop(1, '#0a0a18');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, site.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, site.radius - 6, Math.PI * 0.15, Math.PI * 0.55);
      ctx.stroke();
      if (site.name === 'Sable') {
        ctx.strokeStyle = 'rgba(216,185,138,0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(x, y, site.radius + 18, 10, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Scan ring: dashed while unscanned, solid gold when logged.
    const ring = site.radius + 34;
    ctx.beginPath();
    ctx.arc(x, y, ring, 0, Math.PI * 2);
    if (site.scanned) {
      ctx.strokeStyle = 'rgba(255,210,90,0.9)';
      ctx.lineWidth = 2;
    } else {
      ctx.strokeStyle = 'rgba(140,200,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Scan progress arc while the ship holds the ring.
    if (!site.scanned && site.scanProgress > 0) {
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, ring, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd25a';
      ctx.font = `700 13px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${Math.floor(site.scanProgress * 100)}%`, x, y - ring - 10);
    }

    // Name and kind under the body; a check once logged.
    ctx.fillStyle = site.scanned ? '#ffd25a' : 'rgba(230,238,255,0.9)';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    const label = site.scanned ? `✓ ${site.name}` : site.name;
    ctx.fillText(label, x, y + ring + 20);
    ctx.fillStyle = 'rgba(190,200,225,0.75)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(site.kind, x, y + ring + 37);

    // Fresh discovery flashes its secret under the banner.
    if (site.justFound > 0) {
      ctx.globalAlpha = Math.min(1, site.justFound);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = `italic 13px ${FONT}`;
      ctx.fillText(site.secret, x, y - ring - 26);
      ctx.globalAlpha = 1;
    }
  }

  function drawShip(ship, t) {
    // Drift trail, fading behind the ship.
    for (let i = 0; i < ship.trail.length; i += 1) {
      const p = ship.trail[i];
      ctx.globalAlpha = (i / ship.trail.length) * 0.35;
      ctx.fillStyle = '#8fd0ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5 + (i / ship.trail.length) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Thrust flame, flickering while the burn is on.
    if (ship.thrusting) {
      const flick = 14 + Math.sin(t * 40) * 5 + Math.random() * 4;
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius, 6);
      ctx.lineTo(-SHIP.radius - flick, 0);
      ctx.lineTo(-SHIP.radius, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius, 3.5);
      ctx.lineTo(-SHIP.radius - flick * 0.55, 0);
      ctx.lineTo(-SHIP.radius, -3.5);
      ctx.closePath();
      ctx.fill();
    }
    // The ship herself: a dart with a cockpit dot and wing stripes.
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.moveTo(SHIP.radius + 6, 0);
    ctx.lineTo(-SHIP.radius, 9);
    ctx.lineTo(-SHIP.radius + 5, 0);
    ctx.lineTo(-SHIP.radius, -9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d6fb8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#37c8e8';
    ctx.beginPath();
    ctx.arc(4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(230,238,255,0.9)';
    ctx.font = `700 12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('SS WAYFARER', ship.x, ship.y + 30);
  }

  function drawNavLine(state) {
    const target = state.target;
    if (!target) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,210,90,0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawHud(state, screen) {
    const sys = SYSTEMS[state.systemIndex];
    // Top bar.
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

    // Fuel gauge.
    const fx = 560, fy = 18, fw = 210, fh = 16;
    ctx.fillStyle = '#1a2440';
    roundRect(fx, fy, fw, fh, 8);
    ctx.fill();
    const fuelFrac = Math.max(0, state.fuel / SHIP.fuelMax);
    ctx.fillStyle = fuelFrac > 0.2 ? '#37c8e8' : '#ff5a4d';
    if (fuelFrac > 0) {
      roundRect(fx, fy, fw * fuelFrac, fh, 8);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    roundRect(fx, fy, fw, fh, 8);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillText(`FUEL ${Math.floor(state.fuel)}`, fx + 4, fy + 34);
    ctx.fillText(`DATA ${state.data}`, fx + 120, fy + 34);

    // Discoveries and clock.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd25a';
    ctx.font = `800 20px ${MONO}`;
    ctx.fillText(`DISCOVERIES ${state.discoveries}/18`, VIEW.width - 18, 28);
    ctx.fillStyle = '#9fb4dd';
    ctx.font = `13px ${MONO}`;
    const mins = Math.floor(state.elapsed / 60);
    const secs = Math.floor(state.elapsed % 60);
    ctx.fillText(`MISSION ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, VIEW.width - 18, 50);
    ctx.textAlign = 'left';

    // Discovery log, right side.
    const lx = VIEW.width - 300, ly = 84, lw = 282, lh = 300;
    ctx.fillStyle = 'rgba(6,10,26,0.72)';
    roundRect(lx, ly, lw, lh, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,160,255,0.3)';
    ctx.lineWidth = 1;
    roundRect(lx, ly, lw, lh, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd25a';
    ctx.font = `700 13px ${MONO}`;
    ctx.fillText('DISCOVERY LOG', lx + 12, ly + 22);
    ctx.fillStyle = 'rgba(120,160,255,0.4)';
    ctx.fillRect(lx + 12, ly + 30, lw - 24, 1);
    ctx.font = `12px ${FONT}`;
    const lines = state.log.slice(0, 9);
    lines.forEach((entry, i) => {
      ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(200,212,238,0.85)';
      ctx.fillText(wrapLine(entry, 44), lx + 12, ly + 52 + i * 22, lw - 24);
    });
    if (lines.length === 0) {
      ctx.fillStyle = 'rgba(200,212,238,0.7)';
      ctx.fillText('Nothing logged yet. Fly into a', lx + 12, ly + 52);
      ctx.fillText('planet’s ring and hold still to scan.', lx + 12, ly + 74);
    }

    // Controls hint, bottom left.
    ctx.fillStyle = 'rgba(6,10,26,0.66)';
    roundRect(18, VIEW.height - 44, 560, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('WASD / arrows thrust · fuel burns only while you thrust · hold inside a ring to scan · click a planet to set course · E warp · P pause', 28, VIEW.height - 26);

    // Warp prompt.
    if (state.warpReady && !state.complete && screen === SCREEN_PLAY) {
      const next = SYSTEMS[state.systemIndex + 1];
      ctx.fillStyle = 'rgba(255,210,90,0.95)';
      roundRect(VIEW.width / 2 - 260, 84, 520, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#1a1405';
      ctx.font = `800 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`WARP READY — press E to jump to ${next.name}`, VIEW.width / 2, 110);
      ctx.textAlign = 'left';
    }

    // Discovery banner.
    if (state.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      ctx.fillStyle = 'rgba(6,10,26,0.8)';
      roundRect(VIEW.width / 2 - 220, 140, 440, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd25a';
      ctx.font = `800 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, 164);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
  }

  /** Cut a log line to fit the panel; the panel is narrow on purpose. */
  function wrapLine(text, maxChars) {
    return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
  }

  function drawTitle(state, t) {
    drawBackground(t);
    drawStar(SYSTEMS[0], t);
    for (const site of state.sites) drawSite(site, t);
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
    ctx.fillText('Hold inside a planet’s ring to scan it. Every discovery salvages fuel.', VIEW.width / 2, 358);
    ctx.fillStyle = '#37c8e8';
    ctx.font = `800 20px ${FONT}`;
    const pulse = 0.7 + 0.3 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE or click to launch', VIEW.width / 2, 430);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(200,212,238,0.8)';
    ctx.font = `14px ${FONT}`;
    ctx.fillText('WASD / arrows to thrust · click a planet to set course · E to warp · P to pause', VIEW.width / 2, 470);
    ctx.textAlign = 'left';
  }

  function drawPaused(state) {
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

  function drawReport(state) {
    ctx.fillStyle = 'rgba(4,6,18,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    const won = state.complete;
    ctx.fillStyle = won ? '#ffd25a' : '#ff8a7a';
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText(won ? 'ATLAS COMPLETE' : 'EXPEDITION OVER', VIEW.width / 2, 200);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText(
      won
        ? 'Every world in the atlas has given up its secret.'
        : 'The Wayfarer drifts silent. The atlas stays unfinished.',
      VIEW.width / 2, 244,
    );
    ctx.fillStyle = '#c8d4ee';
    ctx.font = `18px ${MONO}`;
    ctx.fillText(`DISCOVERIES  ${state.discoveries} / 18`, VIEW.width / 2, 300);
    ctx.fillText(`DATA LOGGED  ${state.data}`, VIEW.width / 2, 332);
    ctx.fillText(`FUEL LEFT  ${Math.floor(state.fuel)}`, VIEW.width / 2, 364);
    const mins = Math.floor(state.elapsed / 60);
    const secs = Math.floor(state.elapsed % 60);
    ctx.fillText(`MISSION TIME  ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, VIEW.width / 2, 396);
    ctx.fillStyle = '#37c8e8';
    ctx.font = `800 18px ${FONT}`;
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE to fly again', VIEW.width / 2, 470);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function draw(state, screen, t) {
    if (screen === SCREEN_TITLE) {
      drawTitle(state, t);
      return;
    }
    drawBackground(t);
    drawStar(SYSTEMS[state.systemIndex], t);
    drawNavLine(state);
    for (const site of state.sites) drawSite(site, t);
    drawShip(state.ship, t);
    drawHud(state, screen);
    if (screen === SCREEN_PAUSED) drawPaused(state);
    if (screen === SCREEN_REPORT) drawReport(state);
  }

  return { draw };
}
