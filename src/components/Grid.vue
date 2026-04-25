<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive } from 'vue';
import Cell from './Cell.vue';
import {
  addColumn,
  addRow,
  clearCells,
  getCols,
  getGrid,
  getRows,
  replaceGrid,
} from '../store/grid';
import { canRedo, canUndo, redo, undo } from '../store/history';
import { copySelection, pasteAt } from '../composables/useClipboard';
import type { CellAddr } from '../types';

const grid = computed(() => getGrid());
const rows = computed(() => getRows());
const cols = computed(() => getCols());

const selection = reactive({
  active: { row: 0, col: 0 } as CellAddr,
  anchor: { row: 0, col: 0 } as CellAddr,
  editing: null as CellAddr | null,
});

function select(addr: CellAddr, extend: boolean) {
  selection.active = { ...addr };
  if (!extend) selection.anchor = { ...addr };
  selection.editing = null;
}

function startEdit(addr: CellAddr) {
  selection.active = { ...addr };
  selection.anchor = { ...addr };
  selection.editing = { ...addr };
}

function commitEdit() {
  selection.editing = null;
  moveActive(1, 0);
}

function cancelEdit() {
  selection.editing = null;
}

function isSelected(r: number, c: number): boolean {
  return selection.active.row === r && selection.active.col === c;
}

function isInRange(r: number, c: number): boolean {
  const r1 = Math.min(selection.active.row, selection.anchor.row);
  const r2 = Math.max(selection.active.row, selection.anchor.row);
  const c1 = Math.min(selection.active.col, selection.anchor.col);
  const c2 = Math.max(selection.active.col, selection.anchor.col);
  return r >= r1 && r <= r2 && c >= c1 && c <= c2;
}

function isEditing(r: number, c: number): boolean {
  return !!selection.editing && selection.editing.row === r && selection.editing.col === c;
}

function moveActive(dr: number, dc: number, extend = false) {
  const nextRow = Math.min(rows.value - 1, Math.max(0, selection.active.row + dr));
  const nextCol = Math.min(cols.value - 1, Math.max(0, selection.active.col + dc));
  selection.active = { row: nextRow, col: nextCol };
  if (!extend) selection.anchor = { ...selection.active };
}

function rangeAddrs(): { row: number; col: number }[] {
  const r1 = Math.min(selection.active.row, selection.anchor.row);
  const r2 = Math.max(selection.active.row, selection.anchor.row);
  const c1 = Math.min(selection.active.col, selection.anchor.col);
  const c2 = Math.max(selection.active.col, selection.anchor.col);
  const out: { row: number; col: number }[] = [];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push({ row: r, col: c });
  return out;
}

async function onKeydown(e: KeyboardEvent) {
  if (selection.editing) return;
  const meta = e.ctrlKey || e.metaKey;

  if (meta && e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault();
    if (canUndo()) {
      const prev = undo(getGrid());
      if (prev) replaceGrid(prev);
    }
    return;
  }
  if ((meta && e.key.toLowerCase() === 'y') || (meta && e.shiftKey && e.key.toLowerCase() === 'z')) {
    e.preventDefault();
    if (canRedo()) {
      const next = redo(getGrid());
      if (next) replaceGrid(next);
    }
    return;
  }
  if (meta && e.key.toLowerCase() === 'c') {
    e.preventDefault();
    await copySelection({ start: selection.anchor, end: selection.active });
    return;
  }
  if (meta && e.key.toLowerCase() === 'v') {
    e.preventDefault();
    await pasteAt(selection.active);
    return;
  }
  if (meta && e.key.toLowerCase() === 'x') {
    e.preventDefault();
    await copySelection({ start: selection.anchor, end: selection.active });
    clearCells(rangeAddrs());
    return;
  }

  if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1, 0, e.shiftKey); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1, 0, e.shiftKey); return; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); moveActive(0, -1, e.shiftKey); return; }
  if (e.key === 'ArrowRight') { e.preventDefault(); moveActive(0, 1, e.shiftKey); return; }
  if (e.key === 'Tab') { e.preventDefault(); moveActive(0, e.shiftKey ? -1 : 1); return; }
  if (e.key === 'Enter') { e.preventDefault(); startEdit(selection.active); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    clearCells(rangeAddrs());
    return;
  }
  if (e.key === 'F2') {
    e.preventDefault();
    startEdit(selection.active);
    return;
  }
  if (e.key.length === 1 && !meta && !e.altKey) {
    startEdit(selection.active);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div class="overflow-auto p-4">
    <table class="border-collapse">
      <thead>
        <tr>
          <th class="w-10 bg-slate-100 border border-slate-300 text-xs text-slate-500 font-normal"></th>
          <th
            v-for="c in cols"
            :key="`h-${c}`"
            class="bg-slate-100 border border-slate-300 text-xs text-slate-500 font-normal px-2 py-1 min-w-[7.5rem]"
          >
            {{ String.fromCharCode(64 + c) }}
          </th>
          <th class="bg-slate-100 border border-slate-300 p-0">
            <button
              type="button"
              class="w-8 h-8 text-slate-500 hover:bg-slate-200 cursor-pointer"
              title="Add column"
              @click="addColumn"
            >+</button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="`r-${r}`">
          <td class="w-10 bg-slate-100 border border-slate-300 text-xs text-slate-500 text-center">
            {{ r }}
          </td>
          <Cell
            v-for="c in cols"
            :key="`${r}-${c}`"
            :cell="grid[r - 1]![c - 1]!"
            :row="r - 1"
            :col="c - 1"
            :is-selected="isSelected(r - 1, c - 1)"
            :is-in-range="isInRange(r - 1, c - 1)"
            :is-editing="isEditing(r - 1, c - 1)"
            @select="select"
            @edit-start="startEdit"
            @edit-commit="commitEdit"
            @edit-cancel="cancelEdit"
          />
          <td class="border border-slate-300 bg-slate-50"></td>
        </tr>
        <tr>
          <td class="w-10 bg-slate-100 border border-slate-300"></td>
          <td :colspan="cols + 1" class="border border-slate-300 bg-slate-100 p-0">
            <button
              type="button"
              class="w-full h-8 text-slate-500 hover:bg-slate-200 cursor-pointer"
              title="Add row"
              @click="addRow"
            >+</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
