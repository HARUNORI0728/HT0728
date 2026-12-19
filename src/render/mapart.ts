// Painted map backgrounds (assets/maps/chNN.png) and the marks that show where the rules' tiles are.
//
// A painted map is a redrawing of the code-drawn map (design/map-guides/chNN-guide.png) with the same layout. It is
// stretched over the whole map (columns × rows tiles), so tile (x, y) of the rules is always the same rectangle of the
// picture. Tiles that change during a chapter (6章の柵, 8章の崩落, 9章の城門) are covered with the code-drawn tile.
import { TERRAIN } from '../data';
import { T, type C2D } from './common';

/**
 * The terrain layer from a painted map: the picture stretched over cols × rows tiles at `scale` backing pixels per
 * map pixel, then each tile in `changed` copied from `auto` (the code-drawn layer of the current map, same size).
 */
export function paintedLayer(img: CanvasImageSource, cols: number, rows: number, scale: number, auto: HTMLCanvasElement | null, changed: [number, number][], after: AfterPatch[] = []) {
  const c = document.createElement('canvas');
  c.width = Math.round(cols * T * scale); c.height = Math.round(rows * T * scale);
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  // 地形が変わったマスのうち、絵（terrain-after）があるものはその切り出しで描き、残りはコードの描画を写す
  const drawn = new Set<string>();
  for (const p of after) {
    const tiles = changed.filter(([x, y]) => p.keys.has(x + ',' + y));
    if (!tiles.length) continue;
    drawAfter(g, scale, p, tiles);
    for (const [x, y] of tiles) drawn.add(x + ',' + y);
  }
  if (auto) for (const [x, y] of changed) {
    if (drawn.has(x + ',' + y)) continue;
    const s = T * scale, px = Math.round(x * s), py = Math.round(y * s), w = Math.round((x + 1) * s) - px, h = Math.round((y + 1) * s) - py;
    g.drawImage(auto, px, py, w, h, px, py, w, h);
  }
  return c;
}

/**
 * 地形が変わったマスの絵（assets/maps/terrain-after.png、1536×1024、512 幅の帯が3枚）の使い方。chapter = 本編の章番号（1〜）、
 * to = その章の terrainChanges の変化先。rect = 帯の中で使う範囲（元絵の px）。
 * fit：章の変化するマス全部（その to の terrainChanges の和）の外接矩形（AFTER_PAD だけ広げる）を、rect の中に縦横比を保って
 *      最大に収めた範囲へ対応させる。マスごとに絵の別の場所を使い、隣り合う変化マスの間は絵がつながる（継ぎ目なし）。
 * scatter：広い崩落用。マスごとに rect の中の別の場所（マスの位置から決まる。毎回同じ）を 1マス = tilePx（元絵の px）で切り出し、
 *      縁をぼかして重ねる（下地に rect をそのまま敷き詰めた模様。帯の継ぎ目は上に重ねたマスの絵で隠れる）。
 * tone = 切り出しに掛ける ctx.filter（描いた地図の色味に寄せる。雪の9章・暗い迷宮の8章）。
 * 変化していないマスとの境目は、マスより少し広く描いて縁をぼかす（ctx.filter の blur が使えるとき）。
 */
export interface AfterSpec { chapter: number; to: string; mode: 'fit' | 'scatter'; rect: [number, number, number, number]; tilePx?: number; tone?: string }
export const AFTER_SPECS: AfterSpec[] = [
  // 第6章の柵が壊れる（7ターン目、(13,11)(13,12) → 廃墟）：中央の帯の、杭と石の散らばる草地
  { chapter: 6, to: 'U', mode: 'fit', rect: [560, 120, 420, 860], tone: 'saturate(.9)' },
  // 第8章の崩落（4・7・10ターン目、坑道の帯 → 岩壁）：右の帯の岩
  { chapter: 8, to: 'Q', mode: 'scatter', rect: [1028, 4, 504, 1016], tilePx: 170, tone: 'brightness(.62) saturate(.7) contrast(1.05)' },
  // 第9章の城門が開く（後半の頭、(11..13,7) → 道）：左の帯の下半分（旗と柱のない所）の道
  { chapter: 9, to: 'R', mode: 'fit', rect: [130, 640, 270, 330], tone: 'saturate(.45) brightness(1.04) contrast(.92)' },
];
/** 変化マスの外側へ広げて描く幅（マス）。 */
export const AFTER_PAD = 0.22;
/** paintedLayer に渡す1章ぶんの絵：対象のマス（keys）と、fit のときの外接矩形（area、マス）。 */
export interface AfterPatch { img: CanvasImageSource; spec: AfterSpec; keys: Set<string>; area: [number, number, number, number] }
/** 章の terrainChanges から、この章の地形変化の絵（無ければ空）。 */
export function afterPatches(img: CanvasImageSource | null, chapter: number, changes: { tiles: [number, number][]; to: string }[] = []): AfterPatch[] {
  if (!img) return [];
  return AFTER_SPECS.filter(sp => sp.chapter === chapter).flatMap(spec => {
    const tiles = changes.filter(c => c.to === spec.to).flatMap(c => c.tiles);
    if (!tiles.length) return [];
    const xs = tiles.map(t => t[0]), ys = tiles.map(t => t[1]);
    return [{ img, spec, keys: new Set(tiles.map(([x, y]) => x + ',' + y)), area: [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1] as [number, number, number, number] }];
  });
}
/** マスの位置から決まる 0〜1 の値（同じマスはいつも同じ場所を切り出す）。 */
const hash01 = (x: number, y: number, k: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
/** 変化したマス `tiles` を絵で描く（縁はぼかして周りの描いた地図になじませる）。 */
function drawAfter(g: CanvasRenderingContext2D, scale: number, p: AfterPatch, tiles: [number, number][]) {
  const s = T * scale, pad = AFTER_PAD;
  const bx0 = Math.min(...tiles.map(t => t[0])) - pad, by0 = Math.min(...tiles.map(t => t[1])) - pad;
  const bx1 = Math.max(...tiles.map(t => t[0])) + 1 + pad, by1 = Math.max(...tiles.map(t => t[1])) + 1 + pad;
  const W = Math.ceil((bx1 - bx0) * s), H = Math.ceil((by1 - by0) * s);
  const patch = document.createElement('canvas'); patch.width = W; patch.height = H;
  const pg = patch.getContext('2d')!;
  pg.imageSmoothingEnabled = true; pg.imageSmoothingQuality = 'high';
  const [rx, ry, rw, rh] = p.spec.rect;
  if (p.spec.mode === 'fit') {
    // the chapter's whole changing area (padded) ↔ the largest box of the same shape inside rect
    const ax0 = p.area[0] - pad, ay0 = p.area[1] - pad, aw = p.area[2] - p.area[0] + pad * 2, ah = p.area[3] - p.area[1] + pad * 2;
    const k = Math.min(rw / aw, rh / ah), ox = rx + (rw - aw * k) / 2, oy = ry + (rh - ah * k) / 2;
    pg.drawImage(p.img, ox + (bx0 - ax0) * k, oy + (by0 - ay0) * k, (bx1 - bx0) * k, (by1 - by0) * k, 0, 0, W, H);
  } else {
    // a base of the band laid as a plain pattern, then each tile's own cut (from a place picked by its position) with soft edges
    const px = p.spec.tilePx ?? 200, k = s / px;
    const band = document.createElement('canvas'); band.width = rw; band.height = rh;
    band.getContext('2d')!.drawImage(p.img, rx, ry, rw, rh, 0, 0, rw, rh);
    const pat = pg.createPattern(band, 'repeat');
    if (pat) { pat.setTransform(new DOMMatrix().translate(-bx0 * s, -by0 * s).scale(k)); pg.fillStyle = pat; pg.fillRect(0, 0, W, H); }
    const m = pad * 1.6, cut = px * (1 + m * 2), cw = Math.ceil(s * (1 + m * 2));
    const piece = document.createElement('canvas'); piece.width = piece.height = cw;
    const qg = piece.getContext('2d')!;
    const order = [...tiles].sort((a, b) => hash01(a[0], a[1], 3) - hash01(b[0], b[1], 3)); // no fixed direction to the overlaps
    for (const [x, y] of order) {
      const sx = rx + hash01(x, y, 1) * Math.max(0, rw - cut), sy = ry + hash01(x, y, 2) * Math.max(0, rh - cut);
      qg.globalCompositeOperation = 'source-over'; qg.clearRect(0, 0, cw, cw);
      qg.drawImage(p.img, sx, sy, cut, cut, 0, 0, cw, cw);
      const r = cw / 2, grad = qg.createRadialGradient(r, r, r * 0.45, r, r, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(0.7, 'rgba(0,0,0,.85)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
      qg.globalCompositeOperation = 'destination-in'; qg.fillStyle = grad; qg.fillRect(0, 0, cw, cw);
      pg.drawImage(piece, (x - m - bx0) * s, (y - m - by0) * s, cw, cw);
    }
  }
  if (p.spec.tone && 'filter' in pg) { // the map's own colours (snow, a dark cave)
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const tg = t.getContext('2d')!; tg.filter = p.spec.tone; tg.drawImage(patch, 0, 0);
    pg.clearRect(0, 0, W, H); pg.drawImage(t, 0, 0);
  }
  // the mask: the changed tiles, a little wider, blurred (where ctx.filter works; otherwise exactly the tiles)
  const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
  const mg = mask.getContext('2d')!;
  const soft = 'filter' in mg, grow = soft ? pad * s * 0.55 : 0;
  mg.fillStyle = '#fff';
  for (const [x, y] of tiles) mg.fillRect((x - bx0) * s - grow, (y - by0) * s - grow, s + grow * 2, s + grow * 2);
  pg.globalCompositeOperation = 'destination-in';
  if (soft) pg.filter = `blur(${Math.max(1, pad * s * 0.35)}px)`;
  pg.drawImage(mask, 0, 0);
  pg.filter = 'none'; pg.globalCompositeOperation = 'source-over';
  g.drawImage(patch, Math.round(bx0 * s), Math.round(by0 * s));
}

/** Tiles whose terrain differs between two maps of the same size (the chapter's start and now). */
export function changedTiles(from: string[], now: string[]): [number, number][] {
  const out: [number, number][] = [];
  for (let y = 0; y < now.length; y++) for (let x = 0; x < now[y].length; x++) if (from[y]?.[x] !== now[y][x]) out.push([x, y]);
  return out;
}

/**
 * Thin tile lines over the map (map pixels; the caller's transform maps them to the screen), for the tiles
 * x0..x1 × y0..y1 (inclusive). A dark line with a light edge, so it reads on grass, water and stone alike.
 */
export function drawGrid(c: C2D, x0: number, y0: number, x1: number, y1: number, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  const path = new Path2D();
  for (let x = x0; x <= x1 + 1; x++) { path.moveTo(x * T, y0 * T); path.lineTo(x * T, (y1 + 1) * T); }
  for (let y = y0; y <= y1 + 1; y++) { path.moveTo(x0 * T, y * T); path.lineTo((x1 + 1) * T, y * T); }
  c.lineWidth = 2.4; c.strokeStyle = 'rgba(20,16,26,.34)'; c.stroke(path);
  c.translate(1.2, 1.2); c.lineWidth = 1; c.strokeStyle = 'rgba(255,248,226,.2)'; c.stroke(path);
  c.restore();
}

/** Terrain that blocks walking (川・崖・城壁・柵・岩壁). Matches logic's moveCost for foot units. */
export const BLOCKING = 'WXZLQ';

/**
 * The check sheet's marks (design/map-guides/chNN-grid.png): the grid, each tile's terrain letter and name, and a
 * red hatch on tiles nobody can walk through. Map pixels, like drawTerrain.
 */
export function drawGuideMarks(c: C2D, map: string[]) {
  const rows = map.length, cols = map[0].length;
  c.save();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const ch = map[y][x], px = x * T, py = y * T;
    if (BLOCKING.includes(ch)) {
      c.save(); c.beginPath(); c.rect(px, py, T, T); c.clip();
      c.strokeStyle = 'rgba(214,40,40,.55)'; c.lineWidth = 5;
      for (let d = -T; d < T; d += 22) { c.beginPath(); c.moveTo(px + d, py + T); c.lineTo(px + d + T, py); c.stroke(); }
      c.restore();
    }
  }
  drawGrid(c, 0, 0, cols - 1, rows - 1);
  c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const ch = map[y][x], px = x * T, py = y * T, name = TERRAIN[ch]?.name ?? '?';
    c.font = 'bold 40px sans-serif'; c.lineWidth = 7; c.strokeStyle = 'rgba(16,12,20,.85)'; c.fillStyle = BLOCKING.includes(ch) ? '#ffb4a8' : '#fff6dc';
    c.strokeText(ch, px + T / 2, py + T * 0.4); c.fillText(ch, px + T / 2, py + T * 0.4);
    c.font = 'bold 21px sans-serif'; c.lineWidth = 5;
    c.strokeText(name, px + T / 2, py + T * 0.78); c.fillText(name, px + T / 2, py + T * 0.78);
  }
  // column / row numbers along the top and left edges, to talk about tiles as (x, y)
  c.font = 'bold 17px sans-serif'; c.lineWidth = 4; c.fillStyle = '#ffe28a';
  for (let x = 0; x < cols; x++) { c.strokeText(String(x), x * T + 14, 12); c.fillText(String(x), x * T + 14, 12); }
  for (let y = 1; y < rows; y++) { c.strokeText(String(y), 14, y * T + 12); c.fillText(String(y), 14, y * T + 12); }
  c.restore();
}
