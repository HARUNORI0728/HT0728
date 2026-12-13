// 戦闘中の支援表示：自軍ユニットを選んでいる間、支援の組（ランクC以上）がある味方の足もとに印を出し、
// 今の位置で補正（supportBonus：SUPPORT_RANGE マス以内）が効く相手には線を引く。連携攻撃が起こりうる相手
// （支援 LINK_RANK 以上で隣接：linkPartner と同じ条件）は線を別色にする。
import { RANKS, SUPPORT_RANGE } from '../data';
import { LINK_RANK, findPair, isConfession, pairKey, type State, type Unit } from '../logic';
import { OUT, T, type C2D } from './common';

export interface BondMark { u: Unit; rank: number; heart: boolean; active: boolean; link: boolean }

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** 選んだユニット `sel`（x/y は今の位置か移動先）と支援の組がある、生きている味方の一覧。 */
export function bondMarks(s: State, sel: Unit): BondMark[] {
  if (sel.team !== 'blue' || !s.bonds) return [];
  const out: BondMark[] = [];
  for (const o of s.units) {
    if (o.uid === sel.uid || o.team !== 'blue' || o.hp <= 0 || o.out || o.left) continue;
    const p = findPair(sel.id, o.id);
    const rank = p ? s.bonds[pairKey(p.a, p.b)]?.rank ?? 0 : 0;
    if (!p || !rank) continue;
    const d = dist(o, sel);
    out.push({ u: o, rank, heart: rank >= 4 && isConfession(p), active: d <= SUPPORT_RANGE, link: d === 1 && rank >= LINK_RANK });
  }
  return out;
}

const RANK_COL = ['#a9c4d8', '#86d68a', '#f4c64f', '#ff86b8']; // C B A S
export const LINE_SUPPORT = '#8ff2c8', LINE_LINK = '#ff7ad9';

/** 選んだユニットと、補正が効いている相手を結ぶ細い線（ユニットの下に描く）。 */
export function drawBondLines(ctx: C2D, sel: Unit, marks: BondMark[], sec: number) {
  const ax = (sel.x + 0.5) * T, ay = (sel.y + 0.86) * T; // 足もとの高さ（隣どうしでも絵に隠れない）
  ctx.save();
  ctx.lineCap = 'round';
  for (const m of marks) {
    if (!m.active) continue;
    const bx = (m.u.x + 0.5) * T, by = (m.u.y + 0.86) * T;
    ctx.setLineDash(m.link ? [] : [10, 8]);
    ctx.lineDashOffset = -sec * 18;
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = OUT; ctx.lineWidth = m.link ? 9 : 7;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = m.link ? LINE_LINK : LINE_SUPPORT; ctx.lineWidth = m.link ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  ctx.restore();
}

function heart(ctx: C2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.25, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.9);
  ctx.closePath();
}

/** 相手の足もと（タイルの左下）の小さな印。効いている相手は明るく、外れている相手は暗く。ユニットの上に描く。 */
export function drawBondBadges(ctx: C2D, marks: BondMark[], sec: number) {
  for (const m of marks) {
    const cx = m.u.x * T + 19, cy = m.u.y * T + T - 19, r = 15;
    const col = m.heart ? '#ff5f8f' : RANK_COL[m.rank - 1];
    ctx.save();
    ctx.globalAlpha = m.active ? 1 : 0.88;
    if (m.active) { // 明るい縁どり（ゆっくり明滅）
      ctx.fillStyle = m.link ? LINE_LINK : LINE_SUPPORT;
      ctx.globalAlpha = 0.55 + 0.3 * Math.sin(sec * 4);
      ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = m.active ? '#1d1622' : '#2b2530';
    ctx.strokeStyle = m.active ? col : '#8f8698'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (m.heart) {
      ctx.fillStyle = m.active ? col : '#c97a96';
      heart(ctx, cx, cy + 1, 9); ctx.fill();
    } else {
      ctx.fillStyle = m.active ? col : '#cfc7d4';
      ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(RANKS[m.rank - 1], cx, cy + 1);
    }
    ctx.restore();
  }
}
