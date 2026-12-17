<script setup lang="ts">
defineProps<{ title?: string }>()
</script>
<template>
  <section :class="$style.card">
    <h2 v-if="title">{{ title }}</h2>
    <slot />
  </section>
</template>
<style module>
.card { background: var(--saas-card, #07272e); border: 1px solid var(--saas-line, #123c3a); border-radius: 12px; padding: 18px; margin-bottom: 16px; }
.card h2 { font-size: 16.5px; margin-bottom: 14px; color: var(--saas-fg, #e6f4f1); }
</style>
