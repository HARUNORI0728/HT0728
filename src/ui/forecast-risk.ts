// 戦闘予測の危険警告：こちらから攻撃すると、相手の反撃で倒れうるか。
// 反撃が（必殺なしで）当たれば HP が 0 以下になるなら risk、相手が確実に生き残り反撃も確実に当たる（命中100%）なら sure。
// 打ち合いの順（logic.ts の fight）：自分 → 相手の反撃 →（連携）→ 自分の追撃 → 相手の追撃。
// 自分の一撃で相手が倒れる・撤退するなら、その後の反撃は来ない。連携は来ない側（悪い側）で見積もる。

export interface RiskSide { dmg: number; hit: number; double: boolean }
export interface RiskUnit { hp: number; unkillable?: boolean; retreatAt?: number; st: { hp: number } }
export type Risk = 'none' | 'risk' | 'sure';

/**
 * 攻撃する側 att が、防ぐ側 def の反撃で倒れうるか。a = 自分の予測、d = 相手の予測（反撃なしなら null）。
 * link = 連携で相手が先に倒れうる（そのときは2回目の反撃を「確実」とはしない）。
 */
export function counterRisk(att: RiskUnit, def: RiskUnit, a: RiskSide, d: RiskSide | null, link = false): Risk {
  if (!d || d.dmg <= 0 || d.hit <= 0 || att.hp <= 0) return 'none';
  const floor = def.unkillable || def.retreatAt ? 1 : 0; // 撃破不可・撤退する相手は HP 1 で止まる
  const hpAfter = (k: number) => Math.max(floor, def.hp - a.dmg * k);
  const out = (hp: number) => hp <= 0 || (!!def.retreatAt && hp <= def.st.hp * def.retreatAt); // 倒れた・撤退した（反撃しない）
  const noHarm = a.hit <= 0 || a.dmg <= 0;
  /** 自分の k 回の攻撃のあと、相手がまだ戦えるかもしれない／必ず戦える。 */
  const may = (k: number) => noHarm || a.hit < 100 || !out(hpAfter(k));
  const sure = (k: number) => noHarm || !out(hpAfter(k));
  const mine2 = a.double ? 2 : 1; // 2回目の反撃の前に、自分は何回攻撃しているか
  const worst = (may(1) ? d.dmg : 0) + (d.double && may(mine2) ? d.dmg : 0);
  if (worst < att.hp) return 'none';
  if (d.hit >= 100) {
    if (d.dmg >= att.hp && sure(1)) return 'sure';
    if (d.double && d.dmg * 2 >= att.hp && sure(1) && sure(mine2) && !link) return 'sure';
  }
  return 'risk';
}
