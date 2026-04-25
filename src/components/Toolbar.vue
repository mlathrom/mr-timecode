<script setup lang="ts">
import { computed } from 'vue';
import { APP_NAME, SUPPORTED_FPS } from '../config';
import { settings, setCascadeMode, setFrameRate, setViewMode } from '../store/settings';
import { isDropFrameRate } from '../timecode/timecode';
import { exportCsv } from '../composables/useCsvExport';
import { getGrid } from '../store/grid';
import type { ExportFormat, Fps } from '../types';

const fpsOptions = SUPPORTED_FPS;

const showDropFrameToggle = computed(() => isDropFrameRate(settings.frameRate.fps));

function onFpsChange(e: Event) {
  const fps = Number((e.target as HTMLSelectElement).value) as Fps;
  const dropFrame = isDropFrameRate(fps) ? settings.frameRate.dropFrame : false;
  setFrameRate({ fps, dropFrame });
}

function onDfToggle(e: Event) {
  const dropFrame = (e.target as HTMLInputElement).checked;
  setFrameRate({ ...settings.frameRate, dropFrame });
}

function onCascadeChange(e: Event) {
  setCascadeMode((e.target as HTMLSelectElement).value as 'off' | 'column' | 'row');
}

function toggleView() {
  setViewMode(settings.viewMode === 'timecode' ? 'frames' : 'timecode');
}

function onExport(format: ExportFormat) {
  exportCsv(getGrid(), settings.frameRate, format);
}

function fpsLabel(fps: number): string {
  return fps === 23.976 ? '23.976' : fps === 29.97 ? '29.97' : fps === 59.94 ? '59.94' : String(fps);
}
</script>

<template>
  <header class="flex items-center gap-4 px-4 py-3 bg-white border-b border-slate-200 flex-wrap">
    <h1 class="text-lg font-semibold tracking-tight">{{ APP_NAME }}</h1>

    <div class="h-6 w-px bg-slate-200"></div>

    <label class="flex items-center gap-2 text-sm">
      <span class="text-slate-600">Frame Rate</span>
      <select
        class="border border-slate-300 rounded px-2 py-1 text-sm bg-white"
        :value="settings.frameRate.fps"
        @change="onFpsChange"
      >
        <option v-for="fps in fpsOptions" :key="fps" :value="fps">{{ fpsLabel(fps) }}</option>
      </select>
    </label>

    <label v-if="showDropFrameToggle" class="flex items-center gap-1 text-sm">
      <input
        type="checkbox"
        :checked="settings.frameRate.dropFrame"
        @change="onDfToggle"
      />
      <span class="text-slate-600">Drop frame</span>
    </label>

    <button
      type="button"
      class="border border-slate-300 rounded px-3 py-1 text-sm bg-white hover:bg-slate-50 cursor-pointer"
      :title="`Showing ${settings.viewMode === 'timecode' ? 'Timecode' : 'Frames'} — click to toggle`"
      @click="toggleView"
    >
      View: {{ settings.viewMode === 'timecode' ? 'Timecode' : 'Frames' }}
    </button>

    <label class="flex items-center gap-2 text-sm">
      <span class="text-slate-600">Cascade</span>
      <select
        class="border border-slate-300 rounded px-2 py-1 text-sm bg-white"
        :value="settings.cascadeMode"
        @change="onCascadeChange"
      >
        <option value="off">Off</option>
        <option value="column">Column</option>
        <option value="row">Row</option>
      </select>
    </label>

    <div class="h-6 w-px bg-slate-200"></div>

    <div class="flex items-center gap-2 text-sm">
      <span class="text-slate-600">Export CSV</span>
      <div class="inline-flex rounded border border-slate-300 overflow-hidden">
        <button
          type="button"
          class="px-3 py-1 bg-white hover:bg-slate-50 cursor-pointer border-r border-slate-300"
          @click="onExport('timecode')"
        >Timecode</button>
        <button
          type="button"
          class="px-3 py-1 bg-white hover:bg-slate-50 cursor-pointer"
          @click="onExport('frames')"
        >Frames</button>
      </div>
    </div>
  </header>
</template>
