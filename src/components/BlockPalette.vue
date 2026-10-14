<script setup lang="ts">
import blockColors from '@/styles/blockColors.module.css'
import { computed } from 'vue'
import { blockDefinitions, categories } from '@/data/blocks'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'
import { useBlockDnD } from '@/composables/useBlockDnD'
import type { BlockKey } from '@/types/blocks'

const emit = defineEmits<{ 'block-added': []; 'touch-drag-start': [] }>()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const { startPaletteDrag, startTouchPaletteDrag, consumeTouchClick } = useBlockDnD()
const visibleBlocks = computed(() => (Object.entries(blockDefinitions) as [BlockKey, typeof blockDefinitions[BlockKey]][])
  .filter(([key, def]) => key !== 'function_def' && (ui.category === 'all' || def.category === ui.category)))
</script>

<template>
  <aside  :class="$style.palettePanel">
    <div  :class="$style.paletteHeader">
      <span>Catégories de blocs</span><i class="fa-solid fa-cubes"  :class="$style.i4" />
    </div>
    <div  :class="$style.paletteContent">
      <nav aria-label="Catégories"  :class="$style.categoryNavigation">
        <button v-for="cat in categories" :key="cat.key" type="button" 
          :class="[$style.categoryButton, ui.category === cat.key ? $style.state1 : $style.state2]"
          :aria-pressed="ui.category === cat.key" @click="ui.category = cat.key">
          <i class="fa-solid" :class="[$style.i3, [`fa-${cat.icon}`, $style[cat.color]]]" />{{ cat.label }}
        </button>
      </nav>
      <div id="palette-container"  :class="$style.paletteContainer">
        <button v-for="[key, def] in visibleBlocks" :key="key" type="button" draggable="true"
          :data-palette-key="key" :data-color="def.color"
          
          :class="[$style.paletteBlock, blockColors[def.color]]" @dragstart="startPaletteDrag($event, key)"
          @pointerdown="startTouchPaletteDrag($event, key, () => emit('touch-drag-start'))"
          @click="if (!consumeTouchClick()) { workspace.addBlock(key, {}, workspace.activeFunctionId); emit('block-added') }">
          <span  :class="$style.blockLabel"><i class="fa-solid fa-puzzle-piece"  :class="$style.i2" /><span  :class="$style.blockTitle">{{ def.title }}</span></span>
          <i class="fa-solid fa-plus"  :class="$style.i1" />
        </button>
      </div>
    </div>
  </aside>
</template>

<style module>
.palettePanel {
z-index: 10;
display: flex;
width: calc(var(--spacing) * 72);
flex-shrink: 0;
flex-direction: column;
border-right-style: var(--ui-border-style);
border-right-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);

}

.paletteHeader {
display: flex;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
padding: calc(var(--spacing) * 3);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
--ui-tracking: var(--tracking-wider);
letter-spacing: var(--tracking-wider);
color: var(--color-slate-400);
text-transform: uppercase;

}

.i4 {
color: var(--color-brand-500);

}

.paletteContent {
display: flex;
flex: 1;
overflow: hidden;

}

.categoryNavigation {
display: flex;
width: calc(var(--spacing) * 24);
flex-direction: column;
gap: 4px;
border-right-style: var(--ui-border-style);
border-right-width: 1px;
border-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 60%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-slate-800) 60%, transparent);
  }
background-color: var(--color-slate-950);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));

}

.categoryButton {
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
gap: calc(var(--spacing) * 1);
border-left-style: var(--ui-border-style);
border-left-width: 2px;
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 2);
font-size: 10px;

}

.i3 {
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));

}

.paletteContainer {
display: flex;
flex: 1;
flex-direction: column;
gap: 8px;
overflow-y: auto;
padding: calc(var(--spacing) * 3);

}

.paletteBlock {
gap: 8px;
display: flex;
flex-shrink: 0;
width: 100%;
align-items: center;
justify-content: space-between;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-left-style: var(--ui-border-style);
border-left-width: 4px;
border-color: var(--color-slate-800);
padding: calc(var(--spacing) * 2.5);
text-align: left;
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-shadow: 0 4px 6px -1px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 2px 4px -2px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
-webkit-user-select: none;
user-select: none;
&:hover {
    @media (hover: hover) {
      border-color: var(--color-brand-500);
    }
  }
cursor:grab; transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
}

.blockLabel {
gap: 8px;
display: flex;
align-items: center;

}

.i2 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-400);

}

.blockTitle {
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.i1 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-500);
&:hover {
    @media (hover: hover) {
      color: var(--color-brand-400);
    }
  }

}

.state1 {
border-color: var(--color-brand-500);
background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 80%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-800) 80%, transparent);
  }
color: var(--color-brand-400);

}

.state2 {
border-color: transparent;
color: var(--color-slate-400);
&:hover {
    @media (hover: hover) {
      background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 80%, transparent);
      @supports (color: color-mix(in lab, red, red)) {
        background-color: color-mix(in oklab, var(--color-slate-800) 80%, transparent);
      }
    }
  }

}

.iconAll { color:#2dd4bf; }
.iconStructure { color:#f59e0b; }
.iconIo { color:#2dd4bf; }
.iconMatrix { color:#f472b6; }
.iconControl { color:#fb923c; }
.iconOperations { color:#22d3ee; }
.iconSerial { color:#60a5fa; }
@media (pointer: coarse) { .paletteBlock { touch-action:auto; } }
</style>
