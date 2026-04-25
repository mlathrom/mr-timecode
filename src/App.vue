<script setup lang="ts">
import Toolbar from './components/Toolbar.vue';
import Grid from './components/Grid.vue';
</script>

<template>
  <div class="flex flex-col h-full">
    <Toolbar />
    <main class="flex-1 overflow-auto">
      <Grid />
    </main>
  </div>
</template>
