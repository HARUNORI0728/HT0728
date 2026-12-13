import { onMap, type State, type Unit } from '../logic';

/** Use roster order even after the previously selected unit has finished acting. */
export function nextReady(state: State, after: Unit | null): Unit | undefined {
  if (state.phase !== 'blue') return;
  const units = state.units, start = after ? units.indexOf(after) : -1;
  for (let i = 1; i <= units.length; i++) {
    const u = units[(start + i) % units.length];
    if (u.team === 'blue' && onMap(u) && !u.done) return u;
  }
}
