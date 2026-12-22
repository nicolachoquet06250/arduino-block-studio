<script setup lang="ts">
import { inject } from 'vue'
import { publicThemeKey } from '~/composables/usePublicTheme'

defineProps<{
  name: 'light' | 'system' | 'dark' | 'check' | 'ai-on' | 'radio' | 'switch-on' | 'switch-off'
  mobileName?: 'mobile-ai-on' | 'mobile-switch-on' | 'mobile-switch-off'
  width: number
  height: number
}>()
const theme = inject(publicThemeKey, null)
</script>
<template>
  <picture :class="$style.icon">
    <source v-if="mobileName && theme !== 'light'" :srcset="`/figma-dashboard/dark/${mobileName}.svg`"
      :media="theme === 'dark' ? '(max-width:800px)' : '(max-width:800px) and (prefers-color-scheme: dark)'" />
    <source v-if="mobileName" :srcset="`/figma-dashboard/${mobileName}.svg`" media="(max-width:800px)" />
    <source v-if="name !== 'check' && theme !== 'light'" :srcset="`/figma-dashboard/dark/${name}.svg`"
      :media="theme === 'dark' ? 'all' : '(prefers-color-scheme: dark)'" />
    <img :src="`/figma-dashboard/${name}.svg`" :width="width" :height="height" alt="" />
  </picture>
</template>
<style module>
.icon,.icon img { display:block; flex:none; }
</style>
