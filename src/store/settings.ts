import { reactive } from 'vue';
import type { CascadeMode, FrameRate, ViewMode } from '../types';
import { DEFAULT_CASCADE_MODE, DEFAULT_FRAME_RATE, DEFAULT_VIEW_MODE } from '../config';

export const settings = reactive({
  frameRate: { ...DEFAULT_FRAME_RATE } as FrameRate,
  viewMode: DEFAULT_VIEW_MODE as ViewMode,
  cascadeMode: DEFAULT_CASCADE_MODE as CascadeMode,
});

export function setFrameRate(rate: FrameRate): void {
  settings.frameRate = { ...rate };
}

export function setViewMode(mode: ViewMode): void {
  settings.viewMode = mode;
}

export function setCascadeMode(mode: CascadeMode): void {
  settings.cascadeMode = mode;
}
