import { CLASSES, SKILLS, SUPPORTS, WTYPE_NAMES } from '../data';
import { initBonds, isConfession, nextNeed, pairKey, rankName, skillsOf, type Bonds, type Unit } from '../logic';
import { portraitUrl } from '../render/art';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}

export function renderCompanions(root: HTMLElement, roster: Unit[], bonds: Bonds): void {
  const members = new Map(roster.filter(u => u.team === 'blue' && !u.guest).map(u => [u.id, u]));
  if (!members.size) {
    root.replaceChildren(element('p', '図鑑に載っている仲間はまだいません。', 'hint'));
    return;
  }

  const progress = initBonds(bonds);
  const grid = element('div', '', 'journalGrid');
  const picker = element('div', '', 'companionPicker');
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', '仲間を選ぶ');
  const card = element('section', '', 'journalCard');
  card.setAttribute('aria-live', 'polite');
  grid.append(picker, card);
  root.replaceChildren(grid);

  let selected: HTMLButtonElement | undefined;
  function select(unit: Unit, button: HTMLButtonElement) {
    selected?.setAttribute('aria-pressed', 'false');
    selected = button;
    selected.setAttribute('aria-pressed', 'true');

    const head = element('div', '', 'companionHead');
    const picture = portraitUrl(unit.id);
    if (picture) {
      const image = element('img', '', 'companionPortrait');
      image.alt = '';
      image.onerror = () => image.remove();
      image.src = picture;
      head.append(image);
    }
    const title = element('div');
    const cls = CLASSES[unit.cls];
    title.append(element('h3', unit.name), element('p', `${cls.name}　Lv ${unit.lv}`, 'hint'));
    if (unit.out) title.append(element('p', '戦線離脱（療養中）・出撃不可', 'hint'));
    head.append(title);
    card.replaceChildren(head);
    const weapons = cls.wtypes.map(type => WTYPE_NAMES[type]).join('・');
    if (weapons) card.append(element('p', `使える武器種：${weapons}`));
    const skills = skillsOf(unit).flatMap(id => SKILLS[id] ? [SKILLS[id].name] : []);
    if (skills.length) card.append(element('p', `スキル：${skills.join('・')}`));

    card.append(element('h4', '支援'));
    const relations = element('ul', '', 'companionBonds');
    for (const pair of SUPPORTS) {
      if (pair.a !== unit.id && pair.b !== unit.id) continue;
      const partner = members.get(pair.a === unit.id ? pair.b : pair.a);
      if (!partner) continue;

      const bond = progress[pairKey(pair.a, pair.b)];
      const need = nextNeed(pair, bond);
      const row = element('li');
      row.append(
        element('strong', partner.name),
        element('span', `支援 ${rankName(bond.rank)}`, 'gold'),
      );
      if (pair.tag) row.append(element('span', pair.tag, 'hint'));
      const status = need === null
        ? (isConfession(pair) && bond.rank >= 4 ? '結婚' : '最大ランク')
        : `次のランク ${rankName(bond.rank + 1)}　絆 ${bond.pts} / ${need}`;
      row.append(element('span', status, 'hint'));
      relations.append(row);
    }
    if (relations.childElementCount) card.append(relations);
    else card.append(element('p', '加入済みの支援相手はいません。', 'hint'));
  }

  for (const unit of members.values()) {
    const button = element('button', unit.name);
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => select(unit, button);
    picker.append(button);
    if (!selected) select(unit, button);
  }
}
