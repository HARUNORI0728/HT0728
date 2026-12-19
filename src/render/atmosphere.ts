// 戦闘の地図に重ねる天気と時間帯（src/chapters/atmosphere.ts の設定）。見た目だけ。
// 描くのは地図の座標（main.ts の render が -cam へ平行移動した中、ユニットの後・カーソルや数字の前）。
// スマホでも重くならないよう、粒は少なめ（雨 70・雪 46 まで）、暗さの層は 1/4 の解像度で作って引き伸ばす。
// level：full = ふつう、calm = 会話の演出「控えめ」（粒を半分・薄く）、still = 端末の「視覚効果を減らす」（粒を動かさず、色かぶりだけ）。
import { atmosphereAt, type Atmosphere } from '../chapters/atmosphere';
import { chapterDef } from '../data';
import { alive, stageOf, type State } from '../logic';
import { emoteCalm } from '../ui/emote';
import { T, canvas, type C2D } from './common';

export type AtmosLevel = 'full' | 'calm' | 'still';
export interface View { x: number; y: number; w: number; h: number }

let dark: HTMLCanvasElement | null = null;
const DS = 4; // 暗さの層の縮小率

/** 0..1 の決まった乱数（粒の位置）。 */
const hash = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/**
 * 天気・時間帯を重ねる。lights = 明かりの中心（地図の座標。夜・地下で自軍の周りだけ明るくする）。
 * 何も重ねない（晴れの昼）なら何もしない。
 */
export function drawAtmosphere(c: C2D, a: Atmosphere, v: View, lights: { x: number; y: number }[], now: number, level: AtmosLevel) {
  if (a.weather === 'clear' && a.time === 'day') return;
  const sec = now / 1000;
  c.save();
  // ---- 時間帯（色かぶり）----
  if (a.time === 'dusk') {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgb(255, 214, 178)'; c.fillRect(v.x, v.y, v.w, v.h);
    c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(v.x, v.y, v.x, v.y + v.h);
    g.addColorStop(0, 'rgba(255, 140, 60, 0.20)'); g.addColorStop(1, 'rgba(120, 40, 80, 0.10)');
    c.fillStyle = g; c.fillRect(v.x, v.y, v.w, v.h);
  } else if (a.time === 'dawn') {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = 'rgb(222, 222, 246)'; c.fillRect(v.x, v.y, v.w, v.h);
    c.globalCompositeOperation = 'screen';
    const g = c.createLinearGradient(v.x, v.y, v.x + v.w * 0.6, v.y + v.h);
    g.addColorStop(0, 'rgba(255, 214, 196, 0.30)'); g.addColorStop(0.55, 'rgba(255, 236, 214, 0.08)'); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = g; c.fillRect(v.x, v.y, v.w, v.h);
    c.globalCompositeOperation = 'source-over';
  } else if (a.time === 'night' || a.time === 'cave') {
    shadow(c, v, lights, a.time === 'night' ? [12, 20, 52, 0.56] : [8, 6, 14, 0.5], a.time === 'night' ? 2.3 : 2.6);
    if (a.time === 'night') { // 青い色かぶり
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = 'rgb(176, 192, 240)'; c.fillRect(v.x, v.y, v.w, v.h);
      c.globalCompositeOperation = 'source-over';
    }
  }
  // ---- 天気 ----
  const k = level === 'full' ? 1 : 0.5;
  if (a.weather === 'fog') fog(c, v, sec, level);
  else if (a.weather === 'rain') rain(c, v, sec, k, level === 'still');
  else if (a.weather === 'snow') snow(c, v, sec, k, level === 'still');
  c.restore();
}

/** 暗さの層：全体を暗くして、明かりの周りだけ抜く。 */
function shadow(c: C2D, v: View, lights: { x: number; y: number }[], [r, g, b, al]: number[], radiusTiles: number) {
  const w = Math.max(1, Math.ceil(v.w / DS)), h = Math.max(1, Math.ceil(v.h / DS));
  if (!dark || dark.width !== w || dark.height !== h) dark = canvas(w, h);
  const d = dark.getContext('2d')!;
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, w, h);
  d.fillStyle = `rgba(${r}, ${g}, ${b}, ${al})`; d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  const R = (T * radiusTiles) / DS;
  for (const p of lights) {
    const x = (p.x - v.x) / DS, y = (p.y - v.y) / DS;
    if (x < -R || y < -R || x > w + R || y > h + R) continue;
    const gr = d.createRadialGradient(x, y, R * 0.15, x, y, R);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr; d.fillRect(x - R, y - R, R * 2, R * 2);
  }
  c.imageSmoothingEnabled = true;
  c.drawImage(dark, 0, 0, w, h, v.x, v.y, w * DS, h * DS);
}

/** 霧：薄い白を一面に、ゆっくり流れる濃淡を2〜3枚。 */
function fog(c: C2D, v: View, sec: number, level: AtmosLevel) {
  c.fillStyle = `rgba(232, 236, 244, ${level === 'full' ? 0.10 : 0.07})`; c.fillRect(v.x, v.y, v.w, v.h);
  const n = level === 'full' ? 3 : 2, drift = level === 'still' ? 0 : sec;
  for (let i = 0; i < n; i++) {
    const R = T * (4 + i * 1.5);
    // 地図に貼りつけた位置からゆっくり流れる（画面の端で折り返す）
    const span = v.w + R * 2;
    const x = v.x - R + ((((hash(i, 1) * span + drift * (8 + i * 5)) % span) + span) % span);
    const y = v.y + v.h * (0.2 + 0.6 * hash(i, 2)) + Math.sin(drift * 0.2 + i) * T * 0.4;
    const g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(240, 244, 250, ${level === 'full' ? 0.16 : 0.1})`); g.addColorStop(1, 'rgba(240, 244, 250, 0)');
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
  }
}

/** 雨：斜めの細い線。画面に対して落ちる（地図を動かしても雨は画面に付いてくる）。 */
function rain(c: C2D, v: View, sec: number, k: number, still: boolean) {
  c.fillStyle = 'rgba(60, 70, 100, 0.10)'; c.fillRect(v.x, v.y, v.w, v.h);
  const n = Math.round(70 * k), len = T * 0.42, speed = T * 9;
  c.strokeStyle = `rgba(200, 214, 240, ${still ? 0.22 : 0.32})`; c.lineWidth = 1.6; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const fall = still ? 0 : (sec * speed * (0.8 + 0.4 * hash(i, 3))) % (v.h + len);
    const y = v.y + ((hash(i, 2) * (v.h + len) + fall) % (v.h + len)) - len;
    const x = v.x + hash(i, 1) * (v.w + T) - (y - v.y) * 0.18;
    c.moveTo(x, y); c.lineTo(x - len * 0.18, y + len);
  }
  c.stroke();
}

/** 雪：ゆっくり舞う丸い粒（左右に揺れながら落ちる）。 */
function snow(c: C2D, v: View, sec: number, k: number, still: boolean) {
  c.fillStyle = 'rgba(220, 228, 245, 0.07)'; c.fillRect(v.x, v.y, v.w, v.h);
  const n = Math.round(46 * k);
  c.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < n; i++) {
    const sp = T * (0.35 + 0.35 * hash(i, 3)), r = T * (0.03 + 0.035 * hash(i, 4));
    const fall = still ? 0 : sec * sp;
    const y = v.y + ((hash(i, 2) * (v.h + T) + fall) % (v.h + T)) - T * 0.5;
    const x = v.x + hash(i, 1) * v.w + (still ? 0 : Math.sin(sec * (0.6 + hash(i, 5)) + i) * T * 0.3);
    c.globalAlpha = 0.5 + 0.5 * hash(i, 6);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

// ---------- 戦闘の盤面から（main.ts の render が呼ぶ） ----------

const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
/** いまの弱め方：端末の「視覚効果を減らす」→ still、会話の演出「控えめ」→ calm。 */
export const atmosLevel = (): AtmosLevel => (reduced?.matches ? 'still' : emoteCalm() ? 'calm' : 'full');
/** この盤面の天気と時間帯（本編の章だけ。練習・開発用の章は晴れの昼）。 */
export function atmosphereOf(s: State): Atmosphere {
  const ch = chapterDef(s.chapter), story = s.chapter >= 0 && s.chapter < 10;
  return story ? atmosphereAt(s.chapter + 1, stageOf(s), s.turn, ch) : { weather: ch?.weather ?? 'clear', time: ch?.time ?? 'day' };
}
/** 盤面に天気と時間帯を重ねる（明かり = 自軍の位置。動いている途中は offs のずれを足す）。 */
export function drawBattleAtmosphere(c: C2D, s: State, v: View, now: number, offs: Map<number, { dx: number; dy: number }>) {
  const a = atmosphereOf(s);
  if (a.weather === 'clear' && a.time === 'day') return;
  const lights = alive(s, 'blue').map(u => { const o = offs.get(u.uid); return { x: u.x * T + T / 2 + (o?.dx ?? 0), y: u.y * T + T / 2 + (o?.dy ?? 0) }; });
  drawAtmosphere(c, a, v, lights, now, atmosLevel());
}
