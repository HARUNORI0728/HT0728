import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import ts from 'typescript';

class Element {
  children = [];
  attributes = new Map();
  disabled = false;
  open = false;
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  addEventListener(name, callback) { this[name] = callback; }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() { document.activeElement = this; }
}

const elements = new Map();
const document = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  },
  createElement: () => new Element(),
};
const storage = new Map();
let failRead = false, failWrite = false;
const localStorage = {
  getItem(key) {
    if (failRead) throw new Error('storage unavailable');
    return storage.get(key) ?? null;
  },
  setItem(key, value) {
    if (failWrite) throw new Error('storage full');
    storage.set(key, value);
  },
};
const context = createContext({ document, localStorage });
const source = readFileSync(new URL('../src/ui/save-slots.ts', import.meta.url), 'utf8');
runInContext(ts.transpile(source.replace(/^export /gm, '')), context);

const original = { v: 6, camp: { cleared: 2 }, battle: null, seen: ['camp'] };
const battle = { v: 6, camp: null, battle: { chapter: 3, turn: 4 }, seen: ['battle'] };
let autosave = original, failResume = false;
const resumed = [];
context.mountSaveSlots(
  () => autosave,
  data => data?.v === 6 && (data.camp || data.battle) ? data : null,
  async data => {
    if (failResume) throw new Error('resume failed');
    resumed.push(data);
  },
);

const el = id => document.getElementById(id);
const rows = () => el('slotList').children.slice(2);
const slot = index => rows()[index].children[2].children;
const status = () => el('slotList').children[1].textContent;
const firstKey = 'fittoa-manual-slot-1';
const dialog = el('slotDialog');
el('titleSlots').onclick();
assert.equal(dialog.open, true);
assert.equal(rows().length, 3);
assert.equal(slot(0)[1].disabled, true);
slot(0)[0].onclick();
assert.deepEqual(JSON.parse(storage.get(firstKey)).data, original);
assert.equal(document.activeElement, slot(0)[0]);
assert.match(rows()[0].children[1].textContent, /2.*\d{4}/);
assert.equal(autosave, original);

el('slotClose').onclick();
assert.equal(dialog.open, false);
autosave = battle;
el('campSlots').onclick();
const confirmationText = () => el('slotList').children[0].textContent;
const confirmationButtons = () => el('slotList').children[1].children;
const beforeOverwrite = slot(0)[0];
beforeOverwrite.onclick();
assert.match(confirmationText(), /控え 1.*第2章.*自動セーブ.*第4章/);
assert.equal(document.activeElement, confirmationButtons()[0]);
const [cancelOverwrite, acceptOverwrite] = confirmationButtons();
el('titleSlots').onclick();
beforeOverwrite.onclick();
assert.equal(confirmationButtons()[0], cancelOverwrite);
cancelOverwrite.onclick();
acceptOverwrite.onclick();
assert.equal(document.activeElement, slot(0)[0]);
assert.deepEqual(JSON.parse(storage.get(firstKey)).data, original);

failWrite = true;
slot(0)[0].onclick();
confirmationButtons()[1].onclick();
assert.deepEqual(JSON.parse(storage.get(firstKey)).data, original);
const writeError = status();
assert.ok(writeError);
failWrite = false;
slot(0)[0].onclick();
confirmationButtons()[1].onclick();
assert.deepEqual(JSON.parse(storage.get(firstKey)).data, battle);
assert.match(rows()[0].children[1].textContent, /4.*4.*\d{4}/);
slot(1)[0].onclick();
assert.equal(storage.size, 2);

slot(0)[1].onclick();
assert.match(confirmationText(), /控え 1.*第4章.*自動セーブをこの控えに置き換えて再開します。/);
assert.equal(document.activeElement, confirmationButtons()[0]);
let prevented = false;
dialog.cancel({ preventDefault() { prevented = true; } });
assert.equal(prevented, true);
assert.equal(document.activeElement, slot(0)[1]);
assert.equal(resumed.length, 0);
assert.equal(dialog.open, true);

slot(0)[1].onclick();
const prior = storage.get(firstKey);
storage.set(firstKey, JSON.stringify({ savedAt: Date.now(), data: original }));
await confirmationButtons()[1].onclick();
assert.equal(resumed.length, 0);
assert.match(status(), /変更/);
storage.set(firstKey, prior);
slot(0)[1].onclick();
el('slotClose').onclick();
el('campSlots').onclick();
assert.equal(rows().length, 3);

failResume = true;
slot(0)[1].onclick();
await confirmationButtons()[1].onclick();
assert.ok(status());
assert.notEqual(status(), writeError);
assert.equal(dialog.open, true);
failResume = false;
slot(0)[1].onclick();
const confirmResume = confirmationButtons()[1].onclick;
const pending = confirmResume();
confirmResume();
await pending;
assert.deepEqual(JSON.parse(JSON.stringify(resumed)), [battle]);
assert.equal(dialog.open, false);

autosave = null;
storage.set(firstKey, '{bad json');
el('titleSlots').onclick();
assert.equal(slot(0)[1].disabled, true);
assert.equal(slot(0)[0].disabled, true);
assert.match(rows()[0].children[1].textContent, /データ/);
assert.equal(slot(1)[1].disabled, false);
storage.set('fittoa-manual-slot-2', JSON.stringify({ savedAt: Date.now(), data: { v: 6 } }));
await slot(1)[1].onclick();
assert.equal(slot(1)[1].disabled, true);
assert.deepEqual(JSON.parse(JSON.stringify(resumed)), [battle]);
el('slotClose').onclick();
failRead = true;
el('titleSlots').onclick();
assert.equal(slot(0)[0].disabled, true);
assert.equal(slot(0)[1].disabled, true);
console.log('Manual save slots, confirmation, and storage failure checks passed.');
