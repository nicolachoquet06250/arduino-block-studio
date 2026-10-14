<script setup lang="ts">
import { computed } from 'vue'
import { blockDefinitions } from '@/data/blocks'
import { useWorkspaceStore } from '@/stores/workspace'
import type { Block, FieldDefinition, FieldValue } from '@/types/blocks'

const props = defineProps<{ block: Block }>()
const workspace = useWorkspaceStore()
const definitions = computed(() => blockDefinitions[props.block.key].fields ?? [])
function update(field: FieldDefinition, value: FieldValue) {
  workspace.updateField(props.block.id, field.name, value)
}
function selectValue(field: FieldDefinition, event: Event) {
  const selected = (event.target as HTMLSelectElement).value
  const sample = field.options?.[0]
  update(field, typeof sample === 'number' ? Number(selected) : selected)
}
function numberValue(field: FieldDefinition, event: Event) {
  const raw = Number((event.target as HTMLInputElement).value)
  const num = Number.isFinite(raw) ? Math.max(field.min ?? -Infinity, Math.min(field.max ?? Infinity, raw)) : (Number(field.default) || 0)
  update(field, num)
}
</script>

<template>
  <template v-for="field in definitions" :key="field.name">
    <select v-if="field.type === 'select'" :aria-label="field.name" :value="block.fields[field.name]" 
      @change="selectValue(field, $event)" @click.stop @mousedown.stop :class="$style.fieldName3">
      <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
    </select>
    <input v-else-if="field.type === 'text'" type="text" :aria-label="field.name" :value="block.fields[field.name]" placeholder="Nom..."
      
      @input="update(field, ($event.target as HTMLInputElement).value)" @click.stop @mousedown.stop  :class="$style.fieldName2" />
    <input v-else-if="field.type === 'number'" type="number" :aria-label="field.name" :value="block.fields[field.name]" :min="field.min" :max="field.max"
      
      @input="numberValue(field, $event)" @click.stop @mousedown.stop  :class="$style.fieldName1" />
  </template>
</template>

<style module>
.fieldName3 {
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-brand-400);
&:focus {
    border-color: var(--color-brand-500);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}

.fieldName2 {
width: calc(var(--spacing) * 28);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-pink-400);
&:focus {
    border-color: var(--color-pink-500);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}

.fieldName1 {
width: calc(var(--spacing) * 20);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-emerald-400);
&:focus {
    border-color: var(--color-brand-500);
  }
&:focus {
    --ui-outline-style: none;
    outline-style: none;
  }

}
</style>
