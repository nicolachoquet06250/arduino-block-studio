<script setup lang="ts">
import { computed } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { decodeCloudProject } from '#shared/saas/cloudProject'
import type { BlockDefinition, BlockKey } from '#shared/types/blocks'

const props = defineProps<{ blocks: unknown }>()
// Même ordre que dans l’éditeur, limité au premier aperçu du projet.
const preview = computed(() => {
  const result: BlockDefinition[] = []
  function addBlocks(blocks: unknown[]) {
    for (const block of blocks) {
      if (result.length >= 5) break
      if (!block || typeof block !== 'object' || !('key' in block)
        || typeof block.key !== 'string' || !Object.hasOwn(blockDefinitions, block.key)) continue
      result.push(blockDefinitions[block.key as BlockKey])
      if ('children' in block && Array.isArray(block.children)) addBlocks(block.children)
    }
  }
  addBlocks(decodeCloudProject(props.blocks).blocks)
  return result.length ? result : [blockDefinitions.setup, blockDefinitions.loop]
})
</script>
<template>
  <div :class="$style.preview" aria-hidden="true">
    <span v-for="(block, index) in preview" :key="index" :data-color="block.color">{{ block.title }}</span>
  </div>
</template>
<style module>
.preview { display: grid; align-content: start; gap: 6px; }
.preview span { padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; color: white; background: var(--abs-teal-strong); }
.preview [data-color="setup"] { background: var(--abs-amber); }
.preview [data-color="loop"] { background: #ea580c; }
.preview [data-color="delay"] { background: #dc2626; }
.preview [data-color="logic"] { background: #2563eb; }
.preview [data-color="serial"] { background: #334155; }
.preview [data-color="servo"] { background: #9333ea; }
.preview [data-color="matrix"] { background: #db2777; }
</style>
