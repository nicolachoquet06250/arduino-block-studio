<script setup lang="ts">
import { inject, type Ref } from 'vue'
import ui from '~/assets/css/dashboard.module.css'

const sampleData = inject<Ref<boolean> | null>('adminSampleData', null)
</script>

<template>
  <div :class="$style.line">
    <h2 :class="ui.pageTitle"><slot /></h2>
    <span v-if="sampleData" :class="[ui.badge, $style.sample]">Données d’exemple</span>
  </div>
</template>

<style module>
.line { display:flex; align-items:center; flex-wrap:wrap; gap:14px; }
.line .sample { color:var(--saas-label); background:var(--dash-divider); }
@media (max-width:800px) {
  .line { flex-direction:column-reverse; align-items:flex-start; gap:4px; }
  .line .sample { color:var(--admin-label); background:var(--admin-badge); }
}
</style>
