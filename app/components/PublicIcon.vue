<script setup lang="ts">
import { inject } from 'vue'
import { publicThemeKey } from '~/composables/usePublicTheme'

withDefaults(defineProps<{
  name: 'light' | 'system' | 'dark' | 'linkedin' | 'github' | 'documentation'
  size?: number
}>(), { size: 20 })

const theme = inject(publicThemeKey, null)
</script>

<template>
  <picture :class="$style.icon">
    <source v-if="theme !== 'light'" :srcset="`/figma-public/dark/${name}.svg`"
      :media="theme === 'dark' ? 'all' : '(prefers-color-scheme: dark)'" />
    <img :src="`/figma-public/${name}.svg`" :width="size" :height="size" alt="" aria-hidden="true" />
  </picture>
</template>

<style module>
.icon, .icon img { display: block; }
</style>
