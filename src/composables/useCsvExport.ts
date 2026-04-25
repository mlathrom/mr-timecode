import type { ExportFormat, FrameRate, Grid } from '../types';
import { framesToTimecode } from '../timecode/timecode';
import { APP_NAME } from '../config';

function csvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(grid: Grid, rate: FrameRate, format: ExportFormat): string {
  const lines: string[] = [];
  for (const row of grid) {
    const fields: string[] = [];
    for (const cell of row) {
      if (cell.frames === null) {
        fields.push('');
      } else if (format === 'timecode') {
        fields.push(csvField(framesToTimecode(cell.frames, rate)));
      } else {
        fields.push(String(cell.frames));
      }
    }
    lines.push(fields.join(','));
  }
  return lines.join('\r\n');
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export function exportCsv(grid: Grid, rate: FrameRate, format: ExportFormat): void {
  const csv = buildCsv(grid, rate, format);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(APP_NAME) || 'timecoder'}-${timestamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
