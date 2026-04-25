import { reactive } from 'vue';
import type { Cell, Grid } from '../types';
import { DEFAULT_COLS, DEFAULT_ROWS } from '../config';
import { settings } from './settings';
import { pushSnapshot } from './history';
import { applyCascade } from '../composables/useCascade';
import { framesToTimecode, timecodeToFrames } from '../timecode/timecode';

function emptyCell(): Cell {
  return { frames: null };
}

function emptyGrid(rows: number, cols: number): Grid {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => emptyCell())
  );
}

const state = reactive({
  grid: emptyGrid(DEFAULT_ROWS, DEFAULT_COLS) as Grid,
});

export function getGrid(): Grid {
  return state.grid;
}

export function getRows(): number {
  return state.grid.length;
}

export function getCols(): number {
  return state.grid[0]?.length ?? 0;
}

export function getCell(row: number, col: number): Cell | null {
  return state.grid[row]?.[col] ?? null;
}

export function replaceGrid(newGrid: Grid): void {
  state.grid = newGrid;
}

export function setCell(row: number, col: number, frames: number | null): void {
  const cell = state.grid[row]?.[col];
  if (!cell) return;
  cell.frames = frames;
}

export function editCell(row: number, col: number, frames: number | null): void {
  const cell = state.grid[row]?.[col];
  if (!cell) return;
  pushSnapshot(state.grid);
  const prev = cell.frames;
  cell.frames = frames;

  if (
    settings.cascadeMode !== 'off' &&
    prev !== null &&
    frames !== null
  ) {
    applyCascade(state.grid, row, col, frames - prev, settings.cascadeMode);
  }
}

export function clearCells(addrs: { row: number; col: number }[]): void {
  if (addrs.length === 0) return;
  pushSnapshot(state.grid);
  for (const { row, col } of addrs) {
    const cell = state.grid[row]?.[col];
    if (cell) cell.frames = null;
  }
}

export function addRow(): void {
  pushSnapshot(state.grid);
  const cols = getCols();
  state.grid.push(Array.from({ length: cols }, () => emptyCell()));
}

export function addColumn(): void {
  pushSnapshot(state.grid);
  for (const row of state.grid) {
    row.push(emptyCell());
  }
}

function ensureSize(rows: number, cols: number): void {
  const currentCols = getCols();
  if (cols > currentCols) {
    for (const row of state.grid) {
      while (row.length < cols) row.push(emptyCell());
    }
  }
  while (state.grid.length < rows) {
    state.grid.push(Array.from({ length: Math.max(cols, getCols()) }, () => emptyCell()));
  }
}

function parseRange(text: string): string[][] {
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  return normalized.split('\n').map(line => line.split('\t'));
}

export function pasteTsv(startRow: number, startCol: number, text: string): void {
  if (text.length === 0) return;
  const rows = parseRange(text);
  if (rows.length === 0) return;
  pushSnapshot(state.grid);

  const neededRows = startRow + rows.length;
  const neededCols = startCol + Math.max(...rows.map(r => r.length));
  ensureSize(neededRows, neededCols);

  for (let r = 0; r < rows.length; r++) {
    const rowData = rows[r]!;
    for (let c = 0; c < rowData.length; c++) {
      const raw = rowData[c]!;
      const target = state.grid[startRow + r]?.[startCol + c];
      if (!target) continue;
      const parsed = raw.trim() === '' ? null : timecodeToFrames(raw, settings.frameRate);
      target.frames = parsed;
    }
  }
}

export function getRangeAsTsv(
  r1: number,
  c1: number,
  r2: number,
  c2: number
): string {
  const rowFrom = Math.min(r1, r2);
  const rowTo = Math.max(r1, r2);
  const colFrom = Math.min(c1, c2);
  const colTo = Math.max(c1, c2);
  const lines: string[] = [];
  for (let r = rowFrom; r <= rowTo; r++) {
    const cells: string[] = [];
    for (let c = colFrom; c <= colTo; c++) {
      const cell = state.grid[r]?.[c];
      if (!cell || cell.frames === null) {
        cells.push('');
      } else if (settings.viewMode === 'timecode') {
        cells.push(framesToTimecode(cell.frames, settings.frameRate));
      } else {
        cells.push(String(cell.frames));
      }
    }
    lines.push(cells.join('\t'));
  }
  return lines.join('\n');
}

export function resetGrid(): void {
  state.grid = emptyGrid(DEFAULT_ROWS, DEFAULT_COLS);
}
