// Converts the screenplay (design/script-*.md) into game data (src/script/scenes.ts).
// Run by build.mjs and `npm run check` before compiling, so editing the screenplay updates the game.
//
// Screenplay format (see the 書式 section of each file):
//   ## 序章「…」 / ## 第N章「…」        → a part (the next `##` that is not a chapter or 序章 ends its scenes)
//   ### <label>　条件：<condition>       → one scene. Story labels (inside a part): 序章, N章・開幕, N章・終幕, N章・幕間「…」,
//                                           N章・戦闘中①… Labels read anywhere (script-endings.md / script-supports-*.md):
//                                           告白・<名前>, 後日談・<名前>（結婚｜仲間）, エピローグ・前半, エピローグ・締め,
//                                           差し替え・…, 差し込み・…, 支援・<名前>×<名前>・<C|B|A|S>,
//                                           嫁同士・<2桁>　<組>「<題>」（組 = A×B or A×B×C: all of them married; or a common
//                                           script such as 結婚相手3人）, ふたりの時間・<名前>・<番号>「<題>」（条件：告白の後 /
//                                           告白のN章後 / 第N章のクリア後）, 戦闘・<名前>・<隣接|撤退> (design/script-romance.md),
//                                           日々・<2桁>「<題>」（条件：第N章のクリア後[・欠けた仲間の台詞は飛ばす]）,
//                                           食卓・<名前>, 贈り物・<名前>・好き「<品>」 / 贈り物・<名前>・ふつう (design/script-camp.md),
//                                           個別・<名前>・<開幕|終幕> (design/script-personal.md → personal.<id>.intro|outro).
//   話者｜表情｜本文                      → one line. 表情 = normal/smile/angry/sad/dere, or - (no portrait: art: false).
//                                           （地の文） = narration (who: '').
//   話者｜表情｜本文｜演出                → the same line with staging (line.fx): names joined by ・ (or 、), at most one
//                                           of each kind — 立ち絵の動き（跳ねる 震える うなずく 沈む のけぞる 寄る 引く 揺れる）,
//                                           効果音（驚き はてな 怒り 落胆 ときめき きらっ ひらめき 焦り ずっこけ 衝撃 重圧 扉 足音
//                                           抜刀 鐘 風）, 画面（画面揺れ 閃光 暗転）. The names are read from src/ui/emote.ts;
//                                           an unknown name fails the build. Example: エリス｜angry｜何してるのよ！｜震える・怒り
//   BGM：<曲名>                           → music. Right under the heading: the scene's track (scene.bgm).
//                                           Between lines: change the track at that point (a cue line { bgm }).
//                                           曲名 = a file name from design/asset-orders.md §1, なし (silence) or
//                                           そのまま (keep what is playing). No BGM line = keep what is playing.
//   背景：<名前>                          → background (assets/backgrounds/<名前>.png). Before the first line: the scene's
//                                           (scene.bg); between lines: a cue { bg }. なし = no background (over the map).
//   一枚絵：<名前>                        → event picture (assets/events/<名前>.png) from here until the next 背景 or the end.
//   選択：A｜B                            → the player's choice. `#### ▼A` / `#### ▼B` below it start each branch.
//                                           告白: the choice ends the scene. 章間の会話（支援・ふたりの時間・日々・嫁同士）:
//                                           `#### ▲合流` after the branches = the lines below it follow every branch
//                                           (they are copied to the end of each branch), so a few lines differ and the
//                                           scene goes back to one path. At most one 選択 per scene, 2–3 options.
//   #### ▼A　絆+N[（名前×名前）]           → the branch also adds N support points to a pair, once (the first time the
//                                           scene is watched; replays from the 記録 / 天幕 add nothing). Pair: written in
//                                           （…）, else the support conversation's own pair, else (ふたりの時間) ルーデウス×
//                                           the partner. 日々・嫁同士 must name the pair. N = 1–20. Output: choice.bonds[k].
// The text is copied exactly as written (only the line break is dropped).
// The support documents (script-supports-*.md) may be unfinished: a broken scene there is skipped with a warning
// instead of failing the build (a wrong 演出 name fails everywhere). Missing files are simply not read.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const SRC_DIR = 'design', OUT = 'src/script/scenes.ts';
const FACES = new Set(['normal', 'smile', 'angry', 'sad', 'dere']);
const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
const KIND = { 開幕: 'intro', 終幕: 'outro', 幕間: 'interlude', 戦闘中: 'battle' };
// Track names (design/asset-orders.md §1; jingles are played by the game, not by the screenplay).
const BGM = new Set(['title', 'prologue', 'camp', 'map_dawn', 'map_resolve', 'map_final', 'map_enemy', 'boss', 'crisis', 'daily', 'comedy', 'sad',
  'resolve', 'mystery', 'romance', 'family', 'orsted', 'final_boss', 'ending']);
const BGM_WORD = { なし: 'none', そのまま: 'keep' };
const RANK = new Set(['C', 'B', 'A', 'S']);

// Cast names → ids, read from src/data.ts (CAST) so the two never disagree.
const NAME_IDS = {};
{
  const data = readFileSync('src/data.ts', 'utf8');
  const cast = data.slice(data.indexOf('export const CAST'), data.indexOf('};', data.indexOf('export const CAST')));
  for (const m of cast.matchAll(/(\w+): \{ name: '([^']+)'/g)) NAME_IDS[m[2]] = m[1];
}
// 演出の名前（src/ui/emote.ts の EMOTE_MOTIONS / EMOTE_SOUNDS / EMOTE_SCREENS）→ { 欄, 値 }。
const FX_WORDS = {};
{
  const src = readFileSync('src/ui/emote.ts', 'utf8');
  for (const [table, key] of [['EMOTE_MOTIONS', 'mo'], ['EMOTE_SOUNDS', 'se'], ['EMOTE_SCREENS', 'sc']]) {
    const at = src.indexOf(`export const ${table}`), body = src.slice(at, src.indexOf('} as const', at));
    for (const m of body.matchAll(/'([^']+)': '(\w+)'/g)) FX_WORDS[m[1]] = { key, value: m[2] };
  }
}
const FX_KIND = { mo: '動き', se: '効果音', sc: '画面' };
const kind_of = s => (/^(meal|gift):/.test(s.id) ? 'bit' : /:(adj|fall)$/.test(s.id) ? 'bark' : 'scene');
const pairKey = (a, b) => (a < b ? a + '+' + b : b + '+' + a);

const files = readdirSync(SRC_DIR).filter(f => /^script-.*\.md$/.test(f)).sort();
const scenes = [], supports = [], wives = [], dates = [], barks = [], dailies = [], bits = [], errors = [], warnings = [];
const giftLikes = {};
// 贈り物の品の名前（src/shop.ts の GIFTS）。好きな品の名前がここにないと失敗にする。
const GIFT_NAMES = new Set();
{
  const shop = readFileSync('src/shop.ts', 'utf8'), at = shop.indexOf('export const GIFTS');
  if (at >= 0) for (const m of shop.slice(at, shop.indexOf('];', at)).matchAll(/name: '([^']+)'/g)) GIFT_NAMES.add(m[1]);
}
for (const file of files) {
  const path = `${SRC_DIR}/${file}`;
  const lenient = /^script-supports-/.test(file);
  let part = null, scene = null, branch = -1;
  /** Records a problem: fails the build, or (support documents) drops the scene with a warning. */
  const fail = (at, msg) => {
    if (lenient) { warnings.push(`${at}: ${msg}（この場面は読み飛ばします）`); if (scene) scene.bad = true; }
    else errors.push(`${at}: ${msg}`);
  };
  /** Where a line goes: the scene, the current branch, or (after #### ▲合流) the end of every branch. */
  const target = () => (branch >= 0 ? scene.choice.branches[branch] : branch === -2 ? { push: l => scene.choice.branches.forEach(b => b.push(l)) } : scene.lines);
  readFileSync(path, 'utf8').split(/\r?\n/).forEach((raw, i) => {
    const at = `${path}:${i + 1}`;
    const h2 = raw.match(/^## (.+)$/);
    if (h2) {
      const t = h2[1].trim();
      part = /^(序章|第\d+章)/.test(t) ? { title: t, chapter: t.startsWith('序章') ? 0 : Number(t.match(/^第(\d+)章/)[1]) } : null;
      scene = null; branch = -1;
      return;
    }
    const h3 = raw.match(/^### (.+?)(?:[\s　]+条件[：:](.*))?$/);
    if (h3) {
      scene = null; branch = -1;
      const label = h3[1].trim(), cond = (h3[2] ?? '').trim();
      let id, title, chapter = part?.chapter ?? 11, kind = 'scene', extra = {};
      let m;
      if ((m = label.match(/^告白・(.+)$/)) && NAME_IDS[m[1]]) { id = `confess.${NAME_IDS[m[1]]}`; title = `告白　${m[1]}`; }
      else if ((m = label.match(/^後日談・(.+?)（(結婚|仲間)）$/)) && NAME_IDS[m[1]]) { id = `after.${NAME_IDS[m[1]]}.${m[2] === '結婚' ? 'wed' : 'friend'}`; title = `後日談　${m[1]}（${m[2]}）`; }
      else if (label === 'エピローグ・前半') { id = 'epilogue.open'; title = 'エピローグ（前半）'; }
      else if (label === 'エピローグ・締め') { id = 'epilogue.close'; title = 'エピローグ（締め）'; }
      else if (/^(差し替え|差し込み)・/.test(label)) { id = `frag:${label}`; title = label; }
      else if ((m = label.match(/^支援・(.+?)×(.+?)・([CBAS])$/))) {
        const a = NAME_IDS[m[1]], b = NAME_IDS[m[2]];
        if (!a || !b) { fail(at, `支援会話の名前を読めません: ${label}`); return; }
        kind = 'support'; id = `${pairKey(a, b)}:${m[3]}`; title = `${m[1]} × ${m[2]}　${m[3]}`; extra = { pair: [a, b] };
        if (supports.some(s => s.id === id && !s.bad)) { fail(at, `支援会話 ${label} が二度出てきます`); return; }
      } else if ((m = label.match(/^嫁同士・(\d+)[\s　]+(.+?)「(.+)」$/))) {
        kind = 'wife';
        const names = m[2].split('×'), pairM = names.length >= 2;
        const members = pairM ? names.map(n => NAME_IDS[n.trim()]) : [];
        if (pairM && members.some(x => !x)) { fail(at, `嫁同士の組の名前を読めません: ${m[2]}`); return; }
        const need = pairM ? members.length : /3人/.test(cond) ? 3 : 2;
        const minC = cond.match(/第(\d+)章のクリア後/), maxC = cond.match(/第(\d+)章の開始前/);
        id = `wife.${m[1].padStart(2, '0')}`; title = `${m[3]}`;
        extra = { no: Number(m[1]), group: m[2], members, need, common: !pairM, minCleared: minC ? Number(minC[1]) : undefined, maxCleared: maxC ? Number(maxC[1]) - 1 : undefined };
      } else if ((m = label.match(/^ふたりの時間・(.+?)・(\d+)「(.+)」$/))) {
        const who = NAME_IDS[m[1]];
        if (!who) { fail(at, `ふたりの時間の名前を読めません: ${m[1]}`); return; }
        kind = 'date'; id = `date.${who}.${m[2]}`; title = m[3];
        if (dates.some(s => s.id === id)) { fail(at, `ふたりの時間 ${label} が二度出てきます`); return; }
        const afterM = cond.match(/告白の(\d+)章後/), minC = cond.match(/第(\d+)章のクリア後/);
        if (!/告白の/.test(cond) && !minC) { fail(at, `ふたりの時間の条件を読めません（告白の後 / 告白のN章後 / 第N章のクリア後）: ${cond}`); return; }
        extra = { who, no: Number(m[2]), afterWed: afterM ? Number(afterM[1]) : 0, minCleared: minC ? Number(minC[1]) : undefined };
      } else if ((m = label.match(/^日々・(\d+)「(.+)」$/))) {
        kind = 'daily'; id = `daily.${m[1].padStart(2, '0')}`; title = m[2];
        if (dailies.some(s => s.id === id)) { fail(at, `キャンプの日々 ${label} の番号が二度出てきます`); return; }
        const minC = cond.match(/第(\d+)章のクリア後/);
        if (!minC) { fail(at, `キャンプの日々の条件を読めません（第N章のクリア後）: ${cond}`); return; }
        extra = { no: Number(m[1]), minCleared: Number(minC[1]), skipAbsent: /欠けた仲間の台詞は飛ばす/.test(cond) };
      } else if ((m = label.match(/^食卓・(.+)$/))) {
        kind = 'bit'; id = `meal:${NAME_IDS[m[1]] ?? m[1]}`; title = label;
      } else if ((m = label.match(/^贈り物・(.+?)・(?:好き「(.+)」|(ふつう))$/))) {
        const who = NAME_IDS[m[1]];
        if (!who) { fail(at, `贈り物の名前を読めません: ${m[1]}`); return; }
        if (m[2]) {
          if (GIFT_NAMES.size && !GIFT_NAMES.has(m[2])) { fail(at, `贈り物「${m[2]}」は src/shop.ts の GIFTS にありません（${[...GIFT_NAMES].join(' / ')}）`); return; }
          giftLikes[who] = m[2];
        }
        kind = 'bit'; id = `gift:${who}:${m[2] ? 'like' : 'plain'}`; title = label;
      } else if ((m = label.match(/^戦闘・(.+?)・(隣接|撤退)$/))) {
        const who = NAME_IDS[m[1]];
        if (!who) { fail(at, `戦闘中のひとことの名前を読めません: ${m[1]}`); return; }
        kind = 'bark'; id = `${who}:${m[2] === '隣接' ? 'adj' : 'fall'}`; title = label;
      } else if ((m = label.match(/^個別・(.+?)・(開幕|終幕)$/))) {
        // 仲間の章（design/script-personal.md）：personal.<id>.intro / .outro。chapter 12 = 記録の「仲間の章」。
        const who = NAME_IDS[m[1]];
        if (!who) { fail(at, `仲間の章の名前を読めません: ${m[1]}`); return; }
        id = `personal.${who}.${m[2] === '開幕' ? 'intro' : 'outro'}`; title = `仲間の章　${m[1]}　${m[2]}`; chapter = 12;
      } else if (part) {
        if (label === '序章') { id = 'prologue'; title = part.title; }
        else {
          const m2 = label.match(/^(\d+)章・(開幕|終幕|幕間|戦闘中)(.*)$/);
          if (!m2) { fail(at, `場面の見出しを読めません: ${label}`); return; }
          const rest = m2[3].trim();
          let suffix = '';
          if (m2[2] === '戦闘中') {
            const k = CIRCLED.indexOf(rest[0]);
            if (k < 0) { fail(at, `戦闘中の番号（①など）がありません: ${label}`); return; }
            suffix = String(k + 1);
          }
          id = `ch${m2[1]}.${KIND[m2[2]]}${suffix}`;
          title = `${part.title.replace(/「.*$/, '')}　${m2[2]}${rest}`;
        }
      } else {
        if (lenient) warnings.push(`${at}: 場面の見出しを読めません（読み飛ばします）: ${label}`);
        return;
      }
      if (kind === 'scene' && scenes.some(s => s.id === id)) fail(at, `場面 ${id} が二度出てきます`);
      scene = { id, title, label, cond, part: part?.title, chapter, lines: [], at, ...extra };
      if (kind === 'bit' && bits.some(s => s.id === id)) { fail(at, `${label} が二度出てきます`); return; }
      ({ support: supports, wife: wives, date: dates, bark: barks, daily: dailies, bit: bits }[kind] ?? scenes).push(scene);
      return;
    }
    const h4 = raw.match(/^#### (.+)$/);
    if (h4 && scene?.choice) {
      const head = h4[1].trim();
      if (/^▲?合流$/.test(head)) {
        if (branch < 0) { fail(at, '#### ▲合流 は選択肢の続き（#### ▼…）のあとに書いてください'); return; }
        branch = -2; // the shared tail: every following line goes to the end of every branch
        return;
      }
      const hm = head.match(/^▼?(.+?)(?:[\s　]+絆[+＋](\d+)(?:[（(](.+?)×(.+?)[）)])?)?$/);
      const opt = hm[1].trim();
      const k = scene.choice.options.indexOf(opt);
      if (k < 0) { fail(at, `選択肢「${opt}」は 選択： の行にありません`); return; }
      if (branch === -2) { fail(at, `#### ▲合流 のあとに選択肢の続き（${opt}）は書けません`); return; }
      if (hm[2]) {
        const n = Number(hm[2]);
        if (!(n >= 1 && n <= 20)) { fail(at, `絆の点数は 1〜20 で書いてください: ${hm[2]}`); return; }
        let a, b;
        if (hm[3]) { a = NAME_IDS[hm[3].trim()]; b = NAME_IDS[hm[4].trim()]; if (!a || !b) { fail(at, `絆の組の名前を読めません: ${hm[3]}×${hm[4]}`); return; } }
        else if (scene.pair) [a, b] = scene.pair;
        else if (scene.who) [a, b] = ['rudeus', scene.who];
        else { fail(at, `絆+${n} の組を（名前×名前）で書いてください`); return; }
        scene.choice.bonds ??= scene.choice.options.map(() => null);
        scene.choice.bonds[k] = { a, b, n };
      }
      branch = k;
      return;
    }
    if (/^#/.test(raw)) { scene = null; branch = -1; return; }
    if (!scene) return;
    const bgm = raw.match(/^BGM[：:][\s　]*(\S+)[\s　]*$/);
    if (bgm) {
      const name = BGM_WORD[bgm[1]] ?? bgm[1];
      if (name !== 'none' && name !== 'keep' && !BGM.has(name)) { fail(at, `曲名「${bgm[1]}」は曲リストにありません（${[...BGM].join(' / ')} / なし / そのまま）`); return; }
      if (!scene.lines.length && branch < 0 && scene.bgm === undefined) scene.bgm = name;
      else if (name !== 'keep') target().push({ who: '', text: '', bgm: name });
      return;
    }
    const bg = raw.match(/^背景[：:][\s　]*(\S+)[\s　]*$/);
    if (bg) {
      const name = bg[1] === 'なし' ? 'none' : bg[1];
      if (name !== 'none' && !/^[a-z0-9_]+$/.test(name)) { fail(at, `背景の名前「${bg[1]}」は英小文字・数字・_ で書いてください`); return; }
      if (!scene.lines.length && branch < 0 && scene.bg === undefined) scene.bg = name;
      else target().push({ who: '', text: '', bg: name });
      return;
    }
    const cg = raw.match(/^一枚絵[：:][\s　]*(\S+)[\s　]*$/);
    if (cg) {
      if (!/^[a-z0-9_]+$/.test(cg[1])) { fail(at, `一枚絵の名前「${cg[1]}」は英小文字・数字・_ で書いてください`); return; }
      target().push({ who: '', text: '', cg: cg[1] });
      return;
    }
    const ch = raw.match(/^選択[：:](.+)$/);
    if (ch) {
      const options = ch[1].split('｜').map(t => t.trim()).filter(Boolean);
      if (options.length < 2) { fail(at, '選択肢は「選択：A｜B」の形で2つ以上書いてください'); return; }
      if (scene.choice) { fail(at, '選択：は1つの場面に1か所までです'); return; }
      if (kind_of(scene) === 'bit' || kind_of(scene) === 'bark') { fail(at, '食卓・贈り物・戦闘中のひとことに選択：は書けません'); return; }
      scene.choice = { options, branches: options.map(() => []) };
      return;
    }
    if (!raw.includes('｜')) return;
    const a = raw.indexOf('｜'), b = raw.indexOf('｜', a + 1);
    if (b < 0) { fail(at, '「話者｜表情｜本文」の形になっていません'); return; }
    const c = raw.indexOf('｜', b + 1);
    const who = raw.slice(0, a).trim(), face = raw.slice(a + 1, b).trim(), text = c < 0 ? raw.slice(b + 1) : raw.slice(b + 1, c);
    let fx;
    if (c >= 0) {
      fx = {};
      for (const w of raw.slice(c + 1).split(/[・、,，]/).map(t => t.trim()).filter(Boolean)) {
        const d = FX_WORDS[w];
        if (!d) { errors.push(`${at}: 演出「${w}」は使えません（${Object.keys(FX_WORDS).join(' ')}）`); return; }
        if (fx[d.key]) { errors.push(`${at}: 演出の${FX_KIND[d.key]}が2つあります（${w}）。1行に動き・効果音・画面を1つずつまで`); return; }
        fx[d.key] = d.value;
      }
      if (!Object.keys(fx).length) { errors.push(`${at}: 4つ目の欄（演出）が空です`); return; }
      if (fx.mo && face === '-') { errors.push(`${at}: 立ち絵のない行（表情 -）に動き「${raw.slice(c + 1).trim()}」は付けられません`); return; }
    }
    if (!who) { fail(at, '話者がありません'); return; }
    if (face !== '-' && !FACES.has(face)) { fail(at, `表情「${face}」は使えません（normal/smile/angry/sad/dere/-）`); return; }
    if (!text.trim()) { fail(at, '本文がありません'); return; }
    const line = { who: who === '（地の文）' ? '' : who, text };
    if (face !== '-') line.face = face;
    else if (line.who) line.art = false; // 立ち絵を出さない
    if (fx) line.fx = fx;
    target().push(line);
  });
}
/** A finished scene's problem: support documents drop the scene with a warning, others fail the build. */
const fail0 = (s, msg) => { if (/script-supports-/.test(s.at)) { warnings.push(`${s.at}: ${msg}（この場面は読み飛ばします）`); s.bad = true; } else errors.push(`${s.at}: ${msg}`); };
const hasText = s => s.lines.some(l => l.text) || s.choice?.branches.some(b => b.some(l => l.text));
for (const s of scenes) if (!hasText(s)) errors.push(`${s.id}: 台詞がありません`);
for (const s of scenes) if (s.choice && s.choice.branches.some(b => !b.some(l => l.text))) errors.push(`${s.id}: 選択肢の続き（#### ▼…）が空です`);
for (const s of [...dates, ...barks, ...dailies, ...bits]) if (!hasText(s)) errors.push(`${s.at}: 台詞がありません`);
// キャンプの日々：台詞を話す仲間（CAST にいる人）が、その場面に必要な仲間。
for (const s of dailies) s.members = [...new Set([...s.lines, ...(s.choice?.branches.flat() ?? [])].map(l => NAME_IDS[l.who]).filter(Boolean))];
// 章間の会話の選択：続きが空の選択肢は失敗（告白の場面と同じ扱い）。
for (const s of [...supports, ...wives, ...dates, ...dailies]) if (s.choice && !s.bad && s.choice.branches.some(b => !b.some(l => l.text))) fail0(s, '選択肢の続き（#### ▼…）が空です');
dailies.sort((a, b) => a.no - b.no);
for (const s of [...supports, ...wives]) if (!s.bad && !hasText(s)) { warnings.push(`${s.at}: 台詞がありません（この場面は読み飛ばします）`); s.bad = true; }
for (const s of scenes) if (s.bgm === undefined && !s.id.startsWith('frag:')) warnings.push(`${s.id}: BGM の指定がありません（直前の曲が続きます）`);
if (warnings.length) console.warn('build-script: ' + warnings.join('\n  '));
if (errors.length) { console.error('build-script: 脚本の読み込みに失敗しました\n' + errors.join('\n')); process.exit(1); }

const q = v => JSON.stringify(v);
const sceneBody = s => `{\n    title: ${q(s.title)}, chapter: ${s.chapter},\n    cond: ${q(s.cond)},${s.bgm && s.bgm !== 'keep' ? ` bgm: ${q(s.bgm)},` : ''}${s.bg ? ` bg: ${q(s.bg)},` : ''}\n    lines: [\n${s.lines.map(l => `      ${q(l)},`).join('\n')}\n    ],${s.choice ? `\n    choice: ${q(s.choice)},` : ''}\n  }`;
const okSupports = supports.filter(s => !s.bad), okWives = wives.filter(s => !s.bad).sort((a, b) => a.no - b.no);
const okDates = dates; // screenplay order (each partner's scenes in number order)
const out = `// Generated by tools/build-script.mjs from ${files.map(f => `${SRC_DIR}/${f}`).join(', ')}. Do not edit by hand:
// change the screenplay and run \`npm run build\` (or \`npm run check\`).
import type { Line } from '../data';

/**
 * One scene of the screenplay. chapter 0 = 序章, 11 = 告白・後日談・エピローグ. cond = the screenplay's 条件 (for reference;
 * triggers live in the chapter data). bgm = the track the scene starts with ('none' = silence; absent = keep what is
 * playing). bg = the background it starts with ('none' or absent = over the map). Lines with no text are cues (bgm / bg / cg).
 * choice = the player's choice at the end of the lines: branches[k] plays after options[k] (a shared tail written after
 * #### ▲合流 is already copied into every branch). bonds[k] = support points that option adds once (章間の会話).
 */
export interface ChoiceBond { a: string; b: string; n: number }
export interface Choice { options: string[]; branches: Line[][]; bonds?: (ChoiceBond | null)[] }
export interface Scene { title: string; chapter: number; cond: string; bgm?: string; bg?: string; lines: Line[]; choice?: Choice }
export type SceneId =
${scenes.map(s => `  | ${q(s.id)}`).join('\n')};
/** Scene ids in screenplay order. */
export const SCENE_ORDER: SceneId[] = [${scenes.map(s => q(s.id)).join(', ')}];
export const SCENES: Record<SceneId, Scene> = {
${scenes.map(s => `  ${q(s.id)}: ${sceneBody(s)},`).join('\n')}
};
/** Support conversations from design/script-supports-*.md, keyed \`<pairKey>:<rank>\` (pairKey = the two ids sorted, joined by +). */
export const SUPPORT_SCENES: Record<string, Scene> = {
${okSupports.map(s => `  ${q(s.id)}: ${sceneBody(s)},`).join('\n')}
};
/**
 * 嫁同士の会話（design/script-supports-wives.md）。members = その2人が結婚していると見られる（common = 共通台本で、
 * 結婚している相手が need 人以上のとき。結婚していない候補の行は飛ばす）。minCleared / maxCleared = 見られる章間の範囲（camp.cleared）。
 */
export interface WifeTalk { id: string; no: number; group: string; members: string[]; need: number; common: boolean; minCleared?: number; maxCleared?: number; scene: Scene }
export const WIFE_TALKS: WifeTalk[] = [
${okWives.map(s => `  { id: ${q(s.id)}, no: ${s.no}, group: ${q(s.group)}, members: ${q(s.members)}, need: ${s.need}, common: ${s.common},${s.minCleared !== undefined ? ` minCleared: ${s.minCleared},` : ''}${s.maxCleared !== undefined ? ` maxCleared: ${s.maxCleared},` : ''} scene: ${sceneBody(s)} },`).join('\n')}
];
/**
 * ふたりの時間（design/script-romance.md）：告白で結ばれた相手 who との短い場面。no = その相手の中の順番（一つ前を見たあとで解放）。
 * afterWed = 告白に応えた章間から何章クリアした後か。minCleared = この章のクリア後から（camp.cleared）。
 */
export interface DateTalk { id: string; who: string; no: number; afterWed: number; minCleared?: number; scene: Scene }
export const DATE_TALKS: DateTalk[] = [
${okDates.map(s => `  { id: ${q(s.id)}, who: ${q(s.who)}, no: ${s.no}, afterWed: ${s.afterWed},${s.minCleared !== undefined ? ` minCleared: ${s.minCleared},` : ''} scene: ${sceneBody(s)} },`).join('\n')}
];
/**
 * キャンプの日々（design/script-camp.md）：天幕の複数人の掛け合い。minCleared = この章のクリア後から。members = 台詞を話す仲間
 * （全員が名簿にいて離脱していないときに見られる）。skipAbsent = 離脱した仲間がいても見られ、その人の行を飛ばす。
 */
export interface DailyTalk { id: string; no: number; minCleared: number; members: string[]; skipAbsent: boolean; scene: Scene }
export const DAILY_TALKS: DailyTalk[] = [
${dailies.map(s => `  { id: ${q(s.id)}, no: ${s.no}, minCleared: ${s.minCleared}, members: ${q(s.members)}, skipAbsent: ${s.skipAbsent}, scene: ${sceneBody(s)} },`).join('\n')}
];
/** 天幕の食卓・贈り物の台詞（design/script-camp.md）：\`meal:<id|名前>\`、\`gift:<id>:like|plain\`。 */
export const CAMP_LINES: Record<string, Line[]> = {
${bits.map(s => `  ${q(s.id)}: [\n${s.lines.map(l => `    ${q(l)},`).join('\n')}\n  ],`).join('\n')}
};
/** 仲間ごとの好きな贈り物（src/shop.ts の GIFTS の名前）。 */
export const GIFT_LIKES: Record<string, string> = ${q(giftLikes)};
/** 戦闘中のひとこと（design/script-romance.md）。\`<id>:adj\` = ルーデウスと隣り合って戦った、\`<id>:fall\` = 倒れた。 */
export const BATTLE_BARKS: Record<string, Line[]> = {
${barks.map(s => `  ${q(s.id)}: [\n${s.lines.map(l => `    ${q(l)},`).join('\n')}\n  ],`).join('\n')}
};
`;
mkdirSync('src/script', { recursive: true });
let old = '';
try { old = readFileSync(OUT, 'utf8'); } catch { /* first run */ }
if (old !== out) writeFileSync(OUT, out);
const all = [...scenes, ...okSupports, ...okWives, ...okDates, ...barks, ...dailies, ...bits];
const allLines = s => [...s.lines, ...(s.choice?.branches.flat() ?? [])];
console.log(`build-script: ${scenes.length} scenes, ${okSupports.length} support talks, ${okWives.length} wife talks, ${okDates.length} date talks, ${dailies.length} camp talks, ${bits.length} camp bits, ${barks.length} battle lines, ${all.reduce((n, s) => n + allLines(s).filter(l => l.text).length, 0)} lines, ${all.reduce((n, s) => n + (s.bg && s.bg !== 'none' ? 1 : 0) + allLines(s).filter(l => l.bg && l.bg !== 'none').length, 0)} backgrounds, ${all.reduce((n, s) => n + allLines(s).filter(l => l.cg).length, 0)} event pictures, ${all.reduce((n, s) => n + allLines(s).filter(l => l.fx).length, 0)} staged lines → ${OUT}${old === out ? ' (unchanged)' : ''}`);
