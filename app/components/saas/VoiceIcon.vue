<script setup lang="ts">
defineProps<{ name: 'audio-lines' | 'mic' | 'mic-off' | 'users' | 'shield-check' | 'triangle-alert' | 'phone-off' | 'headphones' }>()
</script>
<template>
  <span aria-hidden="true" :class="$style.icon" :style="{ maskImage: `url(/voice/${name}.svg)` }" />
</template>
<style module>
.icon { display: inline-block; flex: none; width: 1em; height: 1em; background: currentColor; mask-size: contain; }
</style>
