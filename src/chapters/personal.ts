// 仲間の章（個別の小さな章）：ルーデウスとの支援が A 以上になった仲間ごとに1つ、キャンプの「練習・仲間の章」から遊べる。
// 仕組みは練習（practice.ts）と同じ：地図は本編の章のものを借りて敵だけ新しく置き、敵の Lv は出撃した仲間の平均に合わせる。
// 負けても失うものはなく、章の進行・クリア記録・合計ターンには関わらない。違うのは次の点：
// - その仲間とルーデウスが必ず出撃する（players）。出撃は4人まで。
// - 開幕・終幕の会話がある（design/script-personal.md → personal.<id>.intro / .outro）。
// - 初めて勝ったときだけ、その仲間専用の品（WEAPONS の only 付き、または ACCESSORIES）と絆+10。経験値も本編の半分を持ち帰る。
//   2回目以降は報酬なし（経験値も持ち帰らない）。何度でも遊べ、練習の回数（PRACTICE_LIMIT）は使わない。
import type { Chapter, EnemyAI, EnemyDef, Stats, Tile, WinCond, LoseCond } from '../data';
import type { PracticeDef, PracticeFoe } from './practice';
import { ch01 } from './ch01';
import { ch02 } from './ch02';
import { ch03 } from './ch03';
import { ch04 } from './ch04';
import { ch05 } from './ch05';
import { ch06 } from './ch06';
import { ch07 } from './ch07';
import { ch09 } from './ch09';

/** 仲間の章の番号（State.chapter）。70 から。練習（80〜）・テスト用（90・91）と重ならない。 */
export const PERSONAL_BASE = 70;
/** 解放に要るルーデウスとの支援ランク（3 = A）。 */
export const PERSONAL_RANK = 3;
/** 初めて勝ったときの絆。 */
export const PERSONAL_BOND = 10;

/** 報酬：weapon = WEAPONS の id（本人専用）、acc = ACCESSORIES の id。 */
export interface PersonalReward { weapon?: string; acc?: string }
export interface PersonalDef extends PracticeDef { who: string; reward: PersonalReward }

const foe = (cls: string, wp: string, x: number, y: number, ai: EnemyAI, off = -2, extra: Partial<EnemyDef> = {}, steel?: string): PracticeFoe =>
  ({ def: { cls, lv: 1, x, y, wps: [wp], ai, ...extra }, off, ...(steel ? { steel } : {}) });
const golemSt = (lv: number): Stats => ({ hp: 30 + lv, str: 12 + Math.floor(lv / 6), mag: 0, skl: 5, spd: 3, lck: 1, def: 10 + Math.floor(lv / 6), res: 3 });

interface Spec {
  who: string; name: string; desc: string; src: Chapter; from: number;
  /** [仲間, ルーデウス] の位置と、残り枠の位置。 */
  lead: Tile; rudeus: Tile; slots: Tile[];
  foes: PracticeFoe[]; win: WinCond; lose?: LoseCond; blue: string; reward: PersonalReward;
  landmarks?: { tile: Tile; label: string }[];
}
function make(i: number, o: Spec): PersonalDef {
  const chapter: Chapter = {
    title: `仲間の章　${o.name}`, map: o.src.map,
    players: [{ id: o.who, x: o.lead[0], y: o.lead[1] }, { id: 'rudeus', x: o.rudeus[0], y: o.rudeus[1] }],
    slots: o.slots.map(([x, y]) => ({ x, y })), sortie: 2 + o.slots.length,
    enemies: o.foes.map(f => f.def),
    win: o.win, ...(o.lose ? { lose: o.lose } : {}),
    ...(o.landmarks ? { landmarks: o.landmarks } : {}),
    intro: `personal.${o.who}.intro` as Chapter['intro'], outro: `personal.${o.who}.outro` as Chapter['outro'],
    bgm: { blue: o.blue },
  };
  return { index: PERSONAL_BASE + i, name: o.name, desc: o.desc, from: o.from, foes: o.foes, chapter, who: o.who, reward: o.reward };
}

export const PERSONALS: PersonalDef[] = [
  make(0, {
    who: 'eris', name: '剣の試練', desc: 'ギレーヌの課した試練。第1章の難民キャンプに居ついた道場破りの剣士たちを、ルーデウスと二人で斬り伏せる。',
    src: ch01, from: 1, lead: [6, 8], rudeus: [4, 8], slots: [[3, 9], [7, 9]],
    foes: [
      foe('myrmidon', 'ironSword', 5, 2, 'charge', -2, { prefix: '道場破りの' }, 'steelSword'),
      foe('myrmidon', 'ironSword', 2, 3, 'hold', -2, { prefix: '道場破りの', aiFrom: { turn: 2, ai: 'charge' } }, 'steelSword'),
      foe('mercenary', 'ironSword', 6, 5, 'charge', -2, { prefix: '道場破りの' }, 'steelSword'),
      foe('fighter', 'ironAxe', 12, 8, 'charge', -2, { prefix: '道場破りの' }, 'steelAxe'),
      foe('archer', 'ironBow', 13, 9, 'hold', -2, { prefix: '道場破りの', aiFrom: { turn: 3, ai: 'charge' } }, 'steelBow'),
      foe('myrmidon', 'ironSword', 11, 5, 'charge', -2, { prefix: '道場破りの' }, 'steelSword'),
      foe('mercenary', 'steelSword', 14, 5, 'hold', 0, { prefix: '師範代の', aiFrom: { turn: 3, ai: 'charge' } }),
    ],
    win: { type: 'rout' }, blue: 'map_dawn', reward: { weapon: 'redSheath' },
  }),
  make(1, {
    who: 'roxy', name: '魔術の課題', desc: 'ロキシーの課題。第2章の畑の草地で、野良の狼と、ロキシーが作った岩人形を倒す。',
    src: ch02, from: 2, lead: [2, 8], rudeus: [1, 7], slots: [[1, 6], [0, 8]],
    foes: [
      { ...foe('golem', 'golemFist', 9, 6, 'hold', -2, { prefix: '課題の', aiFrom: { turn: 2, ai: 'charge' } }), st: golemSt },
      { ...foe('golem', 'golemFist', 9, 8, 'hold', -2, { prefix: '課題の', aiFrom: { turn: 2, ai: 'charge' } }), st: golemSt },
      { ...foe('golem', 'golemFist', 14, 9, 'hold', -1, { prefix: '課題の' }), st: golemSt },
      foe('wolf', 'wolfFang', 12, 2, 'charge', -2, { prefix: '野良の' }),
      foe('wolf', 'wolfFang', 11, 11, 'charge', -2, { prefix: '野良の' }),
      foe('wolf', 'wolfFang', 13, 12, 'charge', -2, { prefix: '野良の' }),
    ],
    win: { type: 'rout' }, blue: 'map_dawn', reward: { weapon: 'blueTide' },
  }),
  make(2, {
    who: 'sylphiette', name: '風の祠', desc: '第3章の川辺の森。風が止まった祠のまわりに集まった魔物と、祠の影に溜まった残滓を払う。',
    src: ch03, from: 3, lead: [3, 6], rudeus: [2, 7], slots: [[3, 8], [1, 6]],
    foes: [
      foe('bird', 'birdTalon', 11, 3, 'charge', -2, { prefix: '' }),
      foe('bird', 'birdTalon', 16, 9, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 10, 5, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 10, 9, 'charge', -2, { prefix: '' }),
      foe('wolf', 'wolfFang', 15, 11, 'hold', -2, { prefix: '', aiFrom: { turn: 3, ai: 'charge' } }),
      foe('shade', 'shadeBolt', 12, 7, 'hold', -1, { prefix: '祠の' }),
      foe('shade', 'shadeBolt', 13, 8, 'hold', -1, { prefix: '祠の' }),
    ],
    win: { type: 'rout' }, blue: 'map_dawn', reward: { acc: 'windEarring' },
  }),
  make(3, {
    who: 'ariel', name: '刺客の夜', desc: '第4章の町。王女の首を狙う刺客を、夜明けまで（6ターン）退け続ける。全員倒しても勝ち。',
    src: ch04, from: 4, lead: [16, 9], rudeus: [15, 10], slots: [[17, 10], [13, 10]],
    foes: [
      foe('myrmidon', 'ironSword', 4, 7, 'charge', -2, { prefix: '刺客の' }, 'steelSword'),
      foe('myrmidon', 'ironSword', 8, 3, 'charge', -2, { prefix: '刺客の' }, 'steelSword'),
      foe('archer', 'ironBow', 10, 2, 'charge', -2, { prefix: '刺客の' }, 'steelBow'),
      foe('myrmidon', 'rapier', 17, 3, 'charge', -1, { prefix: '刺客の' }),
      foe('mage', 'fire', 2, 10, 'charge', -2, { prefix: '刺客の' }),
      foe('archer', 'ironBow', 19, 5, 'hold', -2, { prefix: '刺客の', aiFrom: { turn: 2, ai: 'charge' } }, 'steelBow'),
      foe('myrmidon', 'ironSword', 9, 12, 'charge', -2, { prefix: '刺客の' }, 'steelSword'),
    ],
    win: { type: 'survive', turns: 6 }, blue: 'map_resolve', reward: { weapon: 'royalRapier' },
  }),
  make(4, {
    who: 'sara', name: '元の仲間の救出', desc: '第5章の森と川。人さらいの天幕（南西の金の枠）までサラがたどり着き、捕まった元の仲間を助け出す。',
    src: ch05, from: 5, lead: [12, 2], rudeus: [12, 1], slots: [[11, 1], [13, 1]],
    foes: [
      foe('soldier', 'ironLance', 4, 11, 'hold', -2, { prefix: '人さらいの' }, 'steelLance'),
      foe('archer', 'ironBow', 5, 12, 'hold', -2, { prefix: '人さらいの' }, 'steelBow'),
      foe('fighter', 'ironAxe', 2, 13, 'guard', -1, { prefix: '人さらいの' }, 'steelAxe'),
      foe('myrmidon', 'ironSword', 9, 9, 'charge', -2, { prefix: '人さらいの' }, 'steelSword'),
      foe('archer', 'ironBow', 13, 12, 'hold', -2, { prefix: '人さらいの' }, 'steelBow'),
      foe('fighter', 'ironAxe', 10, 6, 'charge', -2, { prefix: '人さらいの' }, 'steelAxe'),
      foe('soldier', 'ironLance', 1, 11, 'hold', -2, { prefix: '人さらいの' }, 'steelLance'),
    ],
    win: { type: 'seize', tiles: [[3, 13]], by: 'sara' }, lose: { units: ['rudeus', 'sara'] }, blue: 'map_resolve', reward: { weapon: 'hunterBow' },
  }),
  make(5, {
    who: 'zanoba', name: '人形泥棒', desc: '第6章の町。ルーデウスの作った剣士の像を盗んだ連中を、東のねぐらまで追いかけて全員とっちめる。',
    src: ch06, from: 6, lead: [9, 8], rudeus: [8, 8], slots: [[7, 7], [9, 10]],
    foes: [
      foe('fighter', 'ironAxe', 15, 5, 'charge', -2, { prefix: '人形泥棒の' }, 'steelAxe'),
      foe('archer', 'ironBow', 19, 3, 'hold', -2, { prefix: '人形泥棒の' }, 'steelBow'),
      foe('myrmidon', 'ironSword', 20, 9, 'charge', -2, { prefix: '人形泥棒の' }, 'steelSword'),
      foe('fighter', 'ironAxe', 19, 11, 'hold', -2, { prefix: '人形泥棒の', aiFrom: { turn: 2, ai: 'charge' } }, 'steelAxe'),
      foe('archer', 'ironBow', 21, 7, 'hold', -2, { prefix: '人形泥棒の' }, 'steelBow'),
      foe('soldier', 'ironLance', 18, 13, 'charge', -2, { prefix: '人形泥棒の' }, 'steelLance'),
      foe('mercenary', 'steelSword', 19, 1, 'hold', 0, { prefix: '盗賊の頭目の', aiFrom: { turn: 4, ai: 'charge' } }),
    ],
    win: { type: 'rout' }, blue: 'map_resolve', reward: { weapon: 'giantAxe' },
  }),
  make(6, {
    who: 'pursena', name: '森の主の残党', desc: '第7章の森の村。頭を失って人里を襲うようになった森の主の群れを、森の掟で終わらせる。',
    src: ch07, from: 7, lead: [2, 6], rudeus: [1, 7], slots: [[2, 8], [0, 7]],
    foes: [
      foe('bear', 'bearClaw', 17, 2, 'hold', -1, { prefix: '森の主の', aiFrom: { turn: 3, ai: 'charge' } }),
      foe('wolf', 'wolfFang', 12, 1, 'charge', -2, { prefix: '群れの' }),
      foe('wolf', 'wolfFang', 16, 8, 'charge', -2, { prefix: '群れの' }),
      foe('wolf', 'wolfFang', 9, 13, 'charge', -2, { prefix: '群れの' }),
      foe('bear', 'bearClaw', 14, 13, 'hold', -2, { prefix: '群れの', aiFrom: { turn: 2, ai: 'charge' } }),
      foe('wolf', 'wolfFang', 17, 5, 'charge', -2, { prefix: '群れの' }),
      foe('bird', 'birdTalon', 10, 3, 'charge', -2, { prefix: '' }),
    ],
    win: { type: 'rout' }, blue: 'map_resolve', reward: { acc: 'lordFang' },
  }),
  make(7, {
    who: 'linia', name: '荷馬車の護衛', desc: '第9章のロアの城壁の南。リニア商会の荷馬車（赤の枠）を、迎えが来るまで6ターン野盗から守る。',
    src: ch09, from: 9, lead: [11, 14], rudeus: [13, 14], slots: [[12, 13], [12, 15]],
    foes: [
      foe('soldier', 'ironLance', 7, 8, 'charge', -2, {}, 'steelLance'),
      foe('cavalier', 'ironLance', 16, 8, 'charge', -2, {}, 'steelLance'),
      foe('fighter', 'ironAxe', 3, 10, 'charge', -2, {}, 'steelAxe'),
      foe('archer', 'ironBow', 9, 9, 'charge', -2, {}, 'steelBow'),
      foe('myrmidon', 'ironSword', 20, 9, 'charge', -2, {}, 'steelSword'),
      foe('fighter', 'ironAxe', 0, 11, 'charge', -2, {}, 'steelAxe'),
      foe('cavalier', 'ironLance', 21, 10, 'hold', -1, { aiFrom: { turn: 2, ai: 'charge' } }, 'steelLance'),
    ],
    win: { type: 'defend', turns: 6 }, lose: { units: ['rudeus'], tile: [12, 14] },
    landmarks: [{ tile: [12, 14], label: '荷馬車' }],
    blue: 'crisis', reward: { acc: 'luckBell' },
  }),
];

export const personalAt = (index: number): PersonalDef | undefined => PERSONALS.find(p => p.index === index);
