import type { CascadeMode, FrameRate, ViewMode } from './types';

export const APP_NAME = 'Mr. Timecode';

export const DEFAULT_FRAME_RATE: FrameRate = { fps: 24, dropFrame: false };
export const DEFAULT_VIEW_MODE: ViewMode = 'timecode';
export const DEFAULT_CASCADE_MODE: CascadeMode = 'off';

export const DEFAULT_ROWS = 8;
export const DEFAULT_COLS = 4;

export const STORAGE_KEY = 'mrtc:state:v1';
export const HISTORY_LIMIT = 100;

export const SUPPORTED_FPS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60] as const;
