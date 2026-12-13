import { DIFFICULTY_NAMES, levelName, type Difficulty } from '../logic';

interface RunStats {
  date: string;
  difficulty: Difficulty;
  hard: boolean;
  turns: number;
  falls: number;
  round: number;
}

function element(doc: Document, tag: string, content: string, className = ''): HTMLElement {
  const node = doc.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

export function renderRecords(root: HTMLElement, runs: readonly RunStats[]): void {
  const doc = root.ownerDocument;
  const achievements = [
    { title: '初クリア', earned: runs.length > 0 },
    { title: 'クラシックでクリア', earned: runs.some(run => run.difficulty === 'classic') },
    { title: 'むずかしいでクリア', earned: runs.some(run => run.hard) },
    // Older saves can contain zero for both totals because they predate stat tracking.
    { title: '倒れた仲間0でクリア', earned: runs.some(run => run.turns > 0 && run.falls === 0) },
    { title: '引き継ぎ周回をクリア', earned: runs.some(run => run.round > 1) },
  ];
  const achievementGrid = element(doc, 'ul', '', 'journalGrid');
  for (const { title, earned } of achievements) {
    const item = element(doc, 'li', '', 'journalCard');
    item.append(element(doc, 'strong', title), element(doc, 'span', earned ? '達成' : '未達成', earned ? 'gold' : 'hint'));
    achievementGrid.append(item);
  }
  root.replaceChildren(
    element(doc, 'h3', '実績'),
    achievementGrid,
    element(doc, 'h3', 'クリア戦績'),
  );
  if (!runs.length) {
    root.append(element(doc, 'p', 'クリアすると、ここに周回ごとの戦績が表示されます。', 'hint'));
    return;
  }

  const history = element(doc, 'ol', '', 'journalGrid');
  for (const run of [...runs].reverse()) {
    const item = element(doc, 'li', '', 'journalCard');
    item.append(
      element(doc, 'strong', `${run.round}周目　${run.date}`),
      element(doc, 'span', `${DIFFICULTY_NAMES[run.difficulty]}・${levelName(run.hard)}`),
      element(doc, 'span', run.turns > 0 ? `${run.turns}ターン　倒れた仲間 ${run.falls}` : 'ターン数・倒れた仲間の記録なし', 'hint'),
    );
    history.append(item);
  }
  root.append(element(doc, 'p', `保存されているクリア記録 ${runs.length}件`, 'hint'), history);
}
