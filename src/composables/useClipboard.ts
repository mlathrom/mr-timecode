import { getRangeAsTsv, pasteTsv } from '../store/grid';
import type { CellAddr } from '../types';

export type Selection = { start: CellAddr; end: CellAddr };

export async function copySelection(sel: Selection): Promise<void> {
  const tsv = getRangeAsTsv(sel.start.row, sel.start.col, sel.end.row, sel.end.col);
  try {
    await navigator.clipboard.writeText(tsv);
  } catch (err) {
    console.warn('Clipboard write failed', err);
  }
}

export async function pasteAt(addr: CellAddr): Promise<void> {
  try {
    const text = await navigator.clipboard.readText();
    if (text) pasteTsv(addr.row, addr.col, text);
  } catch (err) {
    console.warn('Clipboard read failed', err);
  }
}
