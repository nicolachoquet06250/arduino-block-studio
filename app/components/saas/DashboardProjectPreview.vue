<script setup lang="ts">
import { computed } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { decodeCloudProject } from '#shared/saas/cloudProject'
import type { BlockColor, BlockKey } from '#shared/types/blocks'
import blockColors from '~/assets/css/blockColors.module.css'

const props = defineProps<{ blocks: unknown }>()

// Le cloud accepte aussi les anciens projets en tableau nu. Ne parcourir
// que les cinq premiers blocs reconnus, dans l'ordre de l'éditeur.
const preview = computed(() => {
  const rows: { label: string, color: BlockColor }[] = []
  function visit(blocks: unknown[]) {
    for (const block of blocks) {
      if (rows.length >= 5) break
      if (!block || typeof block !== 'object' || !('key' in block)
        || typeof block.key !== 'string' || !Object.hasOwn(blockDefinitions, block.key)) continue
      const { title, color } = blockDefinitions[block.key as BlockKey]
      const fields = 'fields' in block && block.fields && typeof block.fields === 'object'
        ? block.fields as Record<string, unknown> : {}
      const pin = typeof fields.pin === 'number' || typeof fields.pin === 'string' ? fields.pin : null
      let label = title
      if (block.key === 'pin_mode' && pin != null) label = `Configurer broche ${pin}`
      if (block.key === 'digital_write' && pin != null && (fields.state === 'HIGH' || fields.state === 'LOW'))
        label = `Écrire broche ${pin} · ${fields.state === 'HIGH' ? 'HAUT' : 'BAS'}`
      if (block.key === 'delay' && (typeof fields.ms === 'string' || typeof fields.ms === 'number'))
        label = `Attendre ${fields.ms} ms`
      rows.push({ label, color })
      if ('children' in block && Array.isArray(block.children)) visit(block.children)
    }
  }
  visit(decodeCloudProject(props.blocks).blocks)
  return rows
})
</script>

<template>
  <ol v-if="preview.length" :class="$style.preview" aria-label="Aperçu des blocs">
    <li v-for="(row, index) in preview" :key="index" :class="blockColors[row.color]">{{ row.label }}</li>
  </ol>
</template>

<style module>
.preview { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; list-style: none; }
.preview li {
  padding: 6px 12px;
  border-radius: 6px;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
