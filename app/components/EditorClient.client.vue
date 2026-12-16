<script setup lang="ts">
// L'éditeur existant (blocs, compilation WASM, Web Serial) est 100 %
// navigateur : il est monté en client-only, sans réécriture au lot 1.
import EditorApp from '../../src/App.vue'
</script>

<template>
  <EditorApp />
</template>
