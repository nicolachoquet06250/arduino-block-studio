<script setup lang="ts">
import { blockDefinitions } from '#shared/data/blocks'
import type { Block } from '#shared/types/blocks'
import BlockFields from '~/components/BlockFields.vue'

defineProps<{ blocks: Block[] }>()
</script>

<template>
  <ol role="list">
    <li v-for="block in blocks" :key="block.id">
      {{ blockDefinitions[block.key].title }}<span v-if="block.disabled"> (désactivé)</span>
      <BlockFields :block="block" summary />
      <ProjectBlockSummary v-if="block.children.length" :blocks="block.children" />
    </li>
  </ol>
</template>
