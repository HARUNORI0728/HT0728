// 声の代わりの台詞音（「ぽぽぽ」）。会話の台詞が出たとき、話者ごとに高さ・音色・速さの違う短い合成音を鳴らす。
// 文字は一度に出るので、台詞の長さに合わせて数音〜十数音だけ鳴らす（2文字に1音に間引き、句読点で少し間を空ける）。
// 地の文・心の声（全体が（　）の台詞）は鳴らさない。音量は効果音の音量・消音に従い、さらに控えめに絞る。
// 話者の表は「人物ID → 声」。表にない脇役は既定の声（敵らしい名前なら低め）。

/** 一人ぶんの声。 */
export interface BabbleVoice {
  /** 基準の高さ（Hz）。 */
  base: number;
  /** 1秒あたりの音の数（はきはき＝多い、ゆっくり＝少ない）。 */
  rate: number;
  /** 音色。 */
  wave: OscillatorType;
  /** 音の高さの揺れ幅（半音）。大仰な人ほど大きい。 */
  spread: number;
  /** 一音の長さ（秒）。 */
  len: number;
  /** 明るさ（ローパスの周波数、Hz）。 */
  tone: number;
  /** 音量の倍率（1 = 標準）。 */
  vol?: number;
  /** 一音ごとに少し下がる（落ち着き・威厳）＝負、上がる（はずむ）＝正。セント。 */
  bend?: number;
}

const V = (base: number, rate: number, wave: OscillatorType, spread: number, len: number, tone: number, vol = 1, bend = 0): BabbleVoice =>
  ({ base, rate, wave, spread, len, tone, vol, bend });

/** 話者ごとの声（主要な仲間・敵・脇役）。 */
export const BABBLE_VOICES: Record<string, BabbleVoice> = {
  // ---- 仲間 ----
  rudeus: V(330, 13, 'triangle', 2, 0.05, 2200), // ふつうの高さ・ていねい
  eris: V(560, 17, 'square', 3, 0.04, 1900, 0.75, 40), // 高め・はきはき
  ruijerd: V(185, 9, 'sine', 1, 0.07, 1400, 1.1, -20), // 低く静か
  ghislaine: V(235, 10, 'triangle', 1.5, 0.055, 1600, 1, -10), // 低め・短く
  paul: V(265, 14, 'sawtooth', 2.5, 0.045, 1500, 0.65), // 気さく・早口
  roxy: V(470, 12, 'sine', 1.5, 0.055, 2400), // 高め・落ち着き
  elinalise: V(420, 10, 'sine', 2.5, 0.07, 2300, 1, 30), // 艶っぽく・ゆったり
  sylphiette: V(500, 13, 'triangle', 2, 0.05, 2400), // やわらかい高め
  luke: V(300, 13, 'triangle', 2, 0.05, 2000), // 軽い
  ariel: V(430, 10, 'sine', 1.5, 0.065, 2300, 1, -10), // 品よくゆっくり
  sara: V(450, 15, 'triangle', 2.5, 0.045, 2100, 1, 20), // ぶっきらぼう・速め
  zanoba: V(190, 11, 'sawtooth', 5, 0.06, 1300, 0.7, 30), // 低めで大仰（揺れ幅が大きい）
  cliff: V(380, 15, 'square', 2.5, 0.045, 1800, 0.7, 30), // 早口・自信家
  linia: V(570, 17, 'triangle', 3.5, 0.04, 2500, 1, 40), // 高く元気
  pursena: V(480, 8, 'sine', 1, 0.07, 2000, 1, -30), // のんびり
  isolde: V(400, 12, 'triangle', 1.5, 0.05, 2100), // 凛と
  perugius: V(215, 8, 'triangle', 1.5, 0.075, 1500, 1, -25), // 低く尊大
  orsted: V(135, 6, 'sine', 1, 0.09, 1100, 1.2, -30), // とても低くゆっくり
  lotta: V(540, 14, 'sine', 2, 0.05, 2500), // 明るい高め
  nanahoshi: V(440, 12, 'sine', 1, 0.05, 2200, 1, -10), // 淡々と
  // ---- 脇役 ----
  toto: V(700, 16, 'triangle', 3, 0.04, 2600, 0.9, 40), // 子ども：高い
  beastkid: V(680, 15, 'triangle', 3, 0.04, 2600, 0.9, 30),
  hanna: V(360, 14, 'triangle', 2, 0.05, 1900), // 世話焼き
  belt: V(210, 10, 'triangle', 1.5, 0.06, 1500), // 年配の男
  refugee_m: V(250, 11, 'triangle', 1.5, 0.055, 1700),
  refugee_f: V(420, 12, 'sine', 1.5, 0.055, 2200),
  adventurer: V(280, 13, 'triangle', 2, 0.05, 1800),
  surveyor: V(300, 10, 'square', 1, 0.05, 1500, 0.6), // 事務的
  envoy: V(290, 12, 'triangle', 1.5, 0.05, 1700),
  // ---- 敵 ----
  gaz: V(175, 12, 'sawtooth', 3, 0.05, 1200, 0.65), // 野盗頭：がなる
  dolgan: V(165, 10, 'sawtooth', 2, 0.06, 1200, 0.65), // 傭兵隊長：重い
  auber: V(300, 14, 'triangle', 3, 0.045, 1900, 1, 30), // 刺客：軽口
  gall: V(200, 11, 'sawtooth', 2.5, 0.055, 1300, 0.65),
  darius: V(240, 9, 'square', 2, 0.06, 1400, 0.6, -15), // 上級貴族：ねっとり
  mercboss: V(330, 13, 'triangle', 2, 0.05, 1800),
  barak: V(185, 11, 'sawtooth', 2.5, 0.055, 1250, 0.65),
  apostle: V(250, 8, 'sine', 0.8, 0.07, 1500, 1, -20), // 抑揚のない声
  bandit: V(200, 12, 'sawtooth', 2.5, 0.05, 1300, 0.6),
  soldier: V(215, 12, 'square', 2, 0.05, 1400, 0.55),
};
/** 表にない脇役。 */
export const DEFAULT_VOICE = V(320, 12, 'triangle', 2, 0.05, 1900);
/** 表にない敵（一般兵・私兵など）。 */
export const FOE_VOICE = V(210, 12, 'sawtooth', 2, 0.05, 1300, 0.6);

/** 話者の声（id = 人物ID。表に無ければ、敵なら低めの既定の声）。 */
export function voiceFor(id: string | null, foe: boolean): BabbleVoice {
  return (id && BABBLE_VOICES[id]) || (foe ? FOE_VOICE : DEFAULT_VOICE);
}

/** 台詞が声を出すか（地の文・心の声・無言の「……」は出さない）。 */
export function speaks(who: string | undefined, text: string): boolean {
  if (!who || who === '（地の文）') return false;
  const t = text.trim();
  if (/^（[\s\S]*）$/.test(t)) return false; // 心の声
  return /[^\s…―ー─、。！？!?「」『』（）・.,]/.test(t); // 「…………。」だけの台詞は無音
}

/** 一つの台詞の音の並び（時刻は秒、高さは半音、強さ 0..1）。fastPace = 速度「はやい」。 */
export interface BabbleNote { t: number; semi: number; vel: number }
const PAUSE = /[、。，．,.…―─]/, LOUD = /[！!]/, ASK = /[？?]/, SKIP = /[\s「」『』（）()・ー〜～]/;
export function babbleNotes(text: string, v: BabbleVoice, fastPace = false): BabbleNote[] {
  const step = 1 / (v.rate * (fastPace ? 1.35 : 1));
  const max = fastPace ? 7 : 12; // 長い台詞でも鳴らしすぎない
  const out: BabbleNote[] = [];
  let t = 0, k = 0, h = 7;
  const chars = [...text];
  for (let i = 0; i < chars.length && out.length < max; i++) {
    const c = chars[i];
    if (PAUSE.test(c)) { if (out.length) t += step * 1.4; continue; }
    if (SKIP.test(c) || LOUD.test(c) || ASK.test(c)) continue;
    if (k++ % 2) continue; // 2文字に1音
    h = (h * 31 + c.charCodeAt(0)) % 997;
    const semi = ((h % 100) / 100 * 2 - 1) * v.spread;
    out.push({ t, semi, vel: 0.8 + (h % 7) / 30 });
    t += step;
  }
  if (!out.length) return out;
  // 語尾：？なら上げ、！なら強く少し上げる
  const last = out[out.length - 1], tail = text.trim().slice(-2);
  if (ASK.test(tail)) last.semi = Math.abs(last.semi) + 4;
  else if (LOUD.test(tail)) { last.semi += 2; last.vel = 1; out[0].vel = 1; }
  return out;
}

/** 声を鳴らす（out = 効果音の系統）。止めるときは返り値の gain を絞る。 */
export function playBabble(ac: BaseAudioContext, out: AudioNode, notes: BabbleNote[], v: BabbleVoice, t0: number): GainNode {
  const bus = ac.createGain(); bus.gain.value = 1;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = v.tone; lp.Q.value = 0.6;
  bus.connect(lp); lp.connect(out);
  const peak = 0.05 * (v.vol ?? 1);
  notes.forEach((n, i) => {
    const t = t0 + n.t, o = ac.createOscillator(), e = ac.createGain();
    const f = v.base * Math.pow(2, n.semi / 12);
    o.type = v.wave; o.frequency.setValueAtTime(f, t);
    if (v.bend) o.detune.setValueAtTime(v.bend * Math.min(i, 6) / 6, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.94, t + v.len);
    o.connect(e); e.connect(bus);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(peak * n.vel, t + 0.006);
    e.gain.setTargetAtTime(0, t + v.len * 0.5, v.len / 3);
    o.start(t); o.stop(t + v.len * 2 + 0.05);
  });
  return bus;
}
