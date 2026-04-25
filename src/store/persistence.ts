import { watch } from 'vue';
import { STORAGE_KEY } from '../config';
import type { CascadeMode, FrameRate, Grid, ViewMode } from '../types';
import { settings } from './settings';
import { getGrid, replaceGrid } from './grid';

type Persisted = {
  grid: Grid;
  frameRate: FrameRate;
  viewMode: ViewMode;
  cascadeMode: CascadeMode;
};

export function hydrate(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as Partial<Persisted>;
    if (data.grid && Array.isArray(data.grid)) replaceGrid(data.grid);
    if (data.frameRate) settings.frameRate = data.frameRate;
    if (data.viewMode) settings.viewMode = data.viewMode;
    if (data.cascadeMode) settings.cascadeMode = data.cascadeMode;
  } catch (err) {
    console.warn('Failed to hydrate state from localStorage', err);
  }
}

export function startAutosave(): void {
  watch(
    () => ({
      grid: getGrid(),
      frameRate: settings.frameRate,
      viewMode: settings.viewMode,
      cascadeMode: settings.cascadeMode,
    }),
    (snapshot) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (err) {
        console.warn('Failed to autosave state to localStorage', err);
      }
    },
    { deep: true }
  );
}
