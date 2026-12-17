// 先読み：章で使う絵（地図・マップの人物・会話の立ち絵と背景）と曲を、使う前に裏で読んでおく。
//
// - 起動時はタイトルの絵だけを先に読み、それが届いてから（または少し待ってから）最初に遊ぶ章の分を読む。
// - 章間のキャンプにいるあいだに、次の章の分を読む。
// - どれも低い優先度で、失敗しても何もしない（使うときに読み直し、届かなければコード描画・合成音で続く）。
// - 曲は fetch でブラウザのキャッシュに入れておく（file:// では fetch が使えないので何もしない）。
import { CLASSES, chapterDef, hasChapter, type EnemyDef, type Line } from '../data';
import { SCENES, type SceneId } from '../script/scenes';
import { chooseMapTrack } from '../audio/map-track';
import { fileUrl } from '../audio/engine';
import { bgUrl, eventUrl, idForName, loadUnitArtFor, mapArtUrl, portraitUrl, prefetchImage, whenArt, type Face } from './art';
import { imageKey } from './units';

const fast = () => typeof window !== 'undefined' && !!(window as any).__fast;

/** Pictures (portraits, backgrounds, event pictures) used by these lines. */
export function linesArt(lines: Line[], bg?: string): string[] {
  const out = new Set<string>();
  if (bg && bg !== 'none') { const u = bgUrl(bg); if (u) out.add(u); }
  for (const l of lines) {
    const id = idForName(l.who);
    if (id && l.art !== false) { const u = portraitUrl(id, (l.face ?? 'normal') as Face); if (u) out.add(u); }
    if (l.bg && l.bg !== 'none') { const u = bgUrl(l.bg); if (u) out.add(u); }
    if (l.cg) { const u = eventUrl(l.cg); if (u) out.add(u); }
  }
  return [...out];
}

const sceneOf = (id: string | undefined) => (id ? SCENES[id as SceneId] : undefined);
const enemyKey = (e: EnemyDef) => imageKey({ team: 'red', id: e.cls, cls: e.cls, boss: !!e.boss, name: e.boss ?? (e.prefix ?? '野盗の') + (CLASSES[e.cls]?.name ?? '') } as Parameters<typeof imageKey>[0]);

/** What chapter `index` (0-based) needs: pictures, map sprites (image keys) and tracks. `story` adds the prologue (new game). */
export function chapterAssets(index: number, story = false) {
  const ch = chapterDef(index);
  const images = new Set<string>(), sprites = new Set<string>(), tracks = new Set<string>();
  if (!ch) return { images: [] as string[], sprites: [] as string[], tracks: [] as string[] };
  const map = mapArtUrl(index + 1); if (map) images.add(map);
  for (const p of ch.players) sprites.add(p.id);
  const foes = [...ch.enemies, ...(ch.reinforce ?? []).flatMap(r => r.units), ...(ch.stages ?? []).flatMap(s => [...(s.enemies ?? []), ...(s.reinforce ?? []).flatMap(r => r.units)])];
  for (const e of foes) sprites.add(enemyKey(e));
  for (const s of ch.stages ?? []) for (const a of s.allies ?? []) sprites.add(a.id);
  // Conversations before and during the battle (the closing ones are read when the battle is won).
  const ids = [...(story && ch.prologue ? [ch.prologue] : []), ch.intro, ...(ch.talks ?? []).map(t => t.scene), ...(ch.stages ?? []).map(s => s.talk)];
  for (const id of ids) {
    const sc = sceneOf(id); if (!sc) continue;
    for (const u of linesArt(sc.lines, sc.bg)) images.add(u);
  }
  // Music (about 1MB a track, so only two): the track the first conversation opens with, and the map's own track.
  // The others stream when they start, as before.
  const open = sceneOf(story && ch.prologue ? ch.prologue : ch.intro);
  const cue = open?.bgm ?? open?.lines.find(l => l.bgm)?.bgm;
  if (cue && cue !== 'none') tracks.add(cue);
  tracks.add(chooseMapTrack(index + 1, 'blue', false, ch.bgm));
  return { images: [...images], sprites: [...sprites], tracks: [...tracks] };
}

const fetched = new Set<string>();
/** Puts a delivered track into the browser cache (no-op without a file, on file://, or in automated tests). */
export function prefetchTrack(name: string) {
  const url = fileUrl(name);
  if (!url || fetched.has(url) || fast() || typeof fetch === 'undefined' || location.protocol === 'file:') return;
  fetched.add(url);
  fetch(url, { priority: 'low' } as RequestInit).then(r => r.arrayBuffer()).catch(() => { fetched.delete(url); });
}

/** Test log: chapters read ahead (index, and why). */
export const prefetchLog: { index: number; story: boolean }[] = [];
/** Reads chapter `index` ahead: pictures and sprites at low priority, then (once they are in, or after a while) its tracks. */
export function prefetchChapter(index: number, story = false) {
  if (!hasChapter(index)) return;
  prefetchLog.push({ index, story });
  const a = chapterAssets(index, story);
  loadUnitArtFor(a.sprites, true);
  for (const u of a.images) prefetchImage(u);
  void whenArt(a.images, 20000).then(() => { for (const t of a.tracks) prefetchTrack(t); });
}
