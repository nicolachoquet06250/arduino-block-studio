<script setup lang="ts">
import { computed } from 'vue'
import { decodeCloudProject } from '#shared/saas/cloudProject'
import { validateBlocks } from '~/services/projects'
import { provideBlockPreview } from '~/composables/useBlockWorkspace'
import WorkspaceBlock from '~/components/WorkspaceBlock.vue'

const props = defineProps<{ blocks: unknown }>()
const roots = computed(() => {
  const { blocks } = decodeCloudProject(props.blocks)
  return validateBlocks(blocks) ? blocks : []
})
provideBlockPreview(() => roots.value)
</script>

<template>
  <div v-if="roots.length" :class="$style.preview" role="region" aria-label="Aperçu des blocs" tabindex="0">
    <div inert :class="$style.program">
      <WorkspaceBlock v-for="block in roots" :key="block.id" :block="block" preview />
    </div>
  </div>
</template>

<style module>
.preview {
  min-width: 0;
  max-height: 310px;
  overflow: auto;
  padding: 12px;
  background: var(--dash-soft);
  border-radius: 10px;
  scrollbar-width: thin;
}
.program { zoom: .8; display: grid; gap: 12px; min-width: 300px; padding-bottom: 12px; }
</style>
