import { T, type C2D } from './common';

export interface Impact {
  x: number; y: number; start: number; duration: number;
  kind: 'hit' | 'crit' | 'guard' | 'miss';
}

/** Short, map-local feedback. Uses the existing strike time, never delays the next action. */
export function drawImpact(ctx: C2D, fx: Impact, now: number) {
  const t = Math.max(0, (now - fx.start) / fx.duration);
  if (t >= 1) return false;
  const ease = 1 - (1 - t) ** 3;
  const critical = fx.kind === 'crit', shield = fx.kind === 'guard';
  ctx.save();
  ctx.translate(fx.x, fx.y);
  ctx.scale(T / 120, T / 120);
  ctx.globalAlpha = 1 - t * t;
  ctx.lineCap = 'round';
  if (fx.kind === 'miss') {
    ctx.strokeStyle = '#d5eaff';
    for (let i = 0; i < 3; i++) {
      const x = 64 * ease - 48 - i * 8, y = i * 11;
      ctx.lineWidth = 4 - i;
      ctx.beginPath(); ctx.moveTo(x - 24, y + 4);
      ctx.quadraticCurveTo(x, y + 6, x + 31, y - 12); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = shield ? '#9bdfff' : critical ? '#ffd45a' : '#ffe8bf';
    ctx.lineWidth = (shield ? 8 : 5) * (1 - t);
    ctx.beginPath(); ctx.arc(0, 0, 8 + ease * (critical ? 65 : 42), 0, Math.PI * 2); ctx.stroke();
    if (shield) {
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(23, -20);
      ctx.quadraticCurveTo(24, 13, 0, 28); ctx.quadraticCurveTo(-24, 13, -23, -20);
      ctx.closePath(); ctx.stroke();
    } else {
      const n = critical ? 14 : 8;
      for (let i = 0; i < n; i++) {
        ctx.rotate(Math.PI * 2 / n);
        const r = (critical ? 80 : 52) * (i % 2 ? .68 : 1);
        ctx.fillStyle = i % 2 ? '#fffde2' : critical ? '#ffad33' : '#ffbd80';
        const base = 5 + r * ease * .76;
        ctx.beginPath(); ctx.moveTo(base, -4 * (1 - t)); ctx.lineTo(r * (.45 + ease * .7), 0);
        ctx.lineTo(base, 4 * (1 - t)); ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();
  return true;
}
