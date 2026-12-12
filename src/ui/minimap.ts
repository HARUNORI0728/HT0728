import { onMap, type State } from '../logic';

interface MinimapView {
  state: State;
  terrain: HTMLCanvasElement | null;
  x: number;
  y: number;
  w: number;
  h: number;
}

const TILE_COLORS: Record<string, string> = {
  G: '#647b44', F: '#354f38', Y: '#497052', M: '#8a8a7f', H: '#858358',
  W: '#345b72', P: '#6695a0', R: '#ac9065', B: '#a88055', K: '#838293',
  C: '#ada292', D: '#947958', A: '#9d8950', N: '#c2ac78', U: '#8b7d69',
  X: '#534c54', Z: '#585963', L: '#6d5138', Q: '#514c61',
};

function drawMinimap(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, view: MinimapView) {
  const map = view.state.map, rows = map.length, cols = map[0]?.length ?? 0;
  if (!cols || !rows) return;
  const scale = Math.max(1, Math.min(32, Math.floor(960 / Math.max(cols, rows))));
  const width = cols * scale, height = rows * scale;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  if (view.terrain) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(view.terrain, 0, 0, width, height);
  } else {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      ctx.fillStyle = TILE_COLORS[map[y][x]] ?? '#3a3946';
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  // The camera can extend past the map to show a sprite above row 0, or to center a short map.
  const left = Math.max(0, view.x) * scale, top = Math.max(0, view.y) * scale;
  const right = Math.min(cols, view.x + view.w) * scale, bottom = Math.min(rows, view.y + view.h) * scale;
  const rim = Math.max(2, scale * 0.13);
  if (right - left > rim * 2 && bottom - top > rim * 2) {
    const x = left + rim, y = top + rim, w = right - left - rim * 2, h = bottom - top - rim * 2;
    ctx.strokeStyle = '#16131e';
    ctx.lineWidth = rim * 2;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = '#fff1ac';
    ctx.lineWidth = rim;
    ctx.strokeRect(x, y, w, h);
  }

  for (const unit of view.state.units) {
    if (!onMap(unit) || unit.x < 0 || unit.y < 0 || unit.x >= cols || unit.y >= rows) continue;
    const x = (unit.x + 0.5) * scale, y = (unit.y + 0.5) * scale;
    ctx.beginPath();
    ctx.arc(x, y, scale * 0.33, 0, Math.PI * 2);
    ctx.fillStyle = unit.team === 'blue' ? '#6fbaff' : '#ff7070';
    ctx.strokeStyle = '#191522';
    ctx.lineWidth = Math.max(1, scale * 0.085);
    ctx.fill();
    ctx.stroke();
  }
}

function tileAtPoint(canvas: HTMLCanvasElement, cols: number, rows: number, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  if (!cols || !rows || !rect.width || !rect.height) return null;
  // Allow the dialog CSS to fit a wide or tall map without including any letterboxed area in the hit target.
  const size = Math.min(rect.width / cols, rect.height / rows);
  const left = rect.left + (rect.width - cols * size) / 2, top = rect.top + (rect.height - rows * size) / 2;
  const x = Math.floor((clientX - left) / size), y = Math.floor((clientY - top) / size);
  return x >= 0 && y >= 0 && x < cols && y < rows ? { x, y } : null;
}

/** Shows the whole battle map and moves only the camera when a tile is tapped. */
export function mountMinimap(get: () => MinimapView | null, jump: (x: number, y: number) => void) {
  const button = document.querySelector<HTMLButtonElement>('#miniBtn');
  const dialog = document.querySelector<HTMLDialogElement>('#miniDialog');
  const close = document.querySelector<HTMLButtonElement>('#miniClose');
  const canvas = document.querySelector<HTMLCanvasElement>('#miniCanvas');
  const ctx = canvas?.getContext('2d');
  if (!button || !dialog || !close || !canvas || !ctx) return;

  const draw = () => {
    const view = get();
    if (view && dialog.open) drawMinimap(canvas, ctx, view);
  };
  button.addEventListener('click', () => {
    if (dialog.open || !get()?.state.map[0]?.length) return;
    dialog.showModal();
    draw();
    close.focus({ preventScroll: true });
  });
  close.addEventListener('click', () => dialog.close());
  canvas.addEventListener('click', event => {
    const view = get();
    if (!dialog.open || !view) return;
    const tile = tileAtPoint(canvas, view.state.map[0]?.length ?? 0, view.state.map.length, event.clientX, event.clientY);
    if (!tile) return;
    dialog.close();
    jump(tile.x, tile.y);
  });
  window.addEventListener('resize', () => { if (dialog.open) requestAnimationFrame(draw); });
}
