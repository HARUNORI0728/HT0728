import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {
    contents: "export * from './src/logic'; export { CHAPTERS, ZOC_COST } from './src/data';",
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, format: 'esm', write: false,
});
const {
  CHAPTERS, ZOC_COST, dist, key, makeUnit, moveCostFor, moveOf, moveRoutes,
  newChapter, onMap, reachable, stopTiles, unitAt,
} = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));

let routeCount = 0;
for (const [index] of CHAPTERS.entries()) {
  const state = newChapter(index);
  for (const unit of state.units.filter(u => u.team === 'blue' && onMap(u))) {
    const { stops, pathTo } = moveRoutes(state, unit);
    const { cost } = reachable(state, unit);
    const foes = state.units.filter(u => u.team !== unit.team && onMap(u));
    assert.deepEqual(stops, stopTiles(state, unit));
    for (const [y, row] of state.map.entries()) {
      for (let x = 0; x < row.length; x++) {
        const stop = key(x, y);
        const route = pathTo(x, y);
        if (!stops.has(stop)) {
          assert.equal(route, null);
          continue;
        }
        assert.deepEqual(route[0], [unit.x, unit.y]);
        assert.deepEqual(route.at(-1), [x, y]);
        assert(new Set(route.map(([px, py]) => key(px, py))).size === route.length);
        let spent = 0;
        for (let i = 1; i < route.length; i++) {
          const [px, py] = route[i], [fromX, fromY] = route[i - 1];
          const onTile = unitAt(state, px, py);
          assert.equal(dist({ x: fromX, y: fromY }, { x: px, y: py }), 1);
          assert(!onTile || onTile.team === unit.team);
          spent += moveCostFor(unit, state.map[py][px]);
          if (i > 1 && foes.some(foe => dist(foe, { x: fromX, y: fromY }) === 1)) {
            spent += ZOC_COST;
          }
        }
        assert.equal(spent, cost.get(stop));
        assert(spent <= moveOf(unit));
        routeCount++;
      }
    }
  }
}

// A corridor forces a route through a friendly unit, while denying that tile as a destination.
const leader = { ...makeUnit('rudeus'), x: 0, y: 0 };
const friend = { ...leader, uid: 1, x: 1 };
const corridor = { ...newChapter(0), map: ['...'], units: [leader, friend] };
const { pathTo } = moveRoutes(corridor, leader);
assert.deepEqual(pathTo(0, 0), [[0, 0]]);
assert.equal(pathTo(1, 0), null);
assert.deepEqual(pathTo(2, 0), [[0, 0], [1, 0], [2, 0]]);
assert.equal(pathTo(-1, 0), null);

console.log('PASS: ' + routeCount + ' legal routes across ' + CHAPTERS.length + ' chapters, plus allied pass-through.');
