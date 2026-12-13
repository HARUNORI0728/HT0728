import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export {nextReady} from './src/ui/next-ready'; export {newChapter,alive} from './src/logic'; export {CHAPTERS} from './src/data';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, format: 'esm', write: false,
});
const {nextReady, newChapter, alive, CHAPTERS} = await import('data:text/javascript;base64,' +
  Buffer.from(result.outputFiles[0].text).toString('base64'));
for (const i of CHAPTERS.keys()) {
  const s = newChapter(i);
  const allies = alive(s, 'blue');
  const before = JSON.stringify(s);
  let cursor = null;
  for (const u of allies) {
    cursor = nextReady(s, cursor);
    assert.equal(cursor, u);
  }
  assert.equal(nextReady(s, cursor), allies[0]);
  assert.equal(JSON.stringify(s), before);
  s.phase = 'red';
  assert.equal(nextReady(s, null), undefined);
  s.phase = 'blue';
  for (const [j, u] of allies.entries()) {
    u.done = true;
    assert.equal(nextReady(s, u), allies[j+1]);
  }
}
const s = newChapter(0);
const [a,b,c,d] = Array.from({length:4}, () => ({team:'blue', hp:1}));
s.units = [a, b, {...a,team:'red'}, c, d];
b.left = true; c.hp = 0;
assert.equal(nextReady(s,a), d);
assert.equal(nextReady(s,d), a);
assert.equal(nextReady(s,{}), a);
console.log('Ready-unit cycling passed for',CHAPTERS.length,'chapters, including wrap, removal, exit, defeat and enemy phase.');
