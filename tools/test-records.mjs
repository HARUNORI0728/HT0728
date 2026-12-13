import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  entryPoints: [fileURLToPath(new URL('../src/ui/records.ts', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
});
const { renderRecords } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);

class Element {
  children = [];
  textContent = '';
  className = '';

  constructor(ownerDocument) { this.ownerDocument = ownerDocument; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
}

const doc = { createElement: () => new Element(doc) };
const root = doc.createElement('div');
const statuses = () => root.children[1].children.map(item => item.children[1].textContent);
renderRecords(root, []);
assert.deepEqual(statuses(), Array(5).fill('未達成'));
assert.match(root.children[3].textContent, /クリアすると/);

const legacy = Object.freeze({ date: '2026-11-01', difficulty: 'casual', hard: false, turns: 0, falls: 0, round: 1 });
renderRecords(root, [legacy]);
assert.deepEqual(statuses(), ['達成', '未達成', '未達成', '未達成', '未達成']);
assert.match(root.children[4].children[0].children[2].textContent, /記録なし/);

const newer = Object.freeze({ date: '<img src=x>', difficulty: 'classic', hard: true, turns: 37, falls: 0, round: 2 });
const runs = Object.freeze([legacy, newer]);
renderRecords(root, runs);
assert.deepEqual(statuses(), Array(5).fill('達成'));
assert.match(root.children[3].textContent, /2件/);
const history = root.children[4].children;
assert.deepEqual(history[0].children.map(node => node.textContent), [
  '2周目　<img src=x>', 'クラシック・むずかしい', '37ターン　倒れた仲間 0',
]);
assert.equal(history[1].children[0].textContent, '1周目　2026-11-01');
assert.equal(runs[0], legacy);

renderRecords(root, [{ ...newer, falls: 1 }]);
assert.equal(statuses()[3], '未達成');
renderRecords(root, []);
assert.equal(root.children.length, 4);
console.log('records: empty, legacy, achievements, newest-first history and text rendering passed');
