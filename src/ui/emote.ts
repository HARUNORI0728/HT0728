// 会話の演出：立ち絵の動き・効果音・画面の演出（design/script-*.md の台詞の4つ目の欄）。
// 名前の一覧はここが正本。tools/build-script.mjs はこのファイルの3つの表を読んで、台本の名前を確かめる。
// 演出は待たない（タップ送りを止めない）。__fast（自動テスト）では何もしない。
import { audio } from '../audio/engine';
import type { Sfx } from '../audio/sfx';
import type { LineFx } from '../data';

/** 立ち絵の動き（話者の立ち絵に掛かる）。値 = CSS の .mo-<値>。 */
export const EMOTE_MOTIONS = {
  '跳ねる': 'hop', // 喜び・驚き：上にぴょんと2回
  '震える': 'shake', // 怒り・恐怖：小刻みに左右
  'うなずく': 'nod', // 小さく下に1回
  '沈む': 'sink', // 悲しみ・落胆：ゆっくり下がり、その台詞のあいだ戻らない
  'のけぞる': 'recoil', // 驚き：一瞬うしろへ
  '寄る': 'lean', // 前へ一歩（近づく・迫る）
  '引く': 'back', // 後ずさり（照れ・怯え）
  '揺れる': 'sway', // 照れ・もじもじ：ゆっくり左右
} as const;
/** 効果音（src/audio/sfx.ts の合成音）。 */
export const EMOTE_SOUNDS = {
  '驚き': 'emoSurprise',
  'はてな': 'emoQuestion',
  '怒り': 'emoAnger',
  '落胆': 'emoDown',
  'ときめき': 'emoHeart',
  'きらっ': 'emoSparkle',
  'ひらめき': 'emoIdea',
  '焦り': 'emoSweat',
  'ずっこけ': 'emoTumble',
  '衝撃': 'emoImpact',
  '重圧': 'emoDread',
  '扉': 'fxDoor',
  '足音': 'fxSteps',
  '抜刀': 'fxDraw',
  '鐘': 'fxBell',
  '風': 'fxWind',
} as const;
/** 画面の演出。値 = CSS の #dlg.sc-<値>（揺れ）/ #dlgFx.sc-<値>（光・暗転）。 */
export const EMOTE_SCREENS = {
  '画面揺れ': 'quake', // 衝撃：画面ごと短く揺れる
  '閃光': 'flash', // ひらめき・衝撃：白く一瞬光る
  '暗転': 'dark', // 間：暗くなって戻る
} as const;
export type Motion = (typeof EMOTE_MOTIONS)[keyof typeof EMOTE_MOTIONS];
export type EmoteSound = (typeof EMOTE_SOUNDS)[keyof typeof EMOTE_SOUNDS];
export type Screen = (typeof EMOTE_SCREENS)[keyof typeof EMOTE_SCREENS];
const MOTIONS = Object.values(EMOTE_MOTIONS) as string[];
// 自動の控えめな動き（表情が切り替わった瞬間だけ）。
const AUTO: Record<string, string> = { smile: 'hop-s', angry: 'shake-s', sad: 'sink-s', dere: 'sway' };

// 「演出 ふつう／控えめ」（端末に保存）。控えめ = 自動の動きなし、画面の揺れ・光を弱く。
const CALM_KEY = 'fittoa-emote';
let calm = false;
try { calm = localStorage.getItem(CALM_KEY) === 'calm'; } catch { /* storage unavailable */ }
export const emoteCalm = () => calm;
export function setEmoteCalm(v: boolean) {
  calm = v;
  try { localStorage.setItem(CALM_KEY, v ? 'calm' : 'normal'); } catch { /* lasts for this visit */ }
}
/** 速度「はやい」のとき true を返す関数（main.ts が渡す）。動きを速回しにする。 */
let speedFast = () => false;
export const setEmoteSpeed = (f: () => boolean) => { speedFast = f; };
/** 速度「はやい」か（台詞の音も速める）。 */
export const emoteQuick = () => speedFast();

/** テスト用：出した演出の記録（auto = 自動の動き）。 */
export const emoteLog: { who: string; mo?: string; se?: string; sc?: string; auto?: boolean }[] = [];
const fast = () => !!(window as any).__fast;

const rate = (el: HTMLElement) => {
  if (!speedFast()) return;
  for (const a of el.getAnimations()) a.playbackRate = 1.6;
};

/** 立ち絵（.dlgSlot の中の img）の動きを止める（次の台詞の前）。沈んだ絵はゆっくり戻る。 */
export function clearMotion(img: HTMLElement) {
  const rise = img.classList.contains('mo-sink') ? 'mo-rise' : img.classList.contains('mo-sink-s') ? 'mo-rise-s' : '';
  for (const c of [...img.classList]) if (c.startsWith('mo-')) img.classList.remove(c);
  if (rise && !fast()) { void img.offsetWidth; img.classList.add(rise); }
}
/** 立ち絵に動きを掛ける。auto = 表情の切り替わりによる控えめな動き。 */
function move(img: HTMLElement, name: string) {
  for (const c of [...img.classList]) if (c.startsWith('mo-')) img.classList.remove(c);
  void img.offsetWidth; // 同じ動きの続けざまでも、最初から
  img.classList.add(`mo-${name}`);
  rate(img);
}

/** 画面の演出。 */
function screen(name: string) {
  const d = document.getElementById('dlg')!, fx = document.getElementById('dlgFx');
  const el = name === 'quake' ? d : fx;
  if (!el) return;
  el.classList.remove('sc-quake', 'sc-flash', 'sc-dark');
  void el.offsetWidth;
  el.classList.add(`sc-${name}`);
  el.classList.toggle('calm', calm);
  el.addEventListener('animationend', () => el.classList.remove(`sc-${name}`), { once: true });
  rate(el);
}

/**
 * 1行ぶんの演出を出す。img = 話者の立ち絵（なければ null：動きは出さない）。
 * faceChanged = 同じ話者の表情がこの行で変わった（指定がなければ、控えめな自動の動き）。
 */
export function emote(fx: LineFx | undefined, who: string, img: HTMLElement | null, face: string | undefined, faceChanged: boolean) {
  if (fast()) return;
  const mo = fx?.mo;
  if (img) {
    if (mo && MOTIONS.includes(mo)) move(img, mo);
    else if (!mo && faceChanged && !calm && face && AUTO[face]) { move(img, AUTO[face]); emoteLog.push({ who, mo: AUTO[face], auto: true }); }
  }
  if (fx?.se) audio.sfx(fx.se as Sfx);
  if (fx?.sc) screen(fx.sc);
  if (fx) emoteLog.push({ who, mo: img ? mo : undefined, se: fx.se, sc: fx.sc });
}
