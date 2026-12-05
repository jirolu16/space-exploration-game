// The world on canvas: the starfield and the star, the planets with
// their gravity rings and scan rings, the ship with her flame and
// trail, the nav line to the target, and the dotted trajectory that
// shows where gravity will carry her next. The HUD, the log and the
// screens live in hud.js; the sparks and pulses live in effects.js.
import { VIEW, SHIP, WORLD } from './config.js';
import { SYSTEMS, STAR_POS } from './data.js';
import { predictPath, escapeCost } from './trajectory.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_REPORT = 3;

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", "Cascadia Code", Consolas, monospace';

export function createRenderer(canvas, random, effects) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // One fixed starfield for the whole session, dealt from the seed.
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

  function paintSky(t) {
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

  function paintStar(system, t, showLabel) {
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
    if (!showLabel) return;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 12px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${system.name} — ${system.star}`, x, y + pulse + 18);
    ctx.textAlign = 'left';
  }

  /** The faint circle where a planet's pull reaches, with inward ticks. */
  function paintPullRing(site, t) {
    const reach = site.radius + WORLD.gravityRange;
    ctx.save();
    ctx.strokeStyle = 'rgba(140,200,255,0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, reach, 0, Math.PI * 2);
    ctx.stroke();
    // Four ticks that creep inward, so the ring reads as a pull.
    ctx.strokeStyle = 'rgba(140,200,255,0.22)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2 + t * 0.25;
      const r0 = reach - 6 - ((t * 14 + k * 30) % 30);
      const x0 = site.x + Math.cos(a) * r0;
      const y0 = site.y + Math.sin(a) * r0;
      const x1 = site.x + Math.cos(a) * (r0 - 9);
      const y1 = site.y + Math.sin(a) * (r0 - 9);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintSite(site, t) {
    if (site.hidden) return; // still undiscovered: not on the map at all
    const { x, y } = site;
    if (site.isAnomaly) {
      // A small hollow diamond that blinks, slow and patient.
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
      paintPullRing(site, t);
      // The body: lit from the top-left, dark at the rim, one band.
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

    // The scan ring: dashed blue while unlogged, solid gold once found.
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

    // The scan answering: a gold arc that fills, a pulse, a percentage.
    if (!site.scanned && site.scanProgress > 0) {
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, ring, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
      ctx.stroke();
      effects.drawScanPulse(ctx, site, t);
      ctx.fillStyle = '#ffd25a';
      ctx.font = `700 13px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${Math.floor(site.scanProgress * 100)}%`, x, y - ring - 10);
      ctx.textAlign = 'left';
    }

    // Name and kind below the ring; a check once it is logged.
    ctx.fillStyle = site.scanned ? '#ffd25a' : 'rgba(230,238,255,0.9)';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(site.scanned ? `✓ ${site.name}` : site.name, x, y + ring + 20);
    ctx.fillStyle = 'rgba(190,200,225,0.75)';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(site.kind, x, y + ring + 37);
    ctx.textAlign = 'left';

    // A fresh find flashes its secret under the banner for a while.
    if (site.justFound > 0) {
      ctx.globalAlpha = Math.min(1, site.justFound);
      ctx.fillStyle = '#ffe9a8';
      ctx.font = `italic 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(site.secret, x, y - ring - 26);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
  }

  function paintShip(ship, t) {
    effects.drawTrail(ctx, ship);
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // The flame, flickering while the burn is on.
    if (ship.thrusting) {
      const flick = 16 + Math.sin(t * 40) * 5 + Math.random() * 4;
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius, 7);
      ctx.lineTo(-SHIP.radius - flick, 0);
      ctx.lineTo(-SHIP.radius, -7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius, 4);
      ctx.lineTo(-SHIP.radius - flick * 0.55, 0);
      ctx.lineTo(-SHIP.radius, -4);
      ctx.closePath();
      ctx.fill();
    }
    // The Wayfarer: a dart with a cockpit dot and blue trim.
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
    ctx.textAlign = 'left';
  }

  /** The dashed gold line to the nav target, named at its far end. */
  function paintNavLine(state) {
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
    // Named at the middle of the line, clear of the target's own labels.
    ctx.fillStyle = 'rgba(255,210,90,0.95)';
    ctx.font = `700 12px ${MONO}`;
    ctx.textAlign = 'center';
    const mx = (state.ship.x + target.x) / 2;
    const my = (state.ship.y + target.y) / 2;
    ctx.fillText(`COURSE: ${target.name.toUpperCase()}`, mx, my - 10);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  /** The dotted preview of where gravity carries the ship, and the cost of leaving the nearest pull. */
  function paintTrajectory(state) {
    const { points, end } = predictPath(state);
    ctx.save();
    ctx.fillStyle = '#37c8e8';
    for (let i = 1; i < points.length; i += 2) {
      const p = points[i];
      const fade = 1 - i / points.length;
      ctx.globalAlpha = 0.25 + fade * 0.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const last = points[points.length - 1];
    ctx.strokeStyle = end === 'hit' ? '#ff8a7a' : '#37c8e8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(last.x, last.y, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // The escape readout, pinned above the ship on a dark pill so it
    // reads over rings, panels and planets alike.
    const cost = escapeCost(state);
    ctx.font = `700 12px ${MONO}`;
    ctx.textAlign = 'center';
    let readout = 'NO PULL HERE · COASTING FREE';
    let color = 'rgba(160,190,235,0.85)';
    if (cost && !cost.escaping) {
      readout = `ESCAPE ${cost.site.name.toUpperCase()} PULL · BURN ${cost.fuel} FUEL`;
      color = '#ffd25a';
    } else if (cost) {
      readout = `CLEAR OF ${cost.site.name.toUpperCase()} PULL · COASTING FREE`;
      color = '#37c8e8';
    }
    const rw = ctx.measureText(readout).width;
    // Keep the pill clear of the log panel on the right (it starts at
    // x 980) and of the screen's left edge: shift it, never clip it.
    const cx = Math.min(Math.max(state.ship.x, rw / 2 + 12), 972 - rw / 2 - 8);
    const rx = cx - rw / 2 - 8;
    const ry = state.ship.y - 48;
    ctx.fillStyle = 'rgba(6,10,26,0.72)';
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw + 16, 20, 8);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(readout, cx, state.ship.y - 34);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, t) {
    paintSky(t);
    // The title screen is a backdrop: the star glows but carries no
    // label, and the ship stays out of the frame so she never collides
    // with the title text.
    paintStar(SYSTEMS[state.systemIndex], t, screen !== SCREEN_TITLE);
    paintNavLine(state);
    for (const site of state.sites) paintSite(site, t);
    if (screen === SCREEN_PLAY) paintTrajectory(state);
    if (screen !== SCREEN_TITLE) paintShip(state.ship, t);
    effects.drawSparks(ctx);
  }

  return { draw, ctx };
}
