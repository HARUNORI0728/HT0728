// 練習（フリー戦。src/chapters/practice.ts）の配置と数値の確認：地図・配置マス・敵の Lv 合わせ・本編との番号の分離。
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export * from './src/chapters/practice'; export {newChapter, makeEnemy, outcome, effLv} from './src/logic'; export {CHAPTERS, chapterDef, hasChapter, CLASSES, moveCost} from './src/data';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, format: 'esm', write: false,
});
const P = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const { PRACTICES, PRACTICE_BASE, PRACTICE_LIMIT, PRACTICE_EXP, practiceAt, practicesFor, scaledFoes, practiceGold, CHAPTERS, chapterDef, hasChapter, CLASSES, moveCost, newChapter, outcome } = P;

assert.ok(PRACTICES.length >= 2 && PRACTICES.length <= 4, 'two to four free battles');
assert.ok(PRACTICE_BASE >= CHAPTERS.length && PRACTICE_BASE + PRACTICES.length <= 90, 'indices clear of story and test chapters');
assert.equal(PRACTICE_EXP, 0.5);
assert.ok(PRACTICE_LIMIT >= 1 && PRACTICE_LIMIT <= 3);
for (const p of PRACTICES) {
  const ch = chapterDef(p.index);
  assert.equal(ch, p.chapter); assert.ok(hasChapter(p.index));
  assert.equal(practiceAt(p.index), p);
  assert.deepEqual(ch.map, CHAPTERS[p.from - 1].map, `${p.name}: the story map of chapter ${p.from}`);
  assert.ok(!ch.talks && !ch.reinforce && !ch.visits && !ch.bonus && !ch.stages && !ch.terrainChanges, `${p.name}: no talks, reinforcements, chests`);
  assert.equal(ch.players.length, 0);
  const taken = new Set();
  const free = (x, y, mtype) => { const t = ch.map[y]?.[x]; return t !== undefined && moveCost(t, mtype) < Infinity; };
  for (const s of ch.slots) { assert.ok(free(s.x, s.y, 'foot'), `${p.name}: slot ${s.x},${s.y}`); assert.ok(!taken.has(`${s.x},${s.y}`)); taken.add(`${s.x},${s.y}`); }
  for (const e of ch.enemies) { assert.ok(free(e.x, e.y, CLASSES[e.cls].mtype), `${p.name}: ${e.cls} at ${e.x},${e.y}`); assert.ok(!taken.has(`${e.x},${e.y}`), `${p.name}: ${e.x},${e.y} twice`); taken.add(`${e.x},${e.y}`); }
  for (const avg of [3, 8, 15, 22]) {
    const foes = scaledFoes(p, avg);
    assert.equal(foes.length, p.foes.length);
    for (const f of foes) assert.ok(f.lv >= avg - 2 && f.lv <= avg - 1, `${p.name}: Lv ${f.lv} for party ${avg}`);
  }
  assert.ok(scaledFoes(p, 1).every(f => f.lv === 1), 'never below Lv 1');
  // a sortie from a small roster: survive/rout win, Rudeus not required
  const st = newChapter(p.index, [], {}, 'casual', []);
  assert.equal(st.units.filter(u => u.team === 'red').length, p.foes.length);
  st.units.filter(u => u.team === 'red').forEach(u => { u.hp = 0; });
  st.units.push({ uid: 99, id: 'eris', team: 'blue', hp: 10, x: ch.slots[0].x, y: ch.slots[0].y, st: { hp: 10 } });
  assert.equal(outcome(st), 'win');
}
assert.equal(practicesFor(0).length, 0);
assert.ok(practicesFor(1).length >= 1, 'one free battle after chapter 1');
assert.equal(practicesFor(10).length, PRACTICES.length);
assert.ok(practiceGold(1) < 100 && practiceGold(10) < 200, 'little silver (a chapter pays 400+)');
console.log(`Free battles passed: ${PRACTICES.map(p => `${p.name}（第${p.from}章の地図）`).join('、')}`);
