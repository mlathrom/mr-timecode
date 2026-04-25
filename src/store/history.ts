import { reactive } from 'vue';
import type { Grid } from '../types';
import { HISTORY_LIMIT } from '../config';

type Snapshot = { grid: Grid };

const state = reactive({
  past: [] as Snapshot[],
  future: [] as Snapshot[],
});

function clone(grid: Grid): Grid {
  return grid.map(row => row.map(cell => ({ frames: cell.frames })));
}

export function pushSnapshot(grid: Grid): void {
  state.past.push({ grid: clone(grid) });
  if (state.past.length > HISTORY_LIMIT) state.past.shift();
  state.future = [];
}

export function canUndo(): boolean {
  return state.past.length > 0;
}

export function canRedo(): boolean {
  return state.future.length > 0;
}

export function undo(currentGrid: Grid): Grid | null {
  const snap = state.past.pop();
  if (!snap) return null;
  state.future.push({ grid: clone(currentGrid) });
  return snap.grid;
}

export function redo(currentGrid: Grid): Grid | null {
  const snap = state.future.pop();
  if (!snap) return null;
  state.past.push({ grid: clone(currentGrid) });
  return snap.grid;
}

export function clearHistory(): void {
  state.past = [];
  state.future = [];
}
