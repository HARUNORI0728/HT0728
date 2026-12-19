// 予測の危険警告（counterRisk）・天気と時間帯の表（atmosphereAt）・台詞の音の並び（babbleNotes / speaks）・あらすじの表。
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export {counterRisk} from './src/ui/forecast-risk'; export {atmosphereAt, ATMOSPHERE} from './src/chapters/atmosphere';" +
      " export {babbleNotes, speaks, voiceFor, BABBLE_VOICES, DEFAULT_VOICE, FOE_VOICE} from './src/audio/babble'; export {RECAPS} from './src/ui/recap';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, format: 'esm', write: false,
});
const m = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const { RECAPS, counterRisk, atmosphereAt, babbleNotes, speaks, voiceFor, BABBLE_VOICES, DEFAULT_VOICE, FOE_VOICE } = m;

// ---- counterRisk ----
const me = (hp, extra = {}) => ({ hp, st: { hp: 30 }, ...extra });
const side = (dmg, hit, double = false) => ({ dmg, hit, double });
assert.equal(counterRisk(me(10), me(20), side(5, 80), null), 'none', '反撃なし');
assert.equal(counterRisk(me(10), me(20), side(5, 80), side(9, 70)), 'none', '反撃が当たっても残る');
assert.equal(counterRisk(me(10), me(20), side(5, 80), side(10, 70)), 'risk', '当たればちょうど倒れる');
assert.equal(counterRisk(me(10), me(20), side(5, 80), side(12, 100)), 'sure', '命中100%で確実');
assert.equal(counterRisk(me(10), me(20), side(5, 80), side(12, 0)), 'none', '命中0%');
// 自分の一撃で確実に倒せるなら反撃は来ない
assert.equal(counterRisk(me(10), me(8), side(9, 100), side(20, 100)), 'none', '先に倒す');
// 当たれば倒せるが外れうる → 危険（確実ではない）
assert.equal(counterRisk(me(10), me(8), side(9, 90), side(20, 100)), 'risk', '外せば反撃');
// 2回反撃：合わせて倒れる
assert.equal(counterRisk(me(10), me(30), side(3, 80), side(6, 70, true)), 'risk', '2回で倒れる');
assert.equal(counterRisk(me(10), me(30), side(3, 80), side(6, 100, true)), 'sure', '2回とも命中100%');
assert.equal(counterRisk(me(10), me(30), side(3, 80), side(6, 100, true), true), 'risk', '連携で先に倒しうる');
// 自分の追撃で倒せるなら2回目の反撃は来ないかもしれない（命中100%なら来ない）
assert.equal(counterRisk(me(10), me(10), side(5, 100, true), side(6, 100, true)), 'none', '追撃で倒す');
// 撃破不可の相手は HP 1 で止まり、必ず反撃してくる
assert.equal(counterRisk(me(10), me(5, { unkillable: true }), side(9, 100), side(10, 100)), 'sure', '撃破不可');
// 撤退する相手：一撃で撤退ラインを割れば反撃しない
assert.equal(counterRisk(me(10), me(20, { retreatAt: 0.5 }), side(8, 100), side(10, 100)), 'none', '撤退');

// ---- atmosphereAt ----
assert.deepEqual(atmosphereAt(1, 0, 1), { weather: 'clear', time: 'day' });
assert.deepEqual(atmosphereAt(9, 0, 1), { weather: 'snow', time: 'day' });
assert.deepEqual(atmosphereAt(10, 0, 3), { weather: 'clear', time: 'night' });
assert.deepEqual(atmosphereAt(10, 1, 7), { weather: 'clear', time: 'dawn' });
assert.deepEqual(atmosphereAt(8, 0, 1), { weather: 'clear', time: 'cave' });
assert.equal(atmosphereAt(6, 0, 6).time, 'day');
assert.equal(atmosphereAt(6, 0, 7).time, 'dusk');
assert.equal(atmosphereAt(7, 1, 5).time, 'dusk');
assert.deepEqual(atmosphereAt(9, 0, 1, { weather: 'rain' }), { weather: 'rain', time: 'day' }, '章データが優先');

// ---- babble ----
assert.equal(speaks('', 'あ'), false, '地の文');
assert.equal(speaks('（地の文）', 'あいう'), false);
assert.equal(speaks('ルーデウス', '（心の声だ）'), false, '心の声');
assert.equal(speaks('ギレーヌ', '…………。'), false, '無言');
assert.equal(speaks('エリス', 'ちょっと！'), true);
const long = babbleNotes('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめも', BABBLE_VOICES.eris);
assert.ok(long.length <= 12, '長い台詞でも12音まで');
assert.ok(babbleNotes('あいうえおかきくけこさしすせそたちつてと', BABBLE_VOICES.eris, true).length <= 7, 'はやいは7音まで');
assert.equal(babbleNotes('あいうえ', BABBLE_VOICES.eris).length, 2, '2文字に1音');
const ask = babbleNotes('ほんとうに？', BABBLE_VOICES.rudeus);
assert.ok(ask.at(-1).semi >= 4, '？で語尾が上がる');
for (let i = 1; i < long.length; i++) assert.ok(long[i].t > long[i - 1].t, '時刻は増える');
assert.ok(BABBLE_VOICES.eris.base > BABBLE_VOICES.rudeus.base && BABBLE_VOICES.orsted.base < BABBLE_VOICES.ruijerd.base, '高さの並び');
assert.ok(BABBLE_VOICES.orsted.rate < BABBLE_VOICES.eris.rate, 'オルステッドはゆっくり');
assert.ok(BABBLE_VOICES.toto.base > 600, 'トトは高い');
for (const id of ['rudeus', 'eris', 'ruijerd', 'ghislaine', 'paul', 'roxy', 'elinalise', 'sylphiette', 'luke', 'ariel', 'sara', 'zanoba', 'cliff', 'linia', 'pursena', 'isolde', 'perugius', 'orsted', 'lotta'])
  assert.ok(BABBLE_VOICES[id], `声の表に ${id}`);
assert.equal(voiceFor('nobody', false), DEFAULT_VOICE);
assert.equal(voiceFor(null, true), FOE_VOICE);
assert.equal(RECAPS.length, 11, '序章＋10章ぶんの要約');
for (const r of RECAPS) assert.ok(r.length > 20 && r.length < 110, '要約は1〜2文');
console.log('Forecast risk, atmosphere table and voice blips passed.');
