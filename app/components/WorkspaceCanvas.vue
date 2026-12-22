<script setup lang="ts">
import { computed, ref } from 'vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useHistoryStore } from '~/stores/history'
import { useUiStore } from '~/stores/ui'
import { analyzePinResources } from '~/services/pinDiagnostics'
import { useBlockDnD } from '~/composables/useBlockDnD'
import WorkspaceBlock from './WorkspaceBlock.vue'
const workspace = useWorkspaceStore()
const history = useHistoryStore()
const ui = useUiStore()
const pinDiagnostics = computed(() => analyzePinResources(workspace.blocks))
const { hover, acceptDrag, drop } = useBlockDnD()
const editedId = ref<string | null>(null)
const editedName = ref('')
const visibleBlocks = computed(() => workspace.activeFunctionId
  ? workspace.functions.filter(fn => fn.id === workspace.activeFunctionId)
  : workspace.blocks.filter(b => b.key !== 'function_def'))
function rootDrop(event: DragEvent) {
  drop(event, workspace.activeFunctionId, workspace.activeFunctionId ? (workspace.findBlock(workspace.activeFunctionId)?.children.length ?? 0) : workspace.blocks.length)
}
function editName(id: string) {
  editedId.value = id
  editedName.value = String(workspace.findBlock(id)?.fields.name ?? '')
}
function commitName() {
  if (editedId.value) workspace.renameFunction(editedId.value, editedName.value)
  editedId.value = null
}
function onTabClick(id: string, event: MouseEvent) {
  if (workspace.activeFunctionId === id && window.matchMedia?.('(pointer: coarse)').matches) editName(id)
  else workspace.selectFunction(id)
  if (event.detail >= 2) editName(id)
}
</script>

<template>
  <main :class="$style.workspacePanel">
    <nav :class="$style.functionTabs" aria-label="Fonctions" role="tablist">
      <button type="button" role="tab" :aria-selected="workspace.activeFunctionId === null"
        data-function-tab="setup" :class="[$style.tab, workspace.activeFunctionId === null && $style.selected]"
        @click="workspace.selectFunction(null)">Setup</button>
      <div v-for="fn in workspace.functions" :key="fn.id" :class="$style.functionTab">
        <input v-if="editedId === fn.id" :value="editedName" :class="$style.renameInput" aria-label="Renommer la fonction"
          @input="editedName = ($event.target as HTMLInputElement).value" @keydown.enter="commitName"
          @keydown.esc="editedId = null" @blur="commitName" @click.stop />
        <button v-else type="button" role="tab" :aria-selected="workspace.activeFunctionId === fn.id"
          :data-function-tab="fn.id" :class="[$style.tab, workspace.activeFunctionId === fn.id && $style.selected]"
          :title="`Double-cliquer pour renommer ${fn.fields.name}`"
          @click="onTabClick(fn.id, $event)" @dblclick.prevent="editName(fn.id)">{{ fn.fields.name }}</button>
        <button type="button" :class="$style.closeTab" :aria-label="`Supprimer la fonction ${fn.fields.name}`"
          @click.stop="workspace.deleteFunction(fn.id)">×</button>
      </div>
      <button type="button" :class="$style.addTab" @click="workspace.createFunction()">+ Nouvelle fonction</button>
      <div :class="$style.historyControls">
        <button type="button" :class="$style.historyButton" aria-label="Annuler la modification"
          :disabled="!history.canUndo" @click="history.undo()"><i class="fa-solid fa-rotate-left" aria-hidden="true" /></button>
        <button type="button" :class="$style.historyButton" aria-label="Rétablir la modification"
          :disabled="!history.canRedo" @click="history.redo()"><i class="fa-solid fa-rotate-right" aria-hidden="true" /></button>
        <button type="button" :class="$style.historyButton" aria-label="Afficher l'historique"
          :aria-expanded="ui.historyOpen" @click="ui.historyOpen = !ui.historyOpen"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true" /> Historique</button>
      </div>
    </nav>
    <aside v-if="ui.historyOpen" id="workspace-history-panel" :class="$style.historyPanel" aria-label="Historique des modifications">
      <strong :class="$style.historyTitle">Historique des modifications</strong>
      <button v-for="(entry, index) in history.timeline" :key="index" type="button"
        :class="[$style.historyEntry, index === history.currentIndex && $style.historyActive]"
        :aria-current="index === history.currentIndex ? 'step' : undefined"
        @click="history.jumpTo(index)">
        <span>{{ index === 0 ? 'État initial' : 'Modification ' + index }}</span>
        <small>{{ new Date(entry.recordedAt).toLocaleTimeString('fr-FR') }}</small>
      </button>
      <p v-if="history.timeline.length === 1" :class="$style.historyHint">Aucune modification à annuler.</p>
    </aside>
    <div  :class="$style.workspaceToolbar">
      <h2 :class="$style.programTitle">Programme</h2>
      <button id="btn-pin-diagnostics" type="button"
        :class="[$style.diagnosticsToggle, pinDiagnostics.some(item => item.severity === 'error') && $style.diagnosticsError]"
        @click="ui.pinDiagnosticsOpen = true">
        <i class="fa-solid fa-microchip" aria-hidden="true" /> Broches · {{ pinDiagnostics.length }}
      </button>
      <span id="block-count"  :class="$style.blockCount">{{ workspace.blockCount }} bloc{{ workspace.blockCount > 1 ? 's' : '' }}</span>
    </div>
    <div id="workspace"  @dragover="acceptDrag($event)" @dragleave.self="hover = null" @drop.self="rootDrop" :class="$style.workspaceViewport">
      <div v-if="visibleBlocks.length === 0" id="empty-notice"  :class="$style.emptyPlaceholder">
        <i class="fa-solid fa-puzzle-piece"  :class="$style.i1" />
        <p  :class="$style.p2">Glissez-déposez des blocs ici pour construire et imbriquer votre programme</p>
        <p  :class="$style.p1">Commencez par un bloc « Initialisation (Setup) » ou « Boucle (Loop) »</p>
      </div>
      <div id="workspace-blocks" 
        :class="[$style.blockList, hover === 'inside' ? $style.state1 : '']"
        @dragover="acceptDrag($event)" @drop="rootDrop">
        <WorkspaceBlock v-for="block in visibleBlocks" :key="block.id" :block="block" />
      </div>
    </div>
  </main>
</template>

<style module>
.workspacePanel {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: auto;
  background: var(--abs-bg);
}
.workspaceToolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 14px 20px;
}
.programTitle {
  margin-right: auto;
  font-size: 15px;
  font-weight: 600;
  color: var(--abs-text);
}
.blockCount {
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--abs-surface-2);
  color: var(--abs-muted);
  font-size: 11px;
}
.workspaceViewport {
  position: relative;
  flex: 1 0 auto;
  padding: 0 20px 30px;
}
.emptyPlaceholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--abs-muted);
  padding: 20px;
  text-align: center;
  pointer-events: none;
}
.i1 { font-size: 42px; opacity: .4; }
.p2 { font-size: 14px; font-weight: 600; }
.p1 { font-size: 12px; }
.blockList {
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-height: 100%;
  max-width: 860px;
  margin-inline: auto;
  border-radius: 8px;
}
.state1 { outline: 2px dashed var(--abs-accent); background: var(--abs-accent-bg); }
@media (max-width: 1024px), (pointer: coarse) {
  .workspaceViewport { padding: 0 12px 26px 36px; }
  .workspaceToolbar { padding: 10px 12px; }
}
@media (max-width: 600px) {
  .blockList { gap: 16px; }
}
.functionTabs { display:flex; align-items:center; gap:3px; flex-shrink:0; padding:6px 10px 0; overflow-x:auto; min-height:42px; border-bottom:1px solid var(--abs-line); background:var(--abs-surface); scrollbar-width:thin; scrollbar-color:var(--abs-muted) transparent; }
.functionTabs::-webkit-scrollbar { height:3px; }
.functionTabs::-webkit-scrollbar-thumb { background:var(--abs-muted); border-radius:3px; }
.functionTabs::-webkit-scrollbar-track { background:transparent; }
.functionTab { display:flex; align-items:center; flex-shrink:0; background:var(--abs-line); border:1px solid var(--abs-surface-2); border-bottom:0; border-radius:5px 5px 0 0; }
.tab { flex-shrink:0; padding:8px 14px; font-size:12px; font-weight:600; white-space:nowrap; color:var(--abs-muted); border-bottom:2px solid transparent; }
.selected { color:var(--abs-accent-soft); border-bottom-color:var(--abs-accent); }
.closeTab { padding:4px 8px; color:var(--abs-muted); font-size:14px; }
.closeTab:hover { color:var(--abs-danger); }
.addTab { padding:7px 12px; border:1px dashed var(--abs-muted); border-radius:4px; font-size:11px; white-space:nowrap; color:var(--abs-accent-soft); }
.renameInput { width:110px; background:var(--abs-bg); border:1px solid var(--abs-accent); color:var(--abs-text); font-size:12px; padding:7px; }


.historyControls { display:flex; align-items:center; gap:4px; margin-left:auto; }
.historyButton { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:6px 9px;
  color:var(--abs-muted); background:var(--abs-line); border:1px solid var(--abs-surface-2);
  border-radius:var(--radius-md); white-space:nowrap; font-size:var(--text-xs); }
.historyButton:hover:not(:disabled) { border-color:var(--abs-accent); color:var(--abs-accent-soft); }
.historyButton:disabled { opacity:.35; cursor:not-allowed; }
.historyPanel { position:absolute; top:44px; right:12px; z-index:25; width:min(290px,calc(100% - 24px)); max-height:360px;
  overflow-y:auto; display:flex; flex-direction:column; gap:5px; padding:12px; border:1px solid var(--abs-surface-2);
  border-radius:var(--radius-lg); background:var(--abs-surface); box-shadow:0 12px 30px rgba(0,0,0,.28); }
.historyTitle { margin-bottom:5px; font-size:var(--text-xs); color: var(--abs-muted); }
.historyEntry { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px;
  font-size:var(--text-xs); text-align:left; color:var(--abs-muted); border-radius:var(--radius-md); }
.historyEntry:hover { background:var(--abs-line); }
.historyEntry.historyActive { background:var(--abs-line); color:var(--abs-accent-soft); }
.historyEntry small,.historyHint { color:var(--abs-muted); font-size:10px; }
@media (max-width:1024px) {
  .historyControls { display:none; }
  .historyPanel { top:52px; left:50%; right:auto; transform:translateX(-50%); width:min(290px,calc(100% - 24px)); }
}
.diagnosticsToggle { display:inline-flex; align-items:center; gap:6px; padding:3px 7px; color:var(--abs-accent-soft); background:var(--abs-line); border:1px solid var(--abs-surface-2); border-radius:var(--radius-md); font-size:10px; white-space:nowrap; }
.diagnosticsToggle:hover { border-color:var(--abs-accent); }
.diagnosticsError { color:var(--abs-danger); }
</style>
