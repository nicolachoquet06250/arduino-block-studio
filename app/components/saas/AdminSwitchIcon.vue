<script setup lang="ts">
import { inject } from 'vue'
import { publicThemeKey } from '~/composables/usePublicTheme'

defineProps<{ active: boolean }>()
const theme = inject(publicThemeKey, null)
</script>
<template>
  <picture :class="$style.toggle">
    <source v-if="theme !== 'light'" :srcset="'/figma-admin/dark/mobile-switch-' + (active ? 'on' : 'off') + '.svg'"
      :media="theme === 'dark' ? '(max-width:800px)' : '(max-width:800px) and (prefers-color-scheme: dark)'" />
    <source :srcset="'/figma-admin/mobile-switch-' + (active ? 'on' : 'off') + '.svg'" media="(max-width:800px)" />
    <source v-if="theme !== 'light'" :srcset="'/figma-admin/dark/switch-' + (active ? 'on' : 'off') + '.svg'"
      :media="theme === 'dark' ? 'all' : '(prefers-color-scheme: dark)'" />
    <img :src="'/figma-admin/switch-' + (active ? 'on' : 'off') + '.svg'" alt="" />
  </picture>
</template>
<style module>
.toggle, .toggle img { display:block; flex:none; }
</style>
