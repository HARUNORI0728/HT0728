// 練習（フリー戦）：章間のキャンプから何度でも選べる小さな戦闘。本編の進行・クリア記録・実績には関わらない。
// 地図はクリア済みの章のものをそのまま使い（描いた地図もそのまま出る）、敵だけを新しく置く。
// 敵の Lv は出撃した仲間の平均（実効Lv）に合わせて main.ts が決め直す（ここの lv は仮。off がその差）。
// 勝利：全滅させるか、turns ターン持ちこたえる。会話・増援・宝箱・副目標はなし。
import type { Chapter, EnemyAI, EnemyDef, Stats, Tile } from '../data';
import { ch01 } from './ch01';
import { ch03 } from './ch03';
import { ch08 } from './ch08';
import { PERSONALS, type PersonalDef } from './personal';

/** 練習の章の番号（State.chapter）。80 から。本編（0〜9）・テスト用（90・91）と重ならない。 */
export const PRACTICE_BASE = 80;
/** 1回の章間で戦える練習の回数（勝った回数で数える。負け・撤退は数えない）。 */
export const PRACTICE_LIMIT = 2;
/** 練習で得る経験値の割合（本編の半分）。 */
export const PRACTICE_EXP = 0.5;
/** 練習で勝ったときの銀（少額）：クリアした章の数に応じて少し増える。 */
export const practiceGold = (cleared: number) => 40 + cleared * 10;

/** 練習の敵1体：lv は main.ts が「平均 + off」に置き換える。st は Lv に応じた固定の能力（岩人形）。 */
export interface PracticeFoe { def: EnemyDef; off: number; st?: (lv: number) => Stats; steel?: string }
export interface PracticeDef {
  /** State.chapter に入る番号（PRACTICE_BASE + i）。 */
  index: number;
  name: string; desc: string;
  /** 地図を借りる本編の章（1〜10）。この章をクリアしていれば選べる。 */
  from: number;
  foes: PracticeFoe[];
  chapter: Chapter;
}

const foe = (cls: string, wp: string, x: number, y: number, ai: EnemyAI, off = -2, extra: Partial<EnemyDef> = {}, steel?: string): PracticeFoe =>
  ({ def: { cls, lv: 1, x, y, wps: [wp], ai, ...extra }, off, ...(steel ? { steel } : {}) });
const golemSt = (lv: number): Stats => ({ hp: 30 + lv, str: 12 + Math.floor(lv / 6), mag: 0, skl: 5, spd: 3, lck: 1, def: 10 + Math.floor(lv / 6), res: 3 });

function make(i: number, name: string, desc: string, src: Chapter, from: number, slots: Tile[], foes: PracticeFoe[], turns: number, blue: string): PracticeDef {
  const chapter: Chapter = {
    title: `練習　${name}`, map: src.map, players: [],
    slots: slots.map(([x, y]) => ({ x, y })), sortie: slots.length,
    enemies: foes.map(f => f.def),
    win: { type: 'survive', turns },
    intro: src.intro, outro: src.outro,
    bgm: { blue },
  };
  return { index: PRACTICE_BASE + i, name, desc, from, foes, chapter };
}

export const PRACTICES: PracticeDef[] = [
  make(0, '野盗の追い払い', '第1章の難民キャンプ。城壁の北と川向こうから来る野盗を追い払う。', ch01, 1,
    [[4, 8], [3, 9], [6, 8], [7, 9], [5, 10], [2, 8]],
    [
      foe('fighter', 'ironAxe', 6, 5, 'charge', -2, {}, 'steelAxe'),
      foe('soldier', 'ironLance', 3, 3, 'charge', -2, {}, 'steelLance'),
      foe('archer', 'ironBow', 7, 1, 'hold', -2, { aiFrom: { turn: 3, ai: 'charge' } }, 'steelBow'),
      foe('fighter', 'ironAxe', 12, 8, 'charge', -2, {}, 'steelAxe'),
      foe('soldier', 'ironLance', 13, 9, 'charge', -2, {}, 'steelLance'),
      foe('myrmidon', 'ironSword', 5, 2, 'hold', -1, { aiFrom: { turn: 2, ai: 'charge' } }, 'steelSword'),
      foe('archer', 'ironBow', 14, 5, 'charge', -2, {}, 'steelBow'),
    ], 7, 'map_dawn'),
  make(1, '森の魔物退治', '第3章の川辺の森。狼と怪鳥、窪地の岩人形を退治する。', ch03, 3,
    [[2, 7], [3, 6], [3, 8], [1, 6], [1, 8], [4, 7]],
    [
      foe('wolf', 'wolfFang', 11, 4, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 11, 12, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 10, 2, 'hold', -2, { prefix: '', aiFrom: { turn: 2, ai: 'charge' } }),
      foe('bird', 'birdTalon', 16, 3, 'charge', -2, { prefix: '' }),
      foe('bird', 'birdTalon', 17, 9, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 13, 8, 'hold', -1, { prefix: '', aiFrom: { turn: 3, ai: 'charge' } }),
      { ...foe('golem', 'golemFist', 16, 2, 'hold', -1, { prefix: '' }), st: golemSt },
    ], 8, 'map_dawn'),
  make(2, '迷宮の残滓狩り', '第8章の迷宮。坑道に残った魔物と残滓の影を狩る。崩落は起きない。', ch08, 8,
    [[12, 13], [11, 13], [13, 13], [10, 12], [12, 12], [13, 12]],
    [
      foe('wolf', 'wolfFang', 6, 12, 'charge', -2, { prefix: '迷宮の' }),
      foe('shade', 'shadeBolt', 3, 11, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 2, 8, 'charge', -2, { prefix: '迷宮の' }),
      { ...foe('golem', 'golemFist', 1, 6, 'hold', -1, { prefix: '迷宮の' }), st: golemSt },
      foe('wolf', 'wolfFang', 17, 9, 'charge', -2, { prefix: '迷宮の' }),
      foe('shade', 'shadeBolt', 19, 8, 'charge', -2, { prefix: '' }),
      { ...foe('golem', 'golemFist', 20, 9, 'hold', -1, { prefix: '迷宮の' }), st: golemSt },
    ], 8, 'map_final'),
];

/** 練習の章（State.chapter の番号から）。練習でなければ undefined。 */
/**
 * 練習の章（State.chapter の番号から）。仲間の章（personal.ts。PersonalDef は who を持つ）も含む：どちらも本編の進行に関わらない戦闘で、
 * main.ts の練習の扱い（経験値半分・離脱なし・撤退できる・借りた地図）をそのまま使う。練習でなければ undefined。
 */
export const practiceAt = (index: number): PracticeDef | PersonalDef | undefined => PRACTICES.find(p => p.index === index) ?? PERSONALS.find(p => p.index === index);
/** 仲間の章なら、その定義。 */
export const personalOf = (index: number): PersonalDef | undefined => { const p = practiceAt(index); return p && 'who' in p ? p : undefined; };
export const isPractice = (index: number) => !!practiceAt(index);
/** いま選べる練習（その地図の章をクリア済み）。 */
export const practicesFor = (cleared: number) => PRACTICES.filter(p => cleared >= p.from);

/**
 * 出撃した仲間の平均（実効Lv）から、敵の定義を作り直す。Lv = 平均 + off（最低1）。
 * 鉄の武器の敵は Lv 10 から鋼に持ち替える。
 */
export function scaledFoes(p: PracticeDef, avgLv: number): EnemyDef[] {
  return p.foes.map(f => {
    const lv = Math.max(1, Math.round(avgLv) + f.off);
    return { ...f.def, lv, wps: f.steel && lv >= 10 ? [f.steel] : [...f.def.wps], ...(f.st ? { st: f.st(lv) } : {}) };
  });
}
