// 再開時のあらすじ：「つづきから」（とセーブ枠の読み込み）で戦闘中・キャンプのセーブを開いたとき、短い帯を出す。
// 「第N章　題」「目標：…」「前回：…」（直前の章の終幕の要約）。タップ・Enter・Esc で閉じる。__fast（自動テスト）では出さない。
// 要約は台本（design/script-*.md）の終幕を読んで書いた短い文（本文の写しではない）。

/** 章の終幕の要約。[0] = 序章、[n] = 第n章の終幕。 */
export const RECAPS: string[] = [
  /* 序章 */ 'フィットア領を呑みこんだ転移事件から三年。魔大陸に飛ばされたルーデウスは、エリスとルイジェルドと旅を続け、ついに故郷の境までたどりついた。',
  /* 1章 */ '草原の難民キャンプを野盗から守り抜いた。捕らえた頭目ガズは「顔を思い出せない男」から金を受け取っていたと明かし、縁の欠けた輪の金貨を残していった。',
  /* 2章 */ '村跡の砦で、捜索団を率いる父パウロと再会。ぶつかり合ったあと、二人そろって謝った。伯爵の私兵の財布からも、ガズと同じ欠けた輪の金貨が出てきた。',
  /* 3章 */ '残滓の森でロキシー先生と再会し、エリナリーゼも仲間に。金貨の刻印は、大きな魔法陣の一部を写し取ったものらしいと分かった。',
  /* 4章 */ '王女アリエルを刺客から守り抜いた。フードの護衛の正体は、髪が白くなった幼なじみのシルフィ。アリエルはキャンプの後ろ盾になると申し出た。',
  /* 5章 */ 'サラたち冒険者を助け、森の主を倒した。砕いた結晶の芯からは例の金貨が一枚ずつ現れ、誰かが金貨を埋めて残滓を育てていると分かった。',
  /* 6章 */ 'ザノバとクリフを迎え、検地官が着くまでキャンプを守り抜いた。キャンプは「人の住む土地」と記録され、裏で糸を引く者としてベイルマン伯爵の名が浮かんだ。',
  /* 7章 */ 'リニアとプルセナとともに密猟団を倒し、獣族の子どもたちを助け出した。押さえた帳簿は、伯爵の悪事を王宮に訴えられる初めての確かな証拠になった。',
  /* 8章 */ '崩れる迷宮から全員で脱出した。ナナホシの調べで、金貨の刻印をつなぐと輪になり、その中心がブエナ村だと分かった。',
  /* 9章 */ 'ロアを取り戻し、ダリウスを捕らえた。だが館を出た一行の前に銀髪の男オルステッドが現れ、丘へ続く道で夜明けを待つと告げた。',
  /* 10章 */ '輪の陣は止まり、フィットアの人々は守られた。オルステッドは礼の言葉を受けて去り、丘の苗木は踏まれても根を残していた。',
];

export interface Recap {
  /** 見出し（例「第3章　師との再会」）。 */
  title: string;
  /** 見出しの前の小さな字（例「戦闘を再開」「キャンプ」）。 */
  where: string;
  /** 目標の一行（「目標：」は付けない）。 */
  goal: string;
  /** 前回の要約（無ければ省く）。 */
  prev?: string;
}
/** テスト用：出したあらすじ（__fast で出さなかったものも含む）。 */
export const recapLog: Recap[] = [];

const esc = (t: string) => t.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));

/** あらすじの帯を出す。閉じたら解決する。 */
export function showRecap(r: Recap): Promise<void> {
  recapLog.push(r);
  if ((window as any).__fast) return Promise.resolve();
  document.getElementById('recap')?.remove();
  const el = document.createElement('div');
  el.id = 'recap';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'これまでのあらすじ');
  el.innerHTML = `<div class="recapBand">
    <p class="recapWhere">${esc(r.where)}</p>
    <h2 class="recapTitle">${esc(r.title)}</h2>
    <p class="recapGoal"><b>目標</b>${esc(r.goal)}</p>
    ${r.prev ? `<p class="recapPrev"><b>前回</b>${esc(r.prev)}</p>` : ''}
    <p class="recapHint">タップで閉じる</p>
  </div>`;
  document.body.appendChild(el);
  return new Promise(done => {
    const close = (e?: Event) => {
      e?.stopPropagation(); e?.preventDefault();
      document.removeEventListener('keydown', key, true);
      el.classList.add('out');
      setTimeout(() => el.remove(), 200);
      done();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') close(e); };
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', close);
    document.addEventListener('keydown', key, true);
  });
}
