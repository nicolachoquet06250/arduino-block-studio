<script setup lang="ts">
import blockColors from '~/assets/css/blockColors.module.css'
import { computed } from 'vue'
import { blockDefinitions, categories } from '#shared/data/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { useDebuggerStore } from '~/stores/debugger'
import { useCodeNavigationStore } from '~/stores/codeNavigation'
import { useBlockDnD } from '~/composables/useBlockDnD'
import type { Block } from '#shared/types/blocks'
import BlockFields from './BlockFields.vue'
import MatrixEditor from './MatrixEditor.vue'

const props = defineProps<{ block: Block }>()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const debuggerStore = useDebuggerStore()
const codeNavigation = useCodeNavigationStore()
function showCode() {
  // The inspector is a drawer at this breakpoint, not an always-visible column.
  if (window.matchMedia?.('(max-width: 1024px)').matches) ui.rightDrawerOpen = true
  ui.rightTab = 'code'
  codeNavigation.selectBlock(props.block.id)
}
// Touchscreens can suppress the synthesized click on a draggable card.
// Toggle on pointerup instead, then ignore the compatibility click if emitted.
let ignoreTouchClick = false
let touchClickReset: ReturnType<typeof setTimeout> | undefined
function toggleBreakpointOnPointerUp(event: PointerEvent) {
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
  if (!event.isPrimary || event.button !== 0) return
  event.stopPropagation()
  ignoreTouchClick = true
  if (touchClickReset) clearTimeout(touchClickReset)
  touchClickReset = setTimeout(() => { ignoreTouchClick = false }, 500)
  debuggerStore.toggleBreakpoint(props.block.id)
}
function toggleBreakpointOnClick() {
  if (ignoreTouchClick) {
    ignoreTouchClick = false
    return
  }
  debuggerStore.toggleBreakpoint(props.block.id)
}
const { hover, startBlockDrag, startTouchBlockDrag, acceptDrag, drop, dropBeside } = useBlockDnD()
const definition = computed(() => blockDefinitions[props.block.key])
const canBreakpoint = computed(() => definition.value.type !== 'container')
// Redesign A · Studio Pro (maquette SaaS, réversible) : icône de catégorie et
// badge de type strict visibles sur la carte slate, rail de couleur métier.
const category = computed(() => categories.find(c => c.key === definition.value.category))
const categoryIcon = computed(() => `fa-${category.value?.icon ?? 'cube'}`)
const typeBadge = computed(() => {
  const value = props.block.fields.dataType
  return typeof value === 'string' && value ? value : null
})
function overCard(event: DragEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  acceptDrag(event, event.clientY - rect.top < rect.height / 2 ? 'above' : 'below')
}
</script>

<template>
  <div :data-block-id="block.id" :data-color="definition.color" 
    :class="[$style.blockCard, debuggerStore.currentBlockId === block.id && debuggerStore.enabled ? $style.debugCurrent : '', codeNavigation.selectedBlockId === block.id ? $style.codeSelected : '', [blockColors[definition.color], hover === 'above' ? $style.state2 : '', hover === 'below' ? $style.state3 : '']]"
    draggable="true"
    @dragstart="startBlockDrag($event, block.id)" @dragend="hover = null"
    @dragover="overCard" @dragleave.stop="hover = null" @drop="dropBeside($event, block)">
    <div  :class="$style.blockHeader" @pointerdown="startTouchBlockDrag($event, block.id)">
      <div  :class="$style.blockHeadline">
        <i class="fa-solid fa-grip-vertical"  :class="$style.i1" />
        <span :class="$style.iconTile" aria-hidden="true"><i class="fa-solid" :class="categoryIcon" /></span>
        <span :class="$style.titleWrap"><span  :class="$style.span1">{{ definition.title }}</span><small :class="$style.categoryLabel">{{ category?.label }}</small></span>
        <span v-if="typeBadge" :class="$style.typeBadge">{{ typeBadge }}</span>
        <BlockFields :block="block" />
      </div>
      <div :class="$style.headerActions">
        <button type="button" :class="$style.showCode" :aria-label="`Voir le C++ de ${definition.title}`"
          @pointerdown.stop @touchstart.stop @pointerup.stop @click.stop="showCode"><i class="fa-solid fa-code" aria-hidden="true" /></button>
        <button type="button" draggable="false" :aria-label="`Supprimer ${definition.title}`"
          :class="$style.deleteButton"
          @pointerdown.stop @touchstart.stop @pointerup.stop @dragstart.stop.prevent
          @click.stop="workspace.removeBlock(block.id)">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
        <button v-if="canBreakpoint" type="button" draggable="false"
          :class="[$style.breakpointButton, debuggerStore.breakpointIds.includes(block.id) && $style.breakpointActive]"
          :aria-label="debuggerStore.breakpointIds.includes(block.id) ? 'Retirer point d’arrêt' : 'Ajouter point d’arrêt'"
          :aria-pressed="debuggerStore.breakpointIds.includes(block.id)"
          @pointerdown.stop
          @touchstart.stop
          @pointerup.stop="toggleBreakpointOnPointerUp"
          @dragstart.stop.prevent
          @click.stop="toggleBreakpointOnClick">
          <i class="fa-solid fa-circle" aria-hidden="true" />
        </button>
      </div>
    </div>
    <MatrixEditor v-if="block.key === 'matrix_custom'"
      :model-value="Array.isArray(block.fields.grid) ? block.fields.grid : []"
      @update:model-value="workspace.updateField(block.id, 'grid', $event)" />
    <template v-if="definition.type === 'container'">
      <div 
        :class="[$style.childrenDropZone, hover === 'inside' ? $style.state1 : '']"
        :data-drop-inside="block.id"
        @dragover="acceptDrag($event, 'inside')" @dragleave.stop="hover = null" @drop="drop($event, block.id)">
        <WorkspaceBlock v-for="child in block.children" :key="child.id" :block="child" />
        <div v-if="block.children.length === 0"  :class="$style.emptyChildren">
          Glissez un bloc ici pour l'imbriquer
        </div>
      </div>
      <div  :class="$style.addInstructionRow">
        <button type="button" 
          @click.stop="ui.childModalParent = block.id" :class="$style.addInstructionButton"><i class="fa-solid fa-plus" /><span>Ajouter une instruction à l'intérieur</span></button>
      </div>
    </template>
  </div>
</template>

<style module>
/* A · Studio Pro : carte slate sombre, rail de couleur métier à gauche,
   ports d'accrochage, sélection contour teal. Rendu seul, modèle inchangé. */
.blockCard {
background-color: #16203a !important;
border-color: #2b3b57;
border-left-width: 6px;
border-radius: 12px;
display: flex;
flex-direction: column;
gap: 10px;
position: relative;
cursor: grab;
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 1px;
border-left-style: var(--ui-border-style);
border-left-width: 4px;
border-color: var(--color-slate-800);
padding: calc(var(--spacing) * 3);
--ui-shadow: 0 20px 25px -5px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 8px 10px -6px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
transition-property: all;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:active {
    cursor: grabbing;
  }

}

.headerActions { display:flex; flex-shrink:0; align-items:center; gap:5px; margin-left:auto; }
.showCode { padding:4px; color:var(--color-slate-500); font-size:10px; }
.showCode:hover { color:var(--color-brand-400); }
.codeSelected { outline:2px solid #2dd4bf; outline-offset:2px; }
[data-color="setup"] { border-left-color: #f59e0b !important; }
[data-color="loop"] { border-left-color: #f97316 !important; }
[data-color="io"] { border-left-color: #14b8a6 !important; }
[data-color="delay"] { border-left-color: #ef4444 !important; }
[data-color="serial"] { border-left-color: #475569 !important; }
[data-color="servo"] { border-left-color: #a855f7 !important; }
[data-color="matrix"] { border-left-color: #ec4899 !important; }
[data-color="logic"] { border-left-color: #60a5fa !important; }
[data-color="variable"] { border-left-color: #4ade80 !important; }
[data-color="constant"] { border-left-color: #2dd4bf !important; }
[data-color="operation"] { border-left-color: #22d3ee !important; }
.iconTile { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: #0c2b28; color: #5eead4; font-size: 14px; flex: none; }
.titleWrap { display: grid; line-height: 1.15; }
.categoryLabel { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #94a3b8; font-weight: 700; }
.typeBadge { font-family: 'Fira Code', monospace; font-size: 11px; font-weight: 700; color: #5eead4; border: 1px solid #155e57; background: #0c2b28; border-radius: 999px; padding: 1px 8px; }
.blockCard::before, .blockCard::after { content: ''; position: absolute; left: 14px; width: 10px; height: 5px; border-radius: 0 0 5px 5px; background: #0f172a; border: 1px solid #475569; border-top: none; }
.blockCard::before { top: -1px; }
.blockCard::after { bottom: -1px; transform: rotate(180deg); }
.debugCurrent { outline:2px solid var(--color-brand-500); outline-offset:2px; }
.breakpointButton {
  display:grid;
  place-items:center;
  flex:0 0 28px;
  width:28px;
  height:28px;
  padding:0;
  border-radius:var(--radius-md);
  color:var(--color-slate-700);
  font-size:10px;
  touch-action:manipulation;
  cursor:pointer;
}
/* On collapsible-inspector layouts, breakpoints live outside the draggable card.
   Their pointer events never reach the drag surface. */
@media (max-width: 1024px) {
  .breakpointButton {
    position: absolute;
    left: -38px;
    top: 4px;
    z-index: 2;
    flex-basis: 34px;
    width: 34px;
    height: 34px;
    font-size: 12px;
    border: 1px solid var(--color-slate-700);
    background: var(--color-slate-900);
    border-radius: 6px;
  }
  .breakpointActive {
    border-color: var(--color-red-400);
    background: color-mix(in srgb, var(--color-red-400) 12%, var(--color-slate-900));
  }
}
.breakpointButton:hover,.breakpointActive { color:var(--color-red-400); }
.blockHeader {
gap: 8px;
display: flex;
align-items: center;
justify-content: space-between;

}

.blockHeadline {
column-gap: 8px;
display: flex;
flex-wrap: wrap;
align-items: center;
row-gap: 6px;

}

.i1 {
margin-right: 0;
color: var(--color-slate-600);

}

.span1 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-bold);
font-weight: var(--font-weight-bold);
color: var(--color-slate-100);

}

.deleteButton {
padding: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-500);
opacity: 0%;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:is(:where(.group):hover *) {
    @media (hover: hover) {
      opacity: 100%;
    }
  }
&:hover {
    @media (hover: hover) {
      color: var(--color-red-400);
    }
  }

}

.childrenDropZone {
margin-left: calc(var(--spacing) * 4);
display: flex;
flex-direction: column;
gap: 8px;
min-height: 52px;
border-top-right-radius: var(--radius-lg);
border-bottom-right-radius: var(--radius-lg);
border-left-style: var(--ui-border-style);
border-left-width: 2px;
border-color: color-mix(in srgb, oklch(37.2% 0.044 257.287) 60%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-slate-700) 60%, transparent);
  }
background-color: color-mix(in srgb, oklch(12.9% 0.042 264.695) 40%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-950) 40%, transparent);
  }
padding-block: calc(var(--spacing) * 2);
padding-left: calc(var(--spacing) * 3);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));

}

.emptyChildren {
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
--ui-border-style: dashed;
border-style: dashed;
border-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--color-slate-600);
font-style: italic;

}

.addInstructionRow {
margin-top: 0;
padding-top: calc(var(--spacing) * 1);

}

.addInstructionButton {
display: flex;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 1) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 1) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: color-mix(in srgb, oklch(37.2% 0.044 257.287) 50%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-slate-700) 50%, transparent);
  }
background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 60%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-800) 60%, transparent);
  }
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
color: var(--color-brand-400);
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-800);
    }
  }
&:hover { @media(hover:hover){ color:#5eead4; } }

}

.state1 {

outline:2px dashed #00979d; background-color:rgba(0,151,157,.15)!important;
}

.state2 {
border-top-color: var(--color-brand-500);
border-top-width:3px;

}

.state3 {
border-bottom-color: var(--color-brand-500);
border-bottom-width:3px;

}

@media (hover:hover) { .blockCard:hover .deleteButton { opacity:1; } }
@media (pointer: coarse) { .blockHeader { touch-action:auto; } .blockHeadline input, .blockHeadline select { touch-action:auto; } }

/* Compact cards are deliberately exclusive to phone-sized viewports.
   Tablet and desktop keep their approved block layout untouched. */
@media (max-width: 1024px) {
  .deleteButton {
    opacity: 1;
    display: grid;
    place-items: center;
    flex: 0 0 32px;
    width: 32px;
    height: 32px;
    padding: 0;
    color: var(--color-red-400);
    background: var(--color-slate-900);
    border: 1px solid var(--color-red-400);
    border-radius: var(--radius-md);
    touch-action: manipulation;
    cursor: pointer;
  }
}
@media (max-width: 600px) {
  .blockCard {
    min-width: 0;
    gap: 6px;
    padding: 7px 8px;
    border-left-width: 3px;
    border-radius: 6px;
    box-shadow: none;
  }
  .blockHeader { gap: 6px; align-items: flex-start; min-width: 0; }
  .blockHeadline { flex: 1; min-width: 0; column-gap: 6px; row-gap: 4px; }
  .i1 { font-size: 11px; }
  .span1 { font-size: 11px; line-height: 1.3; }
  /* Destructive action must stay discoverable without mouse hover. */
  .deleteButton {
    opacity: 1;
    display: grid;
    place-items: center;
    flex: 0 0 28px;
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 4px;
    color: var(--color-red-400);
    background-color: var(--color-slate-900);
  }
  .childrenDropZone {
    margin-left: 5px;
    gap: 5px;
    min-height: 34px;
    padding: 5px 0 5px 8px;
  }
  .emptyChildren { padding: 5px 6px; font-size: 9px; line-height: 1.3; }
  .addInstructionRow { padding-top: 0; }
  .addInstructionButton {
    min-height: 28px;
    padding: 4px 7px;
    font-size: 10px;
    line-height: 1.2;
  }
}
</style>
