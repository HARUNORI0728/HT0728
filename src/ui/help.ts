// 「あそびかた」（キャンプと戦闘画面の「？」から）と、第1章の最初だけ出る操作の説明（チュートリアル）。
// 数値は data.ts / logic.ts の規則から取る（書き写しの食い違いを防ぐ）。
import { CAST, RANK_PTS, S_LIMIT, S_LIMIT_DEFAULT, SUPPORT_BONUS, SUPPORT_CAP, SUPPORT_GAIN, SUPPORT_RANGE, TERRAIN, TRIANGLE, WTYPE_NAMES, ZOC_COST, type WType } from '../data';
import { COVER_NAME, DUOS, DUO_BOSS_CAP, ITEM_SLOTS, LINK_MAX, LINK_RANK, POTION_HEAL, WEAPON_SLOTS } from '../logic';
import { PRACTICE_LIMIT } from '../chapters/practice';
import { PERSONAL_BOND } from '../chapters/personal';

const $ = (id: string) => document.getElementById(id)!;

/** 相性の輪（A→B は A が B に強い）を「剣 → 斧 → 槍 → 剣」の形に。 */
function ring(start: WType) {
  const out: string[] = [WTYPE_NAMES[start]];
  let t = TRIANGLE[start];
  while (t && t !== start && out.length < 6) { out.push(WTYPE_NAMES[t]); t = TRIANGLE[t]; }
  return out.concat(WTYPE_NAMES[start]).join(' → ');
}
const terr = (code: string) => (TERRAIN as Record<string, { name: string; def: number; avo: number; heal?: boolean; note?: string }>)[code];
function terrLine(code: string) {
  const t = terr(code);
  if (!t) return '';
  const fx = t.def || t.avo ? `守備+${t.def}・回避+${t.avo}` : '';
  return `<li><b>${t.name}</b>　${[fx, t.heal ? 'ターン開始時にHP回復' : '', t.note ?? ''].filter(Boolean).join('、')}</li>`;
}
const sb = (r: 'C' | 'B' | 'A' | 'S') => { const b = SUPPORT_BONUS[r]; return `${r}：命中+${b.hit} 回避+${b.avo} 必殺+${b.crit}${b.dmg ? ` 威力+${b.dmg}` : ''}`; };

const SECTIONS: { id: string; title: string; html: () => string }[] = [
  { id: 'basic', title: '基本操作', html: () => `<ul>
    <li>「<b>次の仲間</b>」で未行動の味方を順に選べる。移動先を決めるまでは続けて切り替えられる。横向きスマホは右上の「次へ」、キーボードは N キー。</li>
    <li>「<b>全体図</b>」で味方と敵の位置を確認。見たい場所をタップすると地図がそこへ移動する。スマホでは右上の「操作」から開ける。</li>
    <li>青いユニットをタップ → 光ったマスをタップで金色の矢印に沿って移動 → 出てきた行動（攻撃・杖・開ける・待機など）を選ぶ。動かずに行動するなら「<b>その場で行動</b>」。</li>
    <li><b>攻撃の近道</b>：ユニットを選んだまま、赤い範囲にいる敵をタップすると、攻撃できるマスへ自動で動いた状態の予測が出る（反撃を受けない・地形のよいマスを優先）。「<b>位置を変える</b>」か、薄く光る別のマスをタップで立ち位置を変えられる。杖は傷ついた味方をタップ。</li>
    <li><b>選択解除・もどる</b>：同じユニットをもう一度タップ、範囲の外の何もないマスをタップ、または「<b>選択解除</b>／<b>もどる</b>」ボタンで1段戻る。移動後の行動選びや予測の途中でも、地図の別の場所をタップすれば戻る（移動も取り消し）。PC では Esc キーか右クリックでも戻れる。攻撃などを実行した後は戻せない。</li>
    <li>敵をタップすると、その敵の移動・攻撃範囲が見られる。「<b>危険範囲</b>」で敵全員の届くマスを赤く重ねる。</li>
    <li>何もないマスをタップすると、その地形の効果が出る。大きな地図はドラッグで動かせる。</li>
    <li><b>スマホ</b>：地図が画面いっぱいに出る。左上「<b>情報</b>」で勝敗条件・副目標・ユニットの情報、右上「<b>操作</b>」でターン終了などのボタン。縦向きでは欄が地図の下に出る（ユニットを選ぶ・移動する・攻撃の予測では自動で開く）。</li>
    <li><b>地図の倍率</b>　スマホでは2本指を広げると拡大、つまむと縮小。「操作」から等倍に戻せる。横向きで欄が開いていても、欄の外をドラッグして地図を動かせる。欄の外をタップすると欄だけが閉じる。</li>
    <li>全員が行動すると自動で敵軍フェイズへ。早めに終えるときは「<b>ターン終了</b>」。</li>
    <li>「<b>▶ ふつう／▶▶ はやい</b>」で演出の速さを切り替え。敵軍フェイズは<b>画面の長押し</b>か「早送り」で一気に進む。</li>
    <li>会話はタップで次へ。「履歴」で今の会話を読み返せる。「スキップ」で会話を飛ばせる。会話中の立ち絵の動き・効果音・画面の揺れは、「音」の設定の「会話の演出」で控えめにできる。中断は自動で保存され、タイトルの「つづきから」で再開できる。</li>
    <li>キャンプの「部隊」の「仲間図鑑・支援関係」で、仲間のスキルと支援の進み具合を確認できる。タイトルの「戦績と実績」にはクリア記録が反映される。</li>
    <li>キャンプの「天幕」では、章間に食卓・贈り物・稽古で絆や経験値を伸ばせる。「記録」では見た会話を読み返せる。</li>
    <li>タイトルとキャンプの「セーブ管理」で、自動セーブの控えを3つまで残せる。控えを読み込むと自動セーブが切り替わる。</li>
    <li>「つづきから」や控えの読み込みで再開すると、章・目標・前回のあらすじが短く出る（タップで閉じる）。</li>
    <li>会話では、話す人ごとに高さの違う短い音が声の代わりに鳴る。「音」の設定の「<b>台詞の音</b>」で切れる。</li>
    <li>章によっては地図に雨・雪・霧や夕暮れ・夜が重なる（見た目だけで、戦いの数値は変わらない）。夜と地下では味方の周りだけ明るい。「会話の演出：控えめ」や端末の「視覚効果を減らす」で弱くなる。</li>
  </ul>` },
  { id: 'tri', title: '武器の相性', html: () => `<ul>
    <li class="tri">${ring('sword')}</li>
    <li class="tri">魔術：${ring('anima')}</li>
    <li>矢印の先に<b>有利</b>：威力+1・命中+15。逆向きは威力-1・命中-15（相手が反撃に使う武器との相性）。弓・牙爪・杖は相性なし。</li>
    <li><b>特効</b>（武器の威力が2倍）：弓は飛行に、光の魔術は魔物に。ほかに特効を持つ武器もある。</li>
    <li>剣・槍・斧・弓は「力 − 守備」、魔術は「魔力 − 魔防」でダメージが決まる。</li>
    <li>速さが相手より<b>4以上</b>高いと2回攻撃（予測の「×2」。「連撃の本能」を持つ者は3以上）。</li>
    <li>予測は左が味方、右が敵。反撃できない相手は「反撃不可」と出る。</li>
    <li><b>危険警告</b>：反撃が当たると倒れうるときは、予測の味方側が赤く点滅し「反撃で倒れる危険」と出る。命中100%で確実に倒れるときは、より強く点滅して「確実に倒れる」と出る（必殺は数えない）。</li>
  </ul>` },
  { id: 'terrain', title: '地形', html: () => `<ul>
    ${['F', 'M', 'C', 'H', 'D', 'U', 'Y', 'A', 'P'].map(terrLine).join('')}
    <li>川・崖・城壁などは通行不可（飛行ユニットだけ越えられる）。飛行ユニットは地形の守備・回避を受けない。</li>
    <li>守備・回避の効果は、守る側の立っているマスで決まる。マスをタップすると確かめられる。</li>
    <li>移動コストは<b>移動タイプ</b>（歩兵・重装・騎馬・獣・飛行）で変わる。重装と騎馬は森・丘・茂みが苦手、獣は森と茂みを苦にしない。「獣の脚」を持つ者は森が1。ユニットの情報に移動力とタイプが出る。</li>
    <li><b>支配域</b>：敵の隣のマスから先へ進むと、移動コスト+${ZOC_COST}（動き始めのマスは除く）。敵の脇をすり抜けにくい。敵も同じ。</li>
  </ul>` },
  { id: 'bond', title: '支援と絆', html: () => `<ul>
    <li>支援相手が<b>隣にいる状態で戦う</b>と、2人の絆が${SUPPORT_GAIN}たまる。たまると章のあとに支援会話が起き、ランクが上がる（C ${RANK_PTS.C}・B ${RANK_PTS.B}・A ${RANK_PTS.A}・S ${RANK_PTS.S}）。</li>
    <li>${SUPPORT_RANGE}マス以内の支援相手から戦闘の補正：${(['C', 'B', 'A', 'S'] as const).map(sb).join('／')}。合計の上限は命中+${SUPPORT_CAP.hit}・回避+${SUPPORT_CAP.avo}・必殺+${SUPPORT_CAP.crit}・威力+${SUPPORT_CAP.dmg}。</li>
    <li><b>連携攻撃</b>：こちらから仕掛けたとき、隣に支援${['C', 'B', 'A', 'S'][LINK_RANK - 1]}以上の相手がいて武器が届くと、確率（5＋その相手の技、最大${LINK_MAX}%）で1回追撃する。予測に「連携」と出る。</li>
    <li>戦闘中に自軍を選ぶと、支援相手の足もとにランクの印（C/B/A/S、結婚はハート）が出る。今の位置（移動後は移動先）で補正が効く相手は印が明るくなり、緑の点線で結ばれる。桃色の太い線は隣にいて連携攻撃が起こりうる相手。</li>
    <li>Sは結婚（恋愛）。ルーデウスは${S_LIMIT.rudeus}人まで、ほかの仲間は${S_LIMIT_DEFAULT}人まで。進み具合はユニットの情報欄やキャンプの「支援」タブで見られる。</li>
  </ul>` },
  { id: 'skill', title: 'スキル', html: () => `<ul>
    <li>ユニットごとに戦闘中に効くスキルを最大3つ持つ。ユニットをタップすると名前と説明が出る。</li>
    <li>条件つきのスキルは、効くときだけ戦闘予測の下に表示される（青＝味方、赤＝敵）。</li>
    <li>盾受けのように確率で出るものは、出たときに名前が浮かぶ。クラスチェンジで増えるスキルもある。</li>
  </ul>` },
  { id: 'promo', title: 'クラスチェンジ', html: () => `<ul>
    <li>キャンプの「部隊」タブで、条件（多くはLv10）を満たした仲間を上級職にできる。</li>
    <li>Lvは1に戻るが、能力が上がり、新しい武器種やスキルを得ることがある。新しい武器種の武器を1つもらえることも。</li>
    <li>上級職は使える武器が増え、移動力が変わる職もある。選ぶ前に説明を見比べよう。</li>
  </ul>` },
  { id: 'chest', title: '宝箱と商人', html: () => `<ul>
    <li>宝箱・檻・村などのマスに立つと、行動に「<b>開ける</b>」「<b>訪問</b>」が出る（足もとに金色の印）。</li>
    <li>中身は開けた本人に、持てなければ持てる仲間に渡す。誰も持てない品は<b>倉庫</b>へ送られる。銀は章クリア時に所持金へ。</li>
    <li>キャンプの「商人」で、「買う」、「売る・預ける」（売値は店の値段の半額）、「倉庫」からの<b>引き出し</b>ができる。</li>
    <li>持てるのは武器枠${WEAPON_SLOTS}（武器・魔術・杖）・道具枠${ITEM_SLOTS}。傷薬はHP+${POTION_HEAL}、出撃のたびに3個配られる。</li>
  </ul>` },
  { id: 'mode', title: '難易度とモード', html: () => `<ul>
    <li><b>カジュアル</b>：倒れた仲間は撤退し、次の章で復帰する。敗北したら直前の自軍フェイズからやり直せる。</li>
    <li><b>クラシック</b>：倒れた仲間は戦線離脱し、以後は出撃できない。敗北すると章の最初から。</li>
    <li><b>撤退</b>：第2章からは、自軍フェイズの待機中に「撤退する」（敗北画面では「キャンプに戻る」）で、出撃前のキャンプへ戻れる。その戦闘で得た経験値・銀・宝箱・倒れた仲間（クラシックの離脱も）は取り消し、キャンプでの買い物などはそのまま。</li>
    <li><b>敵の強さ</b>：ふつう／むずかしい（敵の能力が上がる。数と配置は同じ）。はじめから始めるときに選ぶ。</li>
    <li>副目標を達成すると、章クリア時に銀がもらえる。</li>
  </ul>` },
  { id: 'practice', title: '練習・仲間の章', html: () => `<ul>
    <li>章間のキャンプの「練習」で、クリアした章の地図を使った小さな戦闘ができる。控えの仲間の育成や、支援の絆を進めるのに使う。</li>
    <li>敵は出撃した仲間の平均レベルより少し弱い。全滅させるか、決まったターン数を持ちこたえれば勝ち。会話・増援・宝箱はない。</li>
    <li>経験値は本編の半分。勝つと銀が少しもらえ、絆も進む。勝てるのは1回の章間で${PRACTICE_LIMIT}回まで。</li>
    <li>負けても失うものはない（クラシックでも倒れた仲間は離脱しない）。傷薬も減らない。途中で「撤退する」で切り上げられる（その戦闘の分は残らない）。</li>
    <li>章の進行・クリア記録・実績には数えない。</li>
    <li><b>仲間の章</b>：ルーデウスとの支援が A になった仲間ごとに、短い個人戦が「練習・仲間の章」に並ぶ。その仲間とルーデウスが必ず出撃し（4人まで）、開幕と終幕に会話がある。初めて勝つと、その仲間<b>専用の品</b>（武器か装飾）と絆+${PERSONAL_BOND}・経験値（本編の半分）。2回目からは報酬なしで何度でも遊べる。練習の回数は使わない。</li>
    <li>専用の武器は本人しか使えず、売れない。装飾は本人に1つ付いたまま外れず、命中・回避・必殺・威力に効く。</li>
  </ul>` },
  { id: 'duo', title: '二人の技・かばう', html: () => `<ul>
    <li>ルーデウスと<b>結婚した相手</b>（告白に応えて支援S）だけの力。</li>
    <li><b>二人の技</b>：二人が隣り合い、どちらもまだ行動していないとき、行動メニューに「二人の技：〇〇」が出る。各章で相手ごとに1回。使うと二人とも行動済みになる。射程は使う人の位置から。予測で威力と残りHPが見られる。</li>
    <li>${Object.entries(DUOS).map(([id, d]) => `<b>${d.name}</b>（${CAST[id]?.name ?? id}）：${d.desc}`).join('<br>')}</li>
    <li>攻撃の技は必中・反撃なし。威力はルーデウスの魔力と相手の力（か魔力）から決まる。ボスには最大HPの${Math.round(DUO_BOSS_CAP * 100)}%までしか効かない（一撃では倒せない）。</li>
    <li><b>かばう</b>：二人が隣り合っているとき、敵の攻撃がどちらかに致命傷になりそうなら、もう一方が自動で前に出てマスを入れ替え、代わりに受ける（かばう側が倒れそうなときは出ない）。各章で1人1回。帯に「${COVER_NAME}」と出る。</li>
  </ul>` },
];

let cur = 'basic';
function show(id: string) {
  cur = id;
  const sec = SECTIONS.find(s => s.id === id) ?? SECTIONS[0];
  for (const b of $('helpNav').querySelectorAll<HTMLButtonElement>('button')) b.setAttribute('aria-pressed', String(b.dataset.sec === sec.id));
  $('helpBody').innerHTML = `<h3>${sec.title}</h3>${sec.html()}`;
}
/** 「あそびかた」を開く（`id` の項目から）。 */
export function openHelp(id = cur) {
  const nav = $('helpNav');
  if (!nav.children.length) {
    for (const s of SECTIONS) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = s.title; b.dataset.sec = s.id;
      b.onclick = () => { show(s.id); $('help').scrollTop = 0; };
      nav.appendChild(b);
    }
    $('helpClose').onclick = closeHelp;
    $('help').addEventListener('click', e => { if (e.target === $('help')) closeHelp(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('help').hidden) closeHelp(); });
  }
  show(id);
  $('help').hidden = false; $('help').scrollTop = 0;
  ($('helpClose') as HTMLButtonElement).focus();
}
export function closeHelp() { $('help').hidden = true; }
export function mountHelp() {
  for (const b of document.querySelectorAll<HTMLButtonElement>('.helpBtn')) b.onclick = () => openHelp();
}

// ---------- tutorial ----------
const TUT_KEY = 'fittoa-tutorial';
/** 第1章の最初の操作説明（各1〜2文）。low = 帯を地図の下側に出す（上にある物を隠さない）。 */
const STEPS: { text: string; low?: boolean }[] = [
  { text: '<b>ユニットを選ぶ</b>　青いユニットをタップすると、動けるマスが青く光る。赤いマスは攻撃が届く範囲。' },
  { text: '<b>移動と解除</b>　光ったマスをタップして移動。同じユニットか範囲の外をタップすると選択解除。行動を選ぶ前なら地図の別の場所をタップ（または「もどる」）で元の位置に戻せる。' },
  { text: '<b>攻撃と戦闘予測</b>　選んだまま赤い範囲の敵をタップすると、自動で近づいて予測が出る（移動してから「攻撃」を選んでもよい）。左が味方・右が敵で、威力・命中・必殺（×2は2回攻撃）を見て「戦う」。', low: true },
  { text: '<b>危険範囲</b>　「危険範囲を表示」で敵全員の攻撃が届くマスが赤く重なる。敵を1体タップすれば、その敵の範囲だけ見られる。', low: true },
  { text: '<b>ターン終了</b>　全員が動くと自動で敵軍フェイズへ。早めに終えるなら「ターン終了」。敵軍フェイズは画面の長押しで早送りできる。', low: true },
  { text: '<b>目標と副目標</b>　勝利条件は画面のいちばん下、その下が副目標（達成で銀がもらえる）。右上の「？」でいつでもあそびかたを見られる。', low: true },
];
const PHONE_STEPS: Record<number, string> = {
  0: '<b>地図を動かす</b>　1本指でドラッグ。2本指で広げると拡大、つまむと縮小。青い味方をタップすると動けるマスが光る。',
  1: '<b>移動と解除</b>　光ったマスをタップして移動。「もどる」で取り消せる。横向きでは欄の外をタップすると欄だけ閉じ、ドラッグすると地図が動く。',
  3: '<b>危険範囲</b>　右上「操作」から「危険範囲を表示」で敵全員の攻撃範囲を確認。敵をタップするとその敵の範囲だけが見える。',
  4: '<b>ターン終了</b>　全員が動くか、右上「操作」から「ターン終了」を選ぶと敵軍の番。地図の長押しで早送りできる。',
  5: '<b>目標と副目標</b>　左上「情報」で勝敗条件と副目標を確認。右上「操作」から地図を等倍に戻せる。',
};
let step = -1;
window.addEventListener('resize', () => { if (step >= 0) showStep(); });
export const tutorialDone = () => { try { return localStorage.getItem(TUT_KEY) === '1'; } catch { return false; } };
function endTutorial() {
  step = -1; $('tut').hidden = true;
  try { localStorage.setItem(TUT_KEY, '1'); } catch { /* shown again next time */ }
}
function showStep() {
  const s = STEPS[step];
  const phone = !$('mapInfoToggle').hidden;
  $('tutText').innerHTML = phone ? (PHONE_STEPS[step] ?? s.text) : s.text;
  $('tut').classList.toggle('low', !!s.low);
  $('tutNext').textContent = step === STEPS.length - 1 ? 'はじめる' : '次へ';
  let n = $('tut').querySelector('.tutStep');
  if (!n) { n = document.createElement('span'); n.className = 'tutStep'; $('tut').querySelector('.tutBtns')!.prepend(n); }
  n.textContent = `${step + 1} / ${STEPS.length}`;
  $('tut').hidden = false;
}
/** 説明を最初から出す（地図はそのまま操作できる）。 */
export function startTutorial() {
  step = 0; showStep();
  $('tutNext').onclick = e => { e.stopPropagation(); if (++step >= STEPS.length) endTutorial(); else showStep(); };
  $('tutSkip').onclick = e => { e.stopPropagation(); endTutorial(); };
}
/** 戦闘画面を離れるとき：途中なら隠すだけ（記録はしない）。 */
export function hideTutorial() { if (step >= 0) { step = -1; $('tut').hidden = true; } }
export const tutorialStep = () => step;
