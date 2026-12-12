type Point = { x: number; y: number };

interface MapGestureOptions {
  enabled: () => boolean;
  move: (from: Point, to: Point, scale: number) => void;
  tap: (surface: HTMLElement, point: Point) => void;
}

/** Tracks phone touches across the canvas and its backdrop as a single gesture. */
export function mountMapGestures(surfaces: HTMLElement[], options: MapGestureOptions) {
  const points = new Map<number, Point>();
  let moved = false;
  let lastTouch = -Infinity;
  const reset = () => { points.clear(); moved = false; };
  const point = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  for (const surface of surfaces) {
    surface.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !options.enabled() || (!points.size && !e.isPrimary)) return;
      lastTouch = performance.now();
      points.set(e.pointerId, point(e));
      if (points.size === 2) moved = true;
      // Touch devices also have implicit capture; explicit capture keeps each pointer on its own surface.
      try { surface.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    });
    surface.addEventListener('pointermove', e => {
      if (!points.has(e.pointerId)) return;
      const next = point(e);
      const [first, second] = points.values();
      if (!second) {
        if (!moved && distance(first, next) < 10) return;
        moved = true;
        points.set(e.pointerId, next);
        options.move(first, next, 1);
        return;
      }
      points.set(e.pointerId, next);
      const [a, b] = points.values();
      const scale = Math.max(1, distance(a, b)) / Math.max(1, distance(first, second));
      options.move(middle(first, second), middle(a, b), scale);
    });
    surface.addEventListener('pointerup', e => {
      if (!points.delete(e.pointerId)) return;
      lastTouch = performance.now();
      if (points.size) return;
      const tap = !moved;
      reset();
      if (tap) options.tap(surface, point(e));
    });
    const cancel = (e: PointerEvent) => {
      if (!points.has(e.pointerId)) return;
      lastTouch = performance.now();
      reset();
    };
    surface.addEventListener('pointercancel', cancel);
    surface.addEventListener('lostpointercapture', cancel);
    surface.addEventListener('click', e => {
      // A touch is handled on pointerup. Suppress its synthetic click before the backdrop closes a drawer.
      const pointerType = (e as PointerEvent).pointerType;
      if (e.detail && (pointerType === 'touch' ? options.enabled() || performance.now() - lastTouch < 500
        : !pointerType && performance.now() - lastTouch < 500)) e.stopImmediatePropagation();
    }, true);
  }

  return { reset };
}
