<script setup lang="ts">
import blockColors from '~/assets/css/blockColors.module.css'
import { blockPieces, pieceLabels } from '~/services/blockPieces'
import { computed } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { useBlockWorkspace } from '~/composables/useBlockWorkspace'
import { useUiStore } from '~/stores/ui'
import { useDebuggerStore } from '~/stores/debugger'
import { useCodeNavigationStore } from '~/stores/codeNavigation'
import { useBlockDnD } from '~/composables/useBlockDnD'
import type { Block } from '#shared/types/blocks'
import BlockFields from './BlockFields.vue'
import MatrixEditor from './MatrixEditor.vue'

const props = defineProps<{ block: Block, preview?: boolean, errors?: Map<string, string> }>()
const workspace = useBlockWorkspace()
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
const piece = computed(() => blockPieces[props.block.key])
const breakpoint = computed(() => !props.preview && debuggerStore.breakpointIds.includes(props.block.id))
const selected = computed(() => !props.preview && codeNavigation.selectedBlockId === props.block.id)
const diagnostic = computed(() => props.errors?.get(props.block.id))
const canBreakpoint = computed(() => definition.value.type !== 'container')
function overCard(event: DragEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  acceptDrag(event, event.clientY - rect.top < rect.height / 2 ? 'above' : 'below')
}
</script>

<template>
  <div :data-block-id="block.id" :data-key="block.key" :data-color="definition.color" :data-piece="piece[0]"
    :data-selected="selected" :data-disabled="!!block.disabled && workspace.canToggleBlock(block)" :data-breakpoint="breakpoint"
    :data-block-error="diagnostic"
    :style="{ '--piece': 'url(/figma-blocks/' + piece[1] + '.svg)' }"
    :class="[$style.blockCard, blockColors[definition.color],
      !preview && debuggerStore.currentBlockId === block.id && debuggerStore.enabled && $style.debugCurrent]"
    :draggable="!preview"
    @dragstart="startBlockDrag($event, block.id)" @dragend="hover = null"
    @dragover="overCard" @dragleave.stop="hover = null" @drop="dropBeside($event, block)">
    <div :class="$style.blockHeader" @pointerdown="startTouchBlockDrag($event, block.id)"
      @click.stop="codeNavigation.selectBlock(block.id)">
      <div :class="$style.blockHeadline">
        <span>{{ definition.title }}</span>
        <span :class="$style.pieceLabel">{{ pieceLabels[piece[0]] }}</span>
        <div v-if="!preview" :class="$style.headerActions" @pointerdown.stop @touchstart.stop @pointerup.stop @dragstart.stop.prevent>
          <button v-if="workspace.canToggleBlock(block)" type="button"
            :title="block.disabled ? 'Réactiver le bloc' : 'Désactiver le bloc'"
            :aria-label="(block.disabled ? 'Réactiver ' : 'Désactiver ') + definition.title"
            @click.stop="workspace.toggleBlock(block.id)">
            <i class="fa-solid" :class="block.disabled ? 'fa-play' : 'fa-ban'" aria-hidden="true" />
          </button>
          <button type="button" title="Voir le C++" :aria-label="`Voir le C++ de ${definition.title}`" @click.stop="showCode">
            <i class="fa-solid fa-code" aria-hidden="true" />
          </button>
          <button type="button" draggable="false" title="Supprimer le bloc" :aria-label="`Supprimer ${definition.title}`"
            :class="$style.deleteButton" @click.stop="workspace.removeBlock(block.id)">
            <i class="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <button v-if="!preview && canBreakpoint" type="button" draggable="false" :class="$style.breakpointButton"
          :aria-label="breakpoint ? 'Retirer point d’arrêt' : 'Ajouter point d’arrêt'" :aria-pressed="breakpoint"
          @pointerdown.stop @touchstart.stop @pointerup.stop="toggleBreakpointOnPointerUp"
          @dragstart.stop.prevent @click.stop="toggleBreakpointOnClick">
          <i class="fa-solid fa-circle" aria-hidden="true" />
        </button>
      </div>
      <div :class="$style.fields">
        <BlockFields :block="block" />
      </div>
      <MatrixEditor v-if="block.key === 'matrix_custom'"
        :model-value="Array.isArray(block.fields.grid) ? block.fields.grid : []"
        @update:model-value="workspace.updateField(block.id, 'grid', $event)" />
      <button v-if="diagnostic" type="button" :class="$style.error" @click.stop="ui.pinDiagnosticsOpen = true">
        <i class="fa-solid fa-circle-exclamation" aria-hidden="true" /> {{ diagnostic }}
      </button>
    </div>
    <template v-if="definition.type === 'container'">
      <div :class="$style.childrenDropZone" :data-drop-inside="block.id"
        @dragover="acceptDrag($event, 'inside')" @dragleave.stop="hover = null" @drop="drop($event, block.id)">
        <WorkspaceBlock v-for="child in block.children" :key="child.id" :block="child" :preview="preview" :errors="errors" />
        <div v-if="!preview && block.children.length === 0" :class="$style.emptyChildren">
          Glissez un bloc ici pour l'imbriquer
        </div>
      </div>
      <div v-if="!preview" :class="$style.addInstructionRow">
        <button type="button" @click.stop="ui.childModalParent = block.id" :class="$style.addInstructionButton">
          <i class="fa-solid fa-plus" aria-hidden="true" /><span>Ajouter une instruction à l'intérieur</span>
        </button>
      </div>
    </template>
  </div>
</template>

<style module>
.blockCard[data-piece] {
  position:relative;
  isolation:isolate;
  background:transparent;
  min-width:160px;
  font-optical-sizing:none;
  color:white;
  font:600 13px/16px 'Inter Variable', Inter, sans-serif;
  --edge:initial;
}
.blockCard[data-selected="true"] { --edge:drop-shadow(0 0 2px #00d9bf) drop-shadow(0 0 1px #00d9bf); }
.debugCurrent[data-piece] { --edge:drop-shadow(0 0 3px #fbbf24) drop-shadow(0 0 2px #fbbf24); }
.blockCard:has([data-drop-error]) { z-index:4; }
.blockCard[data-block-error], .blockCard:has(> .blockHeader :invalid) { --edge:drop-shadow(0 0 2px #ef1727) drop-shadow(0 0 1px #ef1727); }
.blockCard[data-disabled="true"] { filter:grayscale(1); opacity:.55; }
.error { background:#fee2e2; color:#991b1b; border-radius:6px; padding:6px 10px; text-align:left; font-size:11px; }
.blockHeader {
  position:relative;
  display:grid;
  grid-template-columns:minmax(0,1fr);
  gap: 10px;
  padding:14px;
  cursor:grab;
  touch-action:auto;
  user-select:none;
}
/* Les tranches fixes conservent les encoches à leur taille d'origine.
   Le tenon chevauche l'encoche du bloc suivant. */
.blockHeader::before, .childrenDropZone::before {
  content:"";
  position:absolute;
  pointer-events:none;
  z-index:-1;
  inset:0 0 -11px;
  border-image:var(--piece) 16 8 18 98 fill / 16px 8px 18px 98px stretch;
  filter:var(--edge, none);
}
/* La famille Opérations partage le puzzle E/S. La teinte transforme
   uniquement le fond #0d9488 en #0e7490 et garde le trait noir. */
.blockCard[data-color="operation"] > .blockHeader::before {
  filter:brightness(.8134) hue-rotate(20.61deg) saturate(1.0945) var(--edge,);
}
/* Conteneurs en C : en-tête et cavité grandissent indépendamment. */
.blockCard:has(> .childrenDropZone) > .blockHeader { padding-bottom:10px; min-height:44px; }
.blockCard:has(> .childrenDropZone) > .blockHeader::before {
  bottom:-93px;
  border-image:var(--piece) 16 8 94 98 fill / 16px 8px 94px 98px stretch;
  clip-path:inset(-4px -4px 81px);
}
.childrenDropZone {
  position:relative;
  display:flex;
  flex-direction:column;
  gap: 2px;
  margin-left:22px;
  padding:2px 3px 2px 0;
  min-height:54px;
}
.childrenDropZone::before {
  inset:-76px 0 -39px -22px;
  border-image:var(--piece) 87 8 40 98 fill / 87px 8px 40px 98px stretch;
  clip-path:inset(87px -4px -4px);
}
.blockCard[data-piece="hat"] > .childrenDropZone::before,
.blockCard[data-key="else"] > .childrenDropZone::before {
  top:-44px;
  border-image:var(--piece) 55 8 40 98 fill / 55px 8px 40px 98px stretch;
  clip-path:inset(55px -4px -4px);
}
.blockHeadline { display:flex; align-items:center; justify-content:space-between; gap: 6px; overflow-wrap:anywhere; }
.pieceLabel { text-align:right; text-transform:uppercase; font-size:8.5px; line-height:10px; font-weight:700; }
.headerActions { position:absolute; top:8px; right:8px; display:flex; gap: 2px; opacity:0; }
.headerActions button, .breakpointButton, .addInstructionButton {
  display:inline-flex; align-items:center; justify-content:center; border-radius:6px; cursor:pointer;
}
.headerActions button { width:28px; height:28px; background:#0f172a47; }
.headerActions button:hover, .addInstructionButton:hover { background:#0f172a80; }
.headerActions .deleteButton:hover { background:#b91c1c; }
.blockHeader:is(:hover,:focus-within) .pieceLabel { display:none; }
.blockHeader:is(:hover,:focus-within) .headerActions { opacity:1; }
.blockHeader:is(:hover,:focus-within) .blockHeadline { padding-right:86px; }
.breakpointButton { position:absolute; top:9px; left:-13px; width:26px; height:26px; color:#fff; opacity:0; }
.breakpointButton i { border:2px solid #fff; border-radius:50%; color:transparent; font-size:10px; background:#0f172a66; }
.breakpointButton:is(:hover,:focus-visible,[aria-pressed="true"]) i { color:#e72535; }
.blockHeader:hover .breakpointButton { opacity:.45; }
.blockHeader .breakpointButton:is(:hover,:focus-visible,[aria-pressed="true"]) { opacity:1; }
.fields { display:flex; flex-wrap:wrap; align-items:center; column-gap: 8px; row-gap: 6px; }
.fields:not(:has(> span)) { display:none; }
.emptyChildren {
  display:flex; align-items:center;
  min-height:40px;
  margin:8px 12px 0 22px;
  padding:4px 10px;
  border:1px dashed light-dark(#94a3b8,#53617b);
  border-radius:8px;
  color:light-dark(#475569,#cbd5e1);
  background:light-dark(#0f172a0d,#ffffff08);
  font-size:11px;
}
.addInstructionRow { display:flex; justify-content:flex-end; padding-right:6px; height:28px; }
.addInstructionButton { gap: 6px; padding:0 8px; font-size:11px; }
.addInstructionButton:not(:hover,:focus-visible) span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
@media (pointer:coarse), (max-width:1024px) {
  .blockHeadline { min-height:34px; }
  .pieceLabel { display:none; }
  .blockHeader:is(:hover,:focus-within) .blockHeadline { padding-right:0; }
  .headerActions { position:static; opacity:1; }
  .headerActions button { width:32px; height:34px; }
  .breakpointButton { opacity:.45; left:-34px; top:10px; width:34px; height:34px; }
}
@media (max-width:600px) {
  .blockHeader { padding:9px 8px; gap: 6px; }
  .blockHeadline { flex-wrap:wrap; font-size:12px; }
  .headerActions { margin-left:auto; }
  .breakpointButton { top:9px; }
  .emptyChildren { margin-left:10px; }
}
</style>
