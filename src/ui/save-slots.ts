export type Snapshot = {
  v: number;
  camp: { cleared: number } | null;
  battle: { chapter: number; turn: number } | null;
};

type Slot<T> =
  | { state: 'empty' | 'unavailable'; raw: null }
  | { state: 'invalid'; raw: string }
  | { state: 'ready'; raw: string; data: T; savedAt: number };

type SlotAction = 'save' | 'load';

const SLOT_KEYS = [1, 2, 3].map(index => `fittoa-manual-slot-${index}`);
const savedTime = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' });

function progress({ battle, camp }: Snapshot) {
  return battle ? `第${battle.chapter + 1}章・${battle.turn}ターン` : `第${camp!.cleared}章クリア後・キャンプ`;
}

export function mountSaveSlots<T extends Snapshot>(
  current: () => T | null,
  validate: (value: unknown) => T | null,
  resume: (data: T) => void | Promise<void>,
) {
  const dialog = document.getElementById('slotDialog') as HTMLDialogElement;
  const close = document.getElementById('slotClose') as HTMLButtonElement;
  const list = document.getElementById('slotList')!;
  const note = document.createElement('p');
  note.className = 'slotNote';
  note.textContent = '自動セーブの控えを3つまで保存できます。控えを読み込むと、その時点から再開します。';
  const status = document.createElement('p');
  status.className = 'slotStatus';
  status.setAttribute('role', 'status');
  let loading = false;
  let cancelConfirmation: (() => void) | null = null;

  function readSlot(key: string): Slot<T> {
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return { state: 'unavailable', raw: null };
    }
    if (raw === null) return { state: 'empty', raw: null };
    try {
      const { savedAt, data } = JSON.parse(raw);
      if (typeof savedAt !== 'number' || !Number.isFinite(new Date(savedAt).getTime())) return { state: 'invalid', raw };
      const snapshot = validate(data);
      if (snapshot?.battle) {
        const { chapter, turn } = snapshot.battle;
        if (Number.isInteger(chapter) && chapter >= 0 && Number.isInteger(turn) && turn >= 1) {
          return { state: 'ready', raw, data: snapshot, savedAt };
        }
      } else if (snapshot?.camp && Number.isInteger(snapshot.camp.cleared) && snapshot.camp.cleared >= 1) {
        return { state: 'ready', raw, data: snapshot, savedAt };
      }
    } catch {
      // Invalid JSON or an invalid snapshot.
    }
    return { state: 'invalid', raw };
  }

  function confirmAction(message: string, index: number, action: SlotAction, apply: () => void | Promise<void>) {
    const description = document.createElement('p');
    description.className = 'slotNote';
    description.textContent = message;
    const actions = document.createElement('div');
    actions.className = 'slotActions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'キャンセル';
    const accept = document.createElement('button');
    accept.type = 'button';
    accept.textContent = action === 'save' ? '上書きする' : '読み込んで再開';
    const cancelPending = () => {
      if (cancelConfirmation !== cancelPending) return;
      cancelConfirmation = null;
      render('', index, action);
    };
    cancelConfirmation = cancelPending;
    cancel.onclick = cancelPending;
    accept.onclick = () => {
      if (cancelConfirmation !== cancelPending) return;
      cancelConfirmation = null;
      return apply();
    };
    actions.append(cancel, accept);
    list.replaceChildren(description, actions);
    cancel.focus();
  }

  function render(message = '', focusIndex = -1, focusAction: SlotAction = 'save') {
    const hasAutosave = current() !== null;
    close.disabled = loading;
    list.replaceChildren(note, status);

    SLOT_KEYS.forEach((key, index) => {
      const slot = readSlot(key);
      const row = document.createElement('section');
      row.className = 'slotRow';
      const title = document.createElement('strong');
      const label = `控え ${index + 1}`;
      title.textContent = label;
      const meta = document.createElement('p');
      meta.className = 'slotMeta';
      switch (slot.state) {
        case 'empty': meta.textContent = '空き'; break;
        case 'invalid': meta.textContent = 'データが壊れています'; break;
        case 'unavailable': meta.textContent = '保存領域にアクセスできません'; break;
        case 'ready':
          meta.textContent = `${progress(slot.data)}｜${savedTime.format(slot.savedAt)}`;
          break;
      }

      const actions = document.createElement('div');
      actions.className = 'slotActions';
      const save = document.createElement('button');
      save.type = 'button';
      save.textContent = slot.state === 'empty' ? '保存' : '上書き';
      save.setAttribute('aria-label', `${label}に${save.textContent}`);
      save.disabled = loading || !hasAutosave || slot.state === 'unavailable';
      save.onclick = () => {
        if (!dialog.open || loading || cancelConfirmation) return;
        const data = current();
        if (!data) { status.textContent = '保存できる自動セーブがありません。'; return; }
        const latest = readSlot(key);
        if (latest.state === 'unavailable') { status.textContent = '保存領域にアクセスできません。'; return; }
        const write = () => {
          const target = readSlot(key);
          if (target.state === 'unavailable' || target.raw !== latest.raw) {
            render('控えが変更されたか、保存領域にアクセスできません。', index);
            return;
          }
          try {
            localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
          } catch {
            render('保存できませんでした。', index);
            return;
          }
          render(`${label}に保存しました。`, index);
        };
        if (latest.state === 'empty') { write(); return; }
        const target = latest.state === 'ready' ? `${label}（${progress(latest.data)}）` : label;
        confirmAction(`${target}を自動セーブ（${progress(data)}）で上書きします。`, index, 'save', write);
      };

      const load = document.createElement('button');
      load.type = 'button';
      load.textContent = '読み込む';
      load.setAttribute('aria-label', `${label}を読み込む`);
      load.disabled = loading || slot.state !== 'ready';
      load.onclick = () => {
        if (!dialog.open || loading || cancelConfirmation) return;
        const latest = readSlot(key);
        if (latest.state !== 'ready') {
          render('控えを読み込めませんでした。', index, 'load');
          return;
        }
        confirmAction(`${label}（${progress(latest.data)}）を読み込みます。自動セーブをこの控えに置き換えて再開します。`, index, 'load', async () => {
          const source = readSlot(key);
          if (source.state !== 'ready' || source.raw !== latest.raw) {
            render('控えが変更されたか、読み込めませんでした。', index, 'load');
            return;
          }
          loading = true;
          render('読み込み中です。');
          try {
            await resume(source.data);
            loading = false;
            dialog.close();
          } catch {
            loading = false;
            render('再開できませんでした。', index, 'load');
          }
        });
      };

      actions.append(save, load);
      row.append(title, meta, actions);
      list.append(row);
      if (index === focusIndex) {
        const target = focusAction === 'save' ? save : load;
        (target.disabled ? close : target).focus({ preventScroll: true });
      }
    });

    status.textContent = message || (hasAutosave ? '' : '保存できる自動セーブがありません。');
  }

  const open = () => {
    if (dialog.open) return;
    render();
    dialog.showModal();
  };
  document.getElementById('titleSlots')!.onclick = open;
  document.getElementById('campSlots')!.onclick = open;
  close.onclick = () => {
    if (loading) return;
    cancelConfirmation = null;
    dialog.close();
  };
  dialog.addEventListener('cancel', event => {
    if (loading || cancelConfirmation) event.preventDefault();
    cancelConfirmation?.();
  });
}
