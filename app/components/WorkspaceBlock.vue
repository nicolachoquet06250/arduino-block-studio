<script setup lang="ts">
import { isValueBlockKey } from '~/services/builtins'
import { isOperationKey } from '~/services/operations'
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
const definition = computed(() => blockDefinitions[props.block.key])
const blockKind = computed(() => {
  if (definition.value.type === 'container') return 'container'
  return isValueBlockKey(props.block.key) || isOperationKey(props.block.key) ? 'expression' : 'instruction'
})
const hat = computed(() => props.block.key === 'setup' || props.block.key === 'loop')
const canBreakpoint = computed(() => definition.value.type !== 'container')
function overCard(event: DragEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  acceptDrag(event, event.clientY - rect.top < rect.height / 2 ? 'above' : 'below')
}
</script>

<template>
  <div :data-block-id="block.id" :data-color="definition.color" :data-block-kind="blockKind"
    :data-drag-position="hover"
    :class="[$style.blockCard, blockColors[definition.color], {
      [$style.hat]: hat,
      [$style.debugCurrent]: debuggerStore.currentBlockId === block.id && debuggerStore.enabled,
      [$style.codeSelected]: codeNavigation.selectedBlockId === block.id,
    }]"
    draggable="true"
    @dragstart="startBlockDrag($event, block.id)" @dragend="hover = null"
    @dragover="overCard" @dragleave.stop="hover = null" @drop="dropBeside($event, block)">
    <div :class="[$style.blockHeader, blockColors[definition.color]]" @pointerdown="startTouchBlockDrag($event, block.id)">
      <span :class="$style.piece" aria-hidden="true" />
      <div :class="$style.blockHeadline">
        <span :class="$style.title">
          <span>{{ definition.title }}</span>
          <i class="fa-solid fa-grip-vertical" :class="$style.grip" aria-hidden="true" />
        </span>
        <div :class="$style.headerActions">
          <button type="button" :aria-label="`Voir le C++ de ${definition.title}`"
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
      <div :class="$style.fields">
        <BlockFields :block="block" />
      </div>
      <MatrixEditor v-if="block.key === 'matrix_custom'"
        :model-value="Array.isArray(block.fields.grid) ? block.fields.grid : []"
        @update:model-value="workspace.updateField(block.id, 'grid', $event)" />
    </div>
    <template v-if="blockKind === 'container'">
      <div :class="$style.childrenDropZone" :data-drop-inside="block.id"
        @dragover="acceptDrag($event, 'inside')" @dragleave.stop="hover = null" @drop="drop($event, block.id)">
        <WorkspaceBlock v-for="child in block.children" :key="child.id" :block="child" />
        <div v-if="block.children.length === 0" :class="$style.emptyChildren">
          Glissez un bloc ici pour l'imbriquer
        </div>
      </div>

      <div :class="$style.addInstructionRow">
        <span :class="$style.piece" aria-hidden="true" />
        <button type="button" :class="$style.addInstructionButton" @click.stop="ui.childModalParent = block.id">
          <i class="fa-solid fa-plus" aria-hidden="true" />
          <span>Ajouter une instruction à l'intérieur</span>
        </button>
      </div>
    </template>
  </div>
</template>

<style module>
.blockCard {
  --indent: 23px;
  --outer-notch: 26px;
  --notch: var(--outer-notch);
  --tab: 10px;
  --edge: rgb(0 0 0 / 65%);
  position: relative;
  min-width: 190px;
  color: #fff;
  cursor: grab;
}
.blockCard:active { cursor: grabbing; }
.blockCard.codeSelected { --edge: var(--abs-teal); }
.blockCard.debugCurrent { --edge: var(--abs-amber-soft); }

/* Le contour suit uniquement la silhouette, jamais les champs ou les boutons.
   Le même trapèze forme l'encoche et le tenon, même après un retour à la ligne. */
.blockHeader, .addInstructionRow {
  position: relative;
  isolation: isolate;
}
.piece {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  filter: drop-shadow(0 0 1px var(--edge)) drop-shadow(0 0 .6px var(--edge));
}
.piece::before, .piece::after {
  content: "";
  position: absolute;
  background: var(--block-color);
}
.piece::before {
  inset: 0;
  border-radius: 5px;
  clip-path: polygon(0 0, var(--notch) 0, calc(var(--notch) + 6px) var(--tab),
    calc(var(--notch) + 34px) var(--tab), calc(var(--notch) + 40px) 0, 100% 0, 100% 100%, 0 100%);
}
.piece::after {
  left: var(--notch);
  top: 100%;
  width: 40px;
  height: var(--tab);
  clip-path: polygon(0 0, 100% 0, 85% 100%, 15% 100%);
}
:is(.debugCurrent, .codeSelected) > :is(.blockHeader, .addInstructionRow) > .piece {
  filter: drop-shadow(2px 0 var(--edge)) drop-shadow(-2px 0 var(--edge))
    drop-shadow(0 2px var(--edge)) drop-shadow(0 -2px var(--edge));
}

.blockHeader {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
}
.blockHeadline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 16px;
  font-size: 13px;
  font-weight: 600;
  line-height: 16px;
}
.title { display: inline-flex; align-items: center; gap: 8px; }
.grip { padding: 0 4px; opacity: .8; }
.fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 8px;
  row-gap: 6px;
}
.fields:empty { display: none; }
.headerActions { display: flex; flex: none; gap: 2px; margin-block: -6px; }
.headerActions button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  font-size: 12px;
  touch-action: manipulation;
}
.headerActions button:hover, .addInstructionButton:hover { background: rgb(0 0 0 / 18%); }
.blockCard button:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
.headerActions .breakpointButton {
  position: absolute;
  left: -14px;
  top: 8px;
  font-size: 10px;
}
.breakpointButton i { border-radius: 50%; border: 1.5px solid white; color: rgb(0 0 0 / 32%); }
.breakpointActive i, .breakpointButton:hover i { color: #dc2626; }
@media (hover: hover) and (pointer: fine) {
  .blockHeader:not(:hover, :focus-within) :is(.grip, .headerActions button:not(.breakpointActive)) { opacity: 0; }
}
@media (max-width: 1024px), (pointer: coarse) {
  .grip { display: none; }
  .headerActions button { width: 32px; height: 32px; }
  .headerActions .breakpointButton { left: -34px; top: 6px; }
  .headerActions .deleteButton { background: rgb(0 0 0 / 16%); }
}

/* Les valeurs ont un onglet latéral à la place du raccord vertical. */
.blockCard[data-block-kind="expression"] > .blockHeader { padding-left: 28px; }
.blockCard[data-block-kind="expression"] > .blockHeader .piece::before {
  left: 14px;
  border-radius: 0 5px 5px 0;
  clip-path: none;
}
.blockCard[data-block-kind="expression"] > .blockHeader .piece::after {
  left: 0;
  top: calc(50% - 9px);
  width: 14px;
  height: 18px;
  clip-path: polygon(0 50%, 100% 0, 100% 100%);
}

/* La branche gauche du C reste fixe. Sa hauteur et sa largeur suivent les enfants. */
.blockCard[data-block-kind="container"] > .blockHeader .piece::before { border-radius: 5px 5px 0 0; }
.blockCard[data-block-kind="container"] > .blockHeader .piece::after { left: calc(var(--indent) + var(--notch)); }
.blockCard.hat > .blockHeader .piece::before { border-top-left-radius: 42px 14px; clip-path: none; }
.hat > .blockHeader { padding-block: 16px 12px; }
.childrenDropZone {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 2px 2px var(--indent);
}
.childrenDropZone::before {
  content: "";
  position: absolute;
  inset: -1px auto -1px 0;
  width: calc(var(--indent) - 3px);
  background: var(--block-color);
  box-shadow: -1px 0 var(--edge), 1px 0 var(--edge);
}
.emptyChildren {
  margin: 11px 8px 8px;
  padding: 8px;
  text-align: center;
  border-radius: 7px;
  border: 1px dashed var(--abs-muted);
  font-size: 11px;
  color: var(--abs-muted);
}
.addInstructionRow { container-type: inline-size; display: flex; justify-content: flex-end; padding-right: 6px; }
.addInstructionRow .piece::before {
  --notch: calc(var(--outer-notch) + var(--indent));
  border-radius: 0 0 5px 5px;
}
.addInstructionButton {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 26px;
  padding: 0 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}
@container (max-width: 300px) {
  .addInstructionButton span {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    overflow: hidden;
  }
}
.blockCard[data-drag-position="inside"] > .childrenDropZone {
  outline: 2px dashed var(--abs-accent);
  background: var(--abs-accent-bg);
}
.blockCard:is([data-drag-position="above"], [data-drag-position="below"])::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  z-index: 1;
  height: 4px;
  border-radius: 4px;
  background: var(--abs-accent-soft);
  box-shadow: 0 0 0 1px #fff;
  pointer-events: none;
}
.blockCard[data-drag-position="above"]::after { top: -3px; }
.blockCard[data-drag-position="below"]::after { bottom: -3px; }
@media (max-width: 600px) {
  .blockCard { --indent: 17px; }
  .blockHeader { padding: 12px 9px 10px; gap: 6px; }
  .blockHeadline { font-size: 12px; min-height: 20px; }
  .fields { gap: 5px; }
  .addInstructionButton { min-height: 30px; }
}
</style>
