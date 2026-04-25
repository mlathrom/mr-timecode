import type { FrameRate, Fps } from '../types';

export function nominalFps(rate: FrameRate): number {
  if (rate.fps === 23.976) return 24;
  if (rate.fps === 29.97) return 30;
  if (rate.fps === 59.94) return 60;
  return rate.fps;
}

export function isDropFrameRate(fps: Fps): boolean {
  return fps === 29.97 || fps === 59.94;
}

export function effectiveDropFrame(rate: FrameRate): boolean {
  return rate.dropFrame && isDropFrameRate(rate.fps);
}

const pad = (n: number, len = 2): string => String(n).padStart(len, '0');

export function framesToTimecode(frames: number, rate: FrameRate): string {
  const f = Math.max(0, Math.floor(frames));
  const fps = nominalFps(rate);
  const df = effectiveDropFrame(rate);

  if (df) return framesToTimecodeDF(f, rate);

  const totalSeconds = Math.floor(f / fps);
  const ff = f % fps;
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

function framesToTimecodeDF(frames: number, rate: FrameRate): string {
  const fps = nominalFps(rate);
  const dropPerMin = rate.fps === 59.94 ? 4 : 2;
  const framesPerMinute = fps * 60 - dropPerMin;
  const framesPer10Min = fps * 600 - dropPerMin * 9;

  const tenMinChunks = Math.floor(frames / framesPer10Min);
  const remainder = frames % framesPer10Min;

  let droppedFrames: number;
  if (remainder < fps * 60) {
    droppedFrames = 0;
  } else {
    const minutesIntoChunk = 1 + Math.floor((remainder - fps * 60) / framesPerMinute);
    droppedFrames = dropPerMin * minutesIntoChunk;
  }

  const adjusted = frames + 9 * dropPerMin * tenMinChunks + droppedFrames;
  const ff = adjusted % fps;
  const ss = Math.floor(adjusted / fps) % 60;
  const mm = Math.floor(adjusted / (fps * 60)) % 60;
  const hh = Math.floor(adjusted / (fps * 3600));
  return `${pad(hh)}:${pad(mm)}:${pad(ss)};${pad(ff)}`;
}

const TC_REGEX = /^(\d{1,2})[:;](\d{1,2})[:;](\d{1,2})[:;](\d{1,2})$/;
const INT_REGEX = /^-?\d+$/;

export function timecodeToFrames(input: string, rate: FrameRate): number | null {
  const tc = input.trim();
  if (tc === '') return null;

  if (INT_REGEX.test(tc)) {
    const n = Number(tc);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : null;
  }

  const match = TC_REGEX.exec(tc);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const ss = Number(match[3]);
  const ff = Number(match[4]);

  const fps = nominalFps(rate);
  if (ff >= fps) return null;
  if (mm >= 60 || ss >= 60) return null;

  const usesSemicolon = tc.includes(';');
  const df = effectiveDropFrame(rate) && (usesSemicolon || rate.dropFrame);

  if (df) {
    const dropPerMin = rate.fps === 59.94 ? 4 : 2;
    const totalMinutes = hh * 60 + mm;
    const drops = dropPerMin * (totalMinutes - Math.floor(totalMinutes / 10));
    const adjusted =
      ((hh * 3600 + mm * 60 + ss) * fps + ff);
    return Math.max(0, adjusted - drops);
  }

  return ((hh * 3600 + mm * 60 + ss) * fps + ff);
}

export function addFrames(frames: number, delta: number): number {
  return Math.max(0, Math.floor(frames + delta));
}
