<script setup lang="ts">
useHead({ title: 'Documentation — ArduinoBlock Studio' })
</script>

<template>
  <ClientOnly>
    <DocsClient />
    <template #fallback>
      <p>Chargement de la documentation…</p>
    </template>
  </ClientOnly>
</template>
