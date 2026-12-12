import type { Tile } from '../data';
import { OUT, T, type C2D } from './common';

/** Draw a map-space arrow through the tile centers, rounding each turn inside its tile. */
export function drawRoute(ctx: C2D, path: readonly Tile[]) {
  if (path.length < 2) return;
  const points = path.map(([x, y]) => ({ x: (x + .5) * T, y: (y + .5) * T }));
  const start = points[0], next = points[1];
  const end = points[points.length - 1], before = points[points.length - 2];
  const dx = (end.x - before.x) / T, dy = (end.y - before.y) / T;
  const tipX = end.x + dx * 8, tipY = end.y + dy * 8;
  const headX = tipX - dx * 28, headY = tipY - dy * 28;
  const radius = 17;
  const fill = '#ffe29a';

  const shaft = new Path2D();
  shaft.moveTo(start.x + (next.x - start.x) * .26, start.y + (next.y - start.y) * .26);
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i], from = points[i - 1], to = points[i + 1];
    if (from.x === to.x || from.y === to.y) continue;
    shaft.lineTo(p.x + (from.x - p.x) * radius / T, p.y + (from.y - p.y) * radius / T);
    shaft.quadraticCurveTo(p.x, p.y, p.x + (to.x - p.x) * radius / T, p.y + (to.y - p.y) * radius / T);
  }
  shaft.lineTo(headX + dx * 4, headY + dy * 4);

  const head = new Path2D();
  head.moveTo(tipX, tipY);
  head.lineTo(headX - dy * 15, headY + dx * 15);
  head.lineTo(headX + dy * 15, headY - dx * 15);
  head.closePath();

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 17;
  ctx.stroke(shaft);
  ctx.lineWidth = 6;
  ctx.stroke(head);
  ctx.strokeStyle = fill;
  ctx.lineWidth = 9;
  ctx.stroke(shaft);
  ctx.fillStyle = fill;
  ctx.fill(head);
  ctx.restore();
}
