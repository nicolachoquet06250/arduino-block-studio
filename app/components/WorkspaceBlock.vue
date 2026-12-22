<script setup lang="ts">
import { valueBlockKeys } from '~/services/builtins'
import blockColors from '~/assets/css/blockColors.module.css'
import { computed } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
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
const blockKind = computed(() => blockDefinitions[props.block.key]?.type === 'container' ? 'container' : (valueBlockKeys as readonly string[]).includes(props.block.key) ? 'expression' : 'instruction')
const definition = computed(() => blockDefinitions[props.block.key])
const canBreakpoint = computed(() => definition.value.type !== 'container')
function overCard(event: DragEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  acceptDrag(event, event.clientY - rect.top < rect.height / 2 ? 'above' : 'below')
}
</script>

<template>
  <div :data-block-id="block.id" :data-color="definition.color" :data-block-kind="blockKind" 
    :class="[$style.blockCard, debuggerStore.currentBlockId === block.id && debuggerStore.enabled ? $style.debugCurrent : '', codeNavigation.selectedBlockId === block.id ? $style.codeSelected : '', [blockColors[definition.color], hover === 'above' ? $style.state2 : '', hover === 'below' ? $style.state3 : '']]"
    draggable="true"
    @dragstart="startBlockDrag($event, block.id)" @dragend="hover = null"
    @dragover="overCard" @dragleave.stop="hover = null" @drop="dropBeside($event, block)">
    <div  :class="$style.blockHeader" @pointerdown="startTouchBlockDrag($event, block.id)">
      <div  :class="$style.blockHeadline">
        <i class="fa-solid fa-grip-vertical"  :class="$style.i1" />
        <span  :class="$style.span1">{{ definition.title }}</span>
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
.blockCard {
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
border-color: var(--abs-muted);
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
.showCode { padding:4px; color:var(--abs-muted); font-size:10px; }
.showCode:hover { color:var(--abs-accent-soft); }
.codeSelected { outline:2px solid var(--abs-accent-soft); outline-offset:2px; }
.debugCurrent { outline:2px solid var(--abs-accent); outline-offset:2px; }
.breakpointButton {
  display:grid;
  place-items:center;
  flex:0 0 28px;
  width:28px;
  height:28px;
  padding:0;
  border-radius:var(--radius-md);
  color: var(--abs-muted);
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
    border: 1px solid var(--abs-surface-2);
    background: var(--abs-surface);
    border-radius: 6px;
  }
  .breakpointActive {
    border-color: var(--abs-danger);
    background: color-mix(in srgb, var(--abs-danger) 12%, var(--abs-surface));
  }
}
.breakpointButton:hover,.breakpointActive { color:var(--abs-danger); }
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
color: var(--abs-muted);

}

.span1 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-bold);
font-weight: var(--font-weight-bold);
color: var(--abs-text);

}

.deleteButton {
padding: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--abs-muted);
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
      color: var(--abs-danger);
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
    border-color: color-mix(in oklab, var(--abs-surface-2) 60%, transparent);
  }
background-color: color-mix(in srgb, oklch(12.9% 0.042 264.695) 40%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--abs-bg) 40%, transparent);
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
border-color: var(--abs-muted);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 1);
font-size: 11px;
color: var(--abs-muted);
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
    border-color: color-mix(in oklab, var(--abs-surface-2) 50%, transparent);
  }
background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 60%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--abs-line) 60%, transparent);
  }
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
color: var(--abs-accent-soft);
&:hover {
    @media (hover: hover) {
      background-color: var(--abs-muted);
    }
  }
&:hover { @media(hover:hover){ color:var(--abs-accent-soft); } }

}

.state1 {

outline:2px dashed var(--abs-brand); background-color:rgba(0,151,157,.15)!important;
}

.state2 {
border-top-color: var(--abs-accent);
border-top-width:3px;

}

.state3 {
border-bottom-color: var(--abs-accent);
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
    color: var(--abs-danger);
    background: var(--abs-surface);
    border: 1px solid var(--abs-danger);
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
    color: var(--abs-danger);
    background-color: var(--abs-text);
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
.blockCard{position:relative;border-radius:10px;margin-bottom:10px;overflow:visible}.blockCard::before{content:'';position:absolute;top:-1px;left:22px;width:56px;height:14px;background:var(--abs-bg,var(--abs-bg));clip-path:polygon(0 0,100% 0,86% 100%,14% 100%);opacity:.92;pointer-events:none}.blockCard::after{content:'';position:absolute;bottom:-9px;left:22px;width:34px;height:10px;background:inherit;border:inherit;border-top:0;clip-path:polygon(14% 0,86% 0,100% 100%,0 100%);pointer-events:none}.childrenDropZone{margin-inline:12px}.emptyChildren{margin:8px 12px;padding:10px 12px;border-radius:8px;text-align:center}.blockCard .blockCard{margin-bottom:12px}

/* LOT2-A pieces puzzle version A */
.block { padding: 13.5px; border-radius: 14px; margin-top: 10px; box-shadow: inset 0 -3px 0 rgba(0,0,0,.18), 0 6px 16px rgba(15,23,42,.14); font-family: var(--abs-font); }
.block[data-color=setup]{--piece:#d97706}.block[data-color=loop]{--piece:#ea580c}.block[data-color=io]{--piece:#0d9488}.block[data-color=delay]{--piece:#dc2626}.block[data-color=serial]{--piece:#334155}.block[data-color=servo]{--piece:#9333ea}.block[data-color=matrix]{--piece:#db2777}.block[data-color=logic]{--piece:#2563eb}.block[data-color=variable]{--piece:#15803d}.block[data-color=constant]{--piece:#0f766e}.block[data-color=operation]{--piece:#0e7490}
.block::before { content: ""; position: absolute; top: -7px; left: 26px; width: 34px; height: 8px; background: var(--abs-bg); clip-path: polygon(12% 0, 88% 0, 100% 100%, 0 100%); opacity: .55; }
.block::after { content: ""; position: absolute; bottom: -8px; left: 26px; width: 34px; height: 9px; background: var(--piece, #64748b); clip-path: polygon(0 0, 100% 0, 86% 100%, 14% 100%); }
.block[data-block-kind="expression"] { border-radius: 999px 14px 14px 999px; padding: 13.5px; }
.block[data-block-kind="expression"]::after { display: none; }
.block[data-block-kind="container"] { padding: 13.5px; }
.header { padding: 0; gap: 10px; }
.children { margin-top: 13.5px; padding: 13.5px; border-radius: 12px; background: rgba(255,255,255,.16); border: 1.5px dashed rgba(255,255,255,.55); min-height: 54px; }
.children .block:first-child { margin-top: 0; }
.addInstructionBtn { width: 100%; padding: 10px 13.5px; border-radius: 10px; border: 1.5px dashed rgba(255,255,255,.7); background: rgba(255,255,255,.14); color: #fff; font-weight: 700; }
.blockTitle { font-weight: 800; letter-spacing: -.01em; }

</style>
