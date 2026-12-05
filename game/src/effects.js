// Everything that moves and fades: the thrust trail, the sparks the
// engine throws off, the burst when a discovery lands, and the pulse
// of a scan ring while it answers. Purely visual — the world never
// reads these, so they can be loud without changing the rules.
import { SHIP } from './config.js';

const MAX_PARTICLES = 320;

/** One spark: a point with a velocity, a colour and a short life. */
function makeSpark(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color };
}

export function createEffects() {
  const sparks = [];

  function add(spark) {
    if (sparks.length >= MAX_PARTICLES) sparks.shift();
    sparks.push(spark);
  }

  return {
    /** Two engine sparks per call, spat backwards from the flame. */
    thrust(ship) {
      const back = ship.angle + Math.PI;
      for (let i = 0; i < 2; i += 1) {
        const spread = (Math.random() - 0.5) * 0.7;
        const speed = 60 + Math.random() * 90;
        add(makeSpark(
          ship.x + Math.cos(ship.angle) * -SHIP.radius,
          ship.y + Math.sin(ship.angle) * -SHIP.radius,
          Math.cos(back + spread) * speed + (Math.random() - 0.5) * 30,
          Math.sin(back + spread) * speed + (Math.random() - 0.5) * 30,
          0.35 + Math.random() * 0.3,
          1.5 + Math.random() * 2,
          Math.random() < 0.5 ? '#ff9a3d' : '#ffe9a8',
        ));
      }
    },

    /** A gold burst where a discovery lands. */
    burst(x, y, color) {
      for (let i = 0; i < 42; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 170;
        add(makeSpark(
          x, y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          0.5 + Math.random() * 0.6,
          1.5 + Math.random() * 2.5,
          color,
        ));
      }
    },

    update(dt) {
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.98;
        s.vy *= 0.98;
      }
    },

    /** The drift trail, drawn as one tapering ribbon, thick and bright. */
    drawTrail(ctx, ship) {
      const trail = ship.trail;
      if (trail.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i += 1) {
        const f = i / trail.length;
        ctx.globalAlpha = f * 0.55;
        ctx.strokeStyle = '#8fd0ff';
        ctx.lineWidth = 0.5 + f * 4.5;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.restore();
    },

    drawSparks(ctx) {
      ctx.save();
      for (const s of sparks) {
        const f = Math.max(0, s.life / s.maxLife);
        ctx.globalAlpha = f;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.5, s.size * f), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    /** An expanding ring that answers while a scan is running. */
    drawScanPulse(ctx, site, t) {
      const ring = site.radius + 34;
      const pulse = (t % 1.3) / 1.3;
      ctx.save();
      ctx.globalAlpha = (1 - pulse) * 0.6;
      ctx.strokeStyle = '#ffd25a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(site.x, site.y, ring + pulse * 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },

    get count() {
      return sparks.length;
    },
  };
}
