// Character art: which picture belongs to whom, and loading it.
//
// Pictures live next to play/index.html (play/assets/…) and are listed in art-manifest.ts, so the game never asks
// for a file that does not exist. They are loaded with Image elements (works from file:// and static hosting).
// Until a picture has loaded, or if it fails, callers get null and keep drawing the vector figure.
import { BG_ART, EVENT_ART, MAP_ART, PORTRAIT_ART, UNIT_ART, type Face } from '../art-manifest';
import { CAST, CHARS } from '../data';
import { idForName } from './who';
import { imageKey, setUnitImage, type UnitLike } from './units';

export type { Face };

const images = new Map<string, HTMLImageElement>();
const failed = new Set<string>();
/** Starts loading a picture once; `ready` reports whether it decoded. `low` = a read-ahead (yields to what is on screen). */
function load(url: string, done?: (img: HTMLImageElement) => void, low = false) {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    if (low) (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
    img.onload = () => done?.(img!);
    img.onerror = () => { failed.add(url); };
    img.src = url;
    images.set(url, img);
  } else if (done && img.complete && img.naturalWidth > 0) done(img);
  return img;
}
const ready = (img: HTMLImageElement | undefined) => !!img && img.complete && img.naturalWidth > 0;

/** Loads every map sprite (about 0.7MB). Each one replaces its vector figure as soon as it arrives. */
export function loadUnitArt() {
  for (const [k, url] of Object.entries(UNIT_ART)) load(url, img => setUnitImage(k, img));
}
/**
 * Loads the map sprites with these image keys (render/units.ts imageKey) only: the ones a chapter uses. Until one
 * arrives (or if it fails) the vector figure is drawn. `low` = a read-ahead.
 */
export function loadUnitArtFor(keys: Iterable<string>, low = false) {
  for (const k of keys) { const url = UNIT_ART[k]; if (url) load(url, img => setUnitImage(k, img), low); }
}
/** Starts reading a picture ahead of time at low priority (the chapter after the camp, the next conversation). */
export function prefetchImage(url: string | null | undefined) { if (url) load(url, undefined, true); }
/** Whether every picture has arrived or failed (nothing left to wait for). Pictures not asked for yet count as waiting. */
export const artSettled = (urls: string[]) => urls.every(u => failed.has(u) || ready(images.get(u)));
/**
 * Waits until these pictures have arrived or failed, at most `ms` (a slow line never stops the game: what is missing
 * is drawn by code, or shows a gradient, until it arrives).
 */
export function whenArt(urls: string[], ms: number): Promise<void> {
  const each = urls.map(u => new Promise<void>(res => {
    const img = load(u);
    if (ready(img) || failed.has(u)) return res();
    img.addEventListener('load', () => res(), { once: true });
    img.addEventListener('error', () => res(), { once: true });
  }));
  return Promise.race([Promise.all(each).then(() => {}), new Promise<void>(r => setTimeout(r, ms))]);
}

// ---------- who is who ----------
export { idForName };
/** Character id behind a map unit: cast members by id, named enemies (bosses) by name. */
export function idForUnit(u: UnitLike): string | null {
  // The enemy's face remains hidden until the screenplay reveals his identity after the final battle.
  if (u.team === 'red' && u.boss && u.name === '使徒') return null;
  if (u.team !== 'red' && (CHARS[u.id] || CAST[u.id])) return u.id;
  return u.boss || u.team !== 'red' ? idForName(u.name) ?? (PORTRAIT_ART[u.id] ? u.id : null) : null;
}

// ---------- portraits ----------
/**
 * URL of a portrait; a missing expression falls back to smile for dere (not drawn for everyone yet), then to normal.
 * null when the character has none.
 */
export function portraitUrl(id: string | null, face: Face = 'normal'): string | null {
  const p = id ? PORTRAIT_ART[id] : undefined;
  return p?.[face] ?? (face === 'dere' ? p?.smile : undefined) ?? p?.normal ?? null;
}
export const hasPortrait = (id: string | null) => !!portraitUrl(id);
/** Starts loading portraits ahead of time (a conversation's speakers) so face changes do not flicker. */
export function preloadPortrait(id: string | null, face: Face = 'normal') { const u = portraitUrl(id, face); if (u) load(u); }
/** The portrait as a decoded image, or null while loading / after a failure. */
export function portraitImage(id: string | null, face: Face = 'normal'): HTMLImageElement | null {
  const u = portraitUrl(id, face); if (!u) return null;
  const img = load(u); return ready(img) ? img : null;
}
export const portraitFailed = (id: string | null, face: Face = 'normal') => { const u = portraitUrl(id, face); return !u || failed.has(u); };

/** The map sprite URL for a unit (for HTML panels), or null. */
export function spriteUrl(u: UnitLike): string | null { return UNIT_ART[imageKey(u)] ?? null; }

/**
 * Where the face sits in each portrait (fractions of width / height): the point between the eyes and the mouth.
 * Measured on the normal faces; the other expressions share the framing.
 */
const FACE_AT: Record<string, [number, number]> = {
  apostle: [0.47, 0.345], ariel: [0.5, 0.365], cliff: [0.48, 0.365], dolgan: [0.5, 0.335], elinalise: [0.5, 0.325],
  eris: [0.53, 0.365], gaz: [0.5, 0.315], ghislaine: [0.52, 0.365], isolde: [0.53, 0.325], linia: [0.5, 0.415],
  lotta: [0.5, 0.345], luke: [0.5, 0.335], mercboss: [0.5, 0.365], orsted: [0.5, 0.335], paul: [0.48, 0.335],
  perugius: [0.5, 0.335], pursena: [0.5, 0.395], roxy: [0.52, 0.415], rudeus: [0.5, 0.365], ruijerd: [0.52, 0.335],
  sara: [0.5, 0.365], sylphiette: [0.5, 0.375], zanoba: [0.5, 0.335],
};
const esc = (t: string) => t.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));
/**
 * A face badge for HTML panels: the portrait cropped around the face, or (generic enemies) the upper body of the
 * map sprite. Empty string when there is no art; a picture that fails to load removes itself.
 */
export function faceHtml(u: UnitLike, cls = '', face: Face = 'normal'): string {
  const id = idForUnit(u);
  let url = portraitUrl(id, face);
  if (url) { load(url); if (failed.has(url)) url = null; } // known-missing files are not asked for again
  const team = u.team === 'red' ? 'red' : 'blue';
  if (url) {
    const [fx, fy] = FACE_AT[id!] ?? [0.5, 0.36];
    return `<span class="face ${team} ${cls}" style="--fx:${fx};--fy:${fy}"><img src="${esc(url)}" alt="" onerror="this.parentNode.classList.add('none');this.remove()"></span>`;
  }
  const sp = spriteUrl(u);
  if (sp && !failed.has(sp)) return `<span class="face sprite ${team} ${cls}"><img src="${esc(sp)}" alt="" onerror="this.parentNode.classList.add('none');this.remove()"></span>`;
  return '';
}

// ---------- backgrounds and event pictures ----------
/** URL of a conversation background (assets/backgrounds/<name>), or null when it has not been delivered. */
export const bgUrl = (name: string | undefined) => (name && BG_ART[name]) || null;
/** URL of an event picture (assets/events/<name>), or null when it has not been delivered. */
export const eventUrl = (name: string | undefined) => (name && EVENT_ART[name]) || null;
/** Starts loading a background or event picture ahead of time. */
export function preloadWide(url: string | null) { if (url) load(url); }
/** Colours (top, bottom) standing in for backgrounds not delivered yet, by mood of the name; others get a hue from the name. */
const BG_TONES: [RegExp, string, string][] = [
  [/night|void/, '#1c2348', '#0b0d1c'], [/sunset|dusk/, '#a2533f', '#2b1a33'], [/forest|residue/, '#2f5a3a', '#101d16'],
  [/river/, '#2f6a7a', '#0f2129'], [/hill|grass|village|camp_day/, '#6f9fc8', '#3d5a34'], [/inside|tent|home/, '#6a4a32', '#1e140e'],
  [/labyrinth|ruin|memorial/, '#4a4656', '#16141c'], [/sky|fortress|noble|city/, '#5d79a8', '#2a2f4a'],
];
/** A CSS gradient used when a background or event picture is missing, so a conversation never stops on it. */
export function fallbackGradient(name: string): string {
  const t = BG_TONES.find(([re]) => re.test(name));
  if (t) return `linear-gradient(to bottom, ${t[1]}, ${t[2]})`;
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(to bottom, hsl(${h} 32% 34%), hsl(${(h + 30) % 360} 30% 10%))`;
}

// ---------- painted map backgrounds ----------
/** URL of the painted map for a chapter (1–10, assets/maps/chNN), or null when the chapter is drawn by code. */
export const mapArtUrl = (chapter: number) => MAP_ART[`ch${String(chapter).padStart(2, '0')}`] ?? null;
/** Loads a painted map; resolves with the decoded picture, or null when it fails (the caller keeps the drawn map). */
export function loadMapArt(url: string): Promise<HTMLImageElement | null> {
  return new Promise(res => {
    const img = load(url);
    if (ready(img)) return res(img);
    if (failed.has(url)) return res(null);
    img.addEventListener('load', () => res(img.naturalWidth > 0 ? img : null), { once: true });
    img.addEventListener('error', () => res(null), { once: true });
  });
}
