import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export { renderCompanions } from './src/ui/companions'; export { makeUnit, pairKey } from './src/logic';",
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true, format: 'esm', write: false,
});
const { renderCompanions, makeUnit, pairKey } =
  await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));

class Element {
  children = [];
  attributes = new Map();
  value = '';
  constructor(tag) { this.tag = tag; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  get childElementCount() { return this.children.length; }
  set textContent(value) { this.value = value; this.replaceChildren(); }
  get textContent() { return this.value + this.children.map(node => node.textContent).join(' '); }
}
globalThis.document = { createElement: tag => new Element(tag) };

const root = new Element('div');
const rudeus = makeUnit('rudeus');
const sylphiette = makeUnit('sylphiette');
const eris = makeUnit('eris');
const roxy = makeUnit('roxy');
assert(rudeus && sylphiette && eris && roxy);
const injured = { ...sylphiette, out: true };
const guest = { ...eris, guest: true };
const activeKey = pairKey(rudeus.id, sylphiette.id);
const bonds = {
  [activeKey]: { pts: 14, rank: 1 },
  [pairKey(rudeus.id, roxy.id)]: { pts: 0, rank: 4 },
};
const snapshot = JSON.stringify({ rudeus, injured, guest, bonds });
renderCompanions(root, [rudeus, injured, guest], bonds);

const [picker, card] = root.children[0].children;
const [first, second] = picker.children;
assert.equal(picker.children.length, 2);
assert.equal(first.textContent, rudeus.name);
assert.equal(first.attributes.get('aria-pressed'), 'true');
assert.equal(second.attributes.get('aria-pressed'), 'false');
assert.match(card.textContent, /支援 C/);
assert.match(card.textContent, /次のランク B　絆 14 \/ \d+/);
assert(!root.textContent.includes(eris.name));
assert(!root.textContent.includes(roxy.name));
second.onclick();
assert.equal(first.attributes.get('aria-pressed'), 'false');
assert.equal(second.attributes.get('aria-pressed'), 'true');
assert.match(card.textContent, /療養中/);
assert(card.textContent.includes(rudeus.name));
assert.equal(JSON.stringify({ rudeus, injured, guest, bonds }), snapshot);

renderCompanions(root, [rudeus, sylphiette], {});
assert.match(root.textContent, /次のランク C　絆 10 \/ \d+/);
renderCompanions(root, [rudeus, sylphiette], { [activeKey]: { pts: 0, rank: 4 } });
assert.match(root.textContent, /支援 S.*結婚/);
renderCompanions(root, [{ ...rudeus, name: '<b>仲間</b>' }], bonds);
assert(root.textContent.includes('<b>仲間</b>'));
assert.match(root.textContent, /加入済みの支援相手はいません/);
renderCompanions(root, [guest], bonds);
assert.match(root.textContent, /図鑑に載っている仲間はまだいません/);

console.log('Companion selection, support progress and roster visibility passed.');
