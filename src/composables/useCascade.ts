import type { CascadeMode, Grid } from '../types';
import { addFrames } from '../timecode/timecode';

export function applyCascade(
  grid: Grid,
  row: number,
  col: number,
  delta: number,
  mode: CascadeMode
): void {
  if (delta === 0 || mode === 'off') return;

  if (mode === 'column') {
    for (let r = row + 1; r < grid.length; r++) {
      const cell = grid[r]?.[col];
      if (cell && cell.frames !== null) {
        cell.frames = addFrames(cell.frames, delta);
      }
    }
    return;
  }

  if (mode === 'row') {
    const targetRow = grid[row];
    if (!targetRow) return;
    for (let c = col + 1; c < targetRow.length; c++) {
      const cell = targetRow[c];
      if (cell && cell.frames !== null) {
        cell.frames = addFrames(cell.frames, delta);
      }
    }
  }
}
