// 仲間の章（src/chapters/personal.ts）・二人の技とかばう（src/logic.ts）・地形変化の絵（src/render/mapart.ts AFTER_SPECS）の確認。
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export * from './src/chapters/personal'; export {practiceAt, personalOf, practicesFor, scaledFoes, PRACTICES} from './src/chapters/practice';" +
      " export {newChapter, makeUnit, outcome, initBonds, pairKey, coverFor, applyCover, duoOptions, duoTargets, duoDamage, useDuo, DUOS, CANDIDATES, forecast, fight, usable} from './src/logic';" +
      " export {CHAPTERS, chapterDef, hasChapter, CLASSES, moveCost, WEAPONS, ACCESSORIES, RANK_PTS} from './src/data'; export {SCENES} from './src/script/scenes'; export {AFTER_SPECS} from './src/render/mapart';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, format: 'esm', write: false, logLevel: 'silent',
});
const M = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const { PERSONALS, PERSONAL_BASE, practiceAt, personalOf, practicesFor, scaledFoes, PRACTICES, newChapter, makeUnit, outcome, initBonds, pairKey,
  coverFor, applyCover, duoOptions, duoTargets, duoDamage, useDuo, DUOS, CANDIDATES, forecast, usable,
  CHAPTERS, chapterDef, hasChapter, CLASSES, moveCost, WEAPONS, ACCESSORIES, RANK_PTS, SCENES, AFTER_SPECS } = M;

// ---- 仲間の章 ----
assert.ok(PERSONALS.length >= 6 && PERSONALS.length <= 10, 'six to ten personal chapters');
assert.ok(PERSONAL_BASE + PERSONALS.length <= 80, 'indices clear of the free battles (80…)');
for (const id of ['sylphiette', 'eris', 'roxy', 'ariel', 'sara', 'linia', 'pursena']) assert.ok(PERSONALS.some(p => p.who === id), `romance candidate ${id} has one`);
assert.equal(new Set(PERSONALS.map(p => p.who)).size, PERSONALS.length, 'one per companion');
for (const p of PERSONALS) {
  const ch = chapterDef(p.index), tag = `${p.who}「${p.name}」`;
  assert.equal(ch, p.chapter); assert.ok(hasChapter(p.index));
  assert.equal(practiceAt(p.index), p); assert.equal(personalOf(p.index), p);
  assert.ok(!practicesFor(10).includes(p), `${tag}: not in the free-battle list`);
  assert.deepEqual(ch.map, CHAPTERS[p.from - 1].map, `${tag}: the story map of chapter ${p.from}`);
  assert.ok(!ch.terrainChanges && !ch.stages && !ch.reinforce, `${tag}: no terrain changes, stages, reinforcements`);
  assert.deepEqual(ch.players.map(a => a.id).sort(), [p.who, 'rudeus'].sort(), `${tag}: the companion and Rudeus deploy`);
  assert.ok(ch.enemies.length >= 5 && ch.enemies.length <= 8, `${tag}: 5–8 enemies`);
  assert.ok(SCENES[ch.intro] && SCENES[ch.outro], `${tag}: opening and closing scenes exist`);
  for (const id of [ch.intro, ch.outro]) { const n = SCENES[id].lines.filter(l => l.text).length; assert.ok(n >= 10 && n <= 20, `${tag}: ${id} has ${n} lines`); }
  const taken = new Set();
  const free = (x, y, mtype) => { const t = ch.map[y]?.[x]; return t !== undefined && moveCost(t, mtype) < Infinity; };
  for (const s of [...ch.players, ...ch.slots]) { assert.ok(free(s.x, s.y, 'foot'), `${tag}: ally tile ${s.x},${s.y}`); assert.ok(!taken.has(`${s.x},${s.y}`), `${tag}: ${s.x},${s.y} twice`); taken.add(`${s.x},${s.y}`); }
  for (const e of ch.enemies) { assert.ok(free(e.x, e.y, CLASSES[e.cls].mtype), `${tag}: ${e.cls} at ${e.x},${e.y}`); assert.ok(!taken.has(`${e.x},${e.y}`), `${tag}: ${e.x},${e.y} twice`); taken.add(`${e.x},${e.y}`); assert.ok(e.wps.every(w => WEAPONS[w])); }
  if (ch.win.tiles) for (const [x, y] of ch.win.tiles) assert.ok(free(x, y, 'foot'), `${tag}: goal ${x},${y}`);
  if (ch.lose?.tile) assert.ok(free(...ch.lose.tile, 'foot') && !taken.has(ch.lose.tile.join(',')), `${tag}: the guarded tile is open`);
  // reward: exactly one item made for this companion, usable by their class
  const w = p.reward.weapon && WEAPONS[p.reward.weapon], a = p.reward.acc && ACCESSORIES[p.reward.acc];
  assert.ok(!!w !== !!a, `${tag}: one reward`);
  const u = makeUnit(p.who);
  if (w) { assert.equal(w.only, p.who); assert.ok(CLASSES[u.cls].wtypes.includes(w.type), `${tag}: ${w.name} fits ${u.cls}`); assert.ok(w.mt <= 12 && w.hit <= 100 && w.crit <= 10, `${tag}: not too strong`); }
  if (a) { assert.equal(a.only, p.who); assert.ok((a.hit ?? 0) + (a.avo ?? 0) + (a.crit ?? 0) + (a.dmg ?? 0) * 5 <= 15, `${tag}: accessory not too strong`); }
  // the foes follow the party's level like the free battles
  for (const avg of [5, 12, 20]) for (const f of scaledFoes(p, avg)) assert.ok(f.lv >= avg - 2 && f.lv <= avg, `${tag}: Lv ${f.lv} for party ${avg}`);
  // a sortie: both fixed members deploy
  const st = newChapter(p.index, [makeUnit('rudeus'), makeUnit(p.who), makeUnit('eris'), makeUnit('ruijerd'), makeUnit('roxy')].filter(Boolean), initBonds(), 'casual');
  assert.ok(st.units.some(x => x.id === p.who && x.team === 'blue') && st.units.some(x => x.id === 'rudeus' && x.team === 'blue'));
  assert.ok(st.units.filter(x => x.team === 'blue').length <= 4, `${tag}: four at most`);
}
// a personal weapon is only for its owner
const eris = makeUnit('eris'), ghis = makeUnit('ghislaine');
eris.wps = ['redSheath']; ghis.wps = ['redSheath', 'ironSword'];
assert.deepEqual(usable(eris), ['redSheath']); assert.deepEqual(usable(ghis), ['ironSword']);

// ---- 二人の技・かばう ----
const ch = 0; // chapter 1's map, a blank field area near (4,8)
const bonds = initBonds();
bonds[pairKey('rudeus', 'eris')] = { pts: RANK_PTS.S, rank: 4 };
const st = newChapter(ch, [makeUnit('rudeus'), makeUnit('eris')], bonds, 'casual');
const R = st.units.find(u => u.id === 'rudeus'), E = st.units.find(u => u.id === 'eris');
st.units = st.units.filter(u => u.team === 'blue');
R.x = 4; R.y = 8; E.x = 5; E.y = 8;
const foe = { uid: 900, id: 'x', name: '敵', cls: 'fighter', team: 'red', lv: 10, exp: 0, hp: 30, st: { hp: 30, str: 12, mag: 0, skl: 10, spd: 6, lck: 0, def: 5, res: 2 }, wps: ['ironAxe'], eq: 0, x: 4, y: 7, done: false, potions: 0, ai: 'charge' };
st.units.push(foe);
// duo: available to both, once
assert.equal(duoOptions(st, R).length, 1); assert.equal(duoOptions(st, E).length, 1);
const o = duoOptions(st, E)[0];
assert.equal(o.def, DUOS.eris);
assert.deepEqual(duoTargets(st, o, E).map(u => u.uid), [], 'Eris at (5,8) is not next to the foe at (4,7)');
assert.deepEqual(duoTargets(st, duoOptions(st, R)[0], R).map(u => u.uid), [900]);
const dmg = duoDamage(st, o, foe);
assert.ok(dmg > 0);
foe.boss = true; assert.ok(duoDamage(st, o, foe) <= Math.ceil(foe.st.hp * 0.4), 'a boss takes at most 40%'); delete foe.boss;
const hits = useDuo(st, duoOptions(st, R)[0], R, foe);
assert.equal(hits[0].unit, foe); assert.ok(R.done && E.done, 'both have acted');
assert.equal(duoOptions(st, R).length, 0, 'once per chapter');
for (const id of CANDIDATES) assert.ok(DUOS[id], `${id} has a duo technique`);
// cover: a lethal blow on Rudeus is taken by Eris (who survives it)
foe.hp = 30; R.done = E.done = false;
R.hp = 3;
const g = coverFor(st, foe, 'ironAxe', R);
assert.equal(g, E, 'Eris covers Rudeus');
applyCover(st, R, E);
assert.deepEqual([E.x, E.y, R.x, R.y], [4, 8, 5, 8], 'they swap tiles');
assert.equal(coverFor(st, foe, 'ironAxe', E), null, 'Rudeus is no longer adjacent to the attack / Eris already used it');
R.x = 4; R.y = 9; R.hp = R.st.hp; E.hp = 2;
assert.ok(coverFor(st, foe, 'ironAxe', E) === R, 'Rudeus covers Eris once');
// not married: no cover
const st2 = newChapter(ch, [makeUnit('rudeus'), makeUnit('eris')], initBonds(), 'casual');
const R2 = st2.units.find(u => u.id === 'rudeus'), E2 = st2.units.find(u => u.id === 'eris');
R2.x = 4; R2.y = 8; E2.x = 5; E2.y = 8; R2.hp = 1; st2.units = [R2, E2, { ...foe }];
assert.equal(coverFor(st2, st2.units[2], 'ironAxe', R2), null);
assert.equal(duoOptions(st2, R2).length, 0);

// ---- 地形変化の絵 ----
for (const sp of AFTER_SPECS) {
  const c = CHAPTERS[sp.chapter - 1];
  assert.ok((c.terrainChanges ?? []).some(t => t.to === sp.to), `chapter ${sp.chapter} changes tiles to ${sp.to}`);
  const [x, y, w, h] = sp.rect;
  assert.ok(x >= 0 && y >= 0 && x + w <= 1536 && y + h <= 1024, `chapter ${sp.chapter}: rect inside the 1536x1024 picture`);
}
assert.deepEqual(AFTER_SPECS.map(s => s.chapter).sort(), [6, 8, 9]);
if (AFTER_SPECS.find(s => s.chapter === 9).rect[1] < 512) assert.fail('chapter 9 uses the lower half of the gate band');

console.log(`Personal chapters passed: ${PERSONALS.map(p => `${p.who}「${p.name}」（第${p.from}章の地図）`).join('、')}; duo techniques and cover passed; terrain-after cuts for chapters 6, 8, 9.`);
