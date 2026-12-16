<script setup lang="ts">
useHead({
  title: 'Éditeur — ArduinoBlock Studio',
  meta: [
    { property: 'og:title', content: 'Arduino Block Studio — Programmation Visuelle Arduino' },
  ],
})
</script>

<template>
  <ClientOnly>
    <EditorClient />
    <template #fallback>
      <p>Chargement de l'éditeur…</p>
    </template>
  </ClientOnly>
</template>
