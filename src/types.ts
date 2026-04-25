export type Fps = 23.976 | 24 | 25 | 29.97 | 30 | 50 | 59.94 | 60;

export type FrameRate = {
  fps: Fps;
  dropFrame: boolean;
};

export type ViewMode = 'timecode' | 'frames';
export type CascadeMode = 'off' | 'column' | 'row';

export type Cell = { frames: number | null };
export type Grid = Cell[][];

export type CellAddr = { row: number; col: number };

export type ExportFormat = 'timecode' | 'frames';
