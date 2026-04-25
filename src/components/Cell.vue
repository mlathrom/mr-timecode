<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { settings } from '../store/settings';
import { framesToTimecode, timecodeToFrames } from '../timecode/timecode';
import { editCell } from '../store/grid';
import type { Cell } from '../types';

const props = defineProps<{
  cell: Cell;
  row: number;
  col: number;
  isSelected: boolean;
  isInRange: boolean;
  isEditing: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', addr: { row: number; col: number }, extend: boolean): void;
  (e: 'edit-start', addr: { row: number; col: number }, initial?: string): void;
  (e: 'edit-commit'): void;
  (e: 'edit-cancel'): void;
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const draft = ref('');

const display = computed(() => {
  if (props.cell.frames === null) return '';
  if (settings.viewMode === 'timecode') {
    return framesToTimecode(props.cell.frames, settings.frameRate);
  }
  return String(props.cell.frames);
});

watch(
  () => props.isEditing,
  async (editing) => {
    if (editing) {
      draft.value = display.value;
      await nextTick();
      inputRef.value?.focus();
      inputRef.value?.select();
    }
  }
);

function onClick(e: MouseEvent) {
  emit('select', { row: props.row, col: props.col }, e.shiftKey);
}

function onDblClick() {
  emit('edit-start', { row: props.row, col: props.col });
}

function commit() {
  const trimmed = draft.value.trim();
  const frames = trimmed === '' ? null : timecodeToFrames(trimmed, settings.frameRate);
  if (trimmed !== '' && frames === null) {
    emit('edit-cancel');
    return;
  }
  editCell(props.row, props.col, frames);
  emit('edit-commit');
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault();
    commit();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    emit('edit-cancel');
  } else if (e.key === 'Tab') {
    e.preventDefault();
    commit();
  }
  e.stopPropagation();
}
</script>

<template>
  <td
    class="p-0 border border-slate-300 select-none"
    :class="{
      'bg-blue-100': isSelected && !isEditing,
      'bg-blue-50': isInRange && !isSelected,
      'bg-white': !isSelected && !isInRange && !isEditing,
      'outline outline-2 outline-blue-500': isSelected,
    }"
    @click="onClick"
    @dblclick="onDblClick"
  >
    <input
      v-if="isEditing"
      ref="inputRef"
      v-model="draft"
      class="w-full h-full px-2 py-1 outline-none bg-white font-mono text-sm"
      @keydown="onKeydown"
      @blur="commit"
    />
    <div v-else class="px-2 py-1 font-mono text-sm whitespace-nowrap min-w-[7.5rem]">
      {{ display }}<span v-if="display === ''">&nbsp;</span>
    </div>
  </td>
</template>
