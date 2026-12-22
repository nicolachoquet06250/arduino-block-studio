<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import { useCodeExport } from '~/composables/useCodeExport'
import { generateBlockCodeMap, blockAtCodeLine, codeRangeForBlock } from '~/services/codeMap'
import { useCodeNavigationStore } from '~/stores/codeNavigation'
import { useUiStore } from '~/stores/ui'
import { blockDefinitions } from '#shared/data/blocks'
const workspace = useWorkspaceStore()
const projects = useProjectsStore()
const nav = useCodeNavigationStore()
const ui = useUiStore()
const mapped = computed(() => generateBlockCodeMap(workspace.blocks, projects.selectedLibraries))
const code = computed(() => mapped.value.code)
const lines = computed(() => code.value.split('\n'))
const scrollBox = ref<HTMLElement | null>(null)
const selectedRange = computed(() => nav.selectedBlockId ? codeRangeForBlock(mapped.value.ranges, nav.selectedBlockId) : null)
function selectedLine(line: number): boolean {
  const range = selectedRange.value
  if (!range) return false
  const block = workspace.findBlock(range.blockId)
  // Structure blocks enclose instructions; highlight just their C++ delimiters.
  if (block && blockDefinitions[block.key].type === 'container') {
    return line === range.startLine || line === range.endLine
  }
  return line >= range.startLine && line <= range.endLine
}
async function clickCodeLine(line: number) {
  const id = blockAtCodeLine(mapped.value.ranges, line)
  nav.selectLine(line, id)
  if (!id) return
  workspace.selectFunction(workspace.containingFunction(id))
  await nextTick()
  const found = [...document.querySelectorAll<HTMLElement>('[data-block-id]')].find(el => el.dataset.blockId === id)
  found?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
}
watch([() => nav.selectedBlockId, () => ui.rightTab, () => ui.rightDrawerOpen], async () => {
  const id = nav.selectedBlockId
  if (ui.rightTab !== 'code') return
  if (!id) return
  await nextTick()
  const range = codeRangeForBlock(mapped.value.ranges, id)
  if (range && scrollBox.value) {
    const el = scrollBox.value.querySelector<HTMLElement>(`[data-code-line="${range.startLine}"]`)
    // Scroll only the code viewport; never scroll the workspace or its drawer.
    if (el) scrollBox.value.scrollTop = Math.max(0, el.offsetTop - scrollBox.value.offsetTop - scrollBox.value.clientHeight / 3)
  }
})
const { copyCode, downloadCode } = useCodeExport()
</script>
<template>
  <div id="tab-code"  :class="$style.codePanel">
    <div  :class="$style.codeActions">
      <button  @click="copyCode(code)"><i class="fa-solid fa-copy" /><span>Copier</span></button>
      <button  @click="downloadCode(code)" :class="$style.download"><i class="fa-solid fa-download" /><span>Télécharger .ino</span></button>
    </div>
    <pre ref="scrollBox" :class="$style.code"><code id="code-output"><span v-for="(line, index) in lines" :key="index"
      :data-code-line="index + 1"
      :class="[selectedLine(index + 1) && $style.highlightedLine, $style.codeLine]"
      @click="clickCodeLine(index + 1)">{{ line }}{{ index < lines.length - 1 ? '\n' : '' }}</span></code></pre>
  </div>
</template>

<style module>
.codePanel {
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  color: var(--abs-text);
  background: var(--abs-surface);
}
.codeActions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  border-bottom: 1px solid var(--abs-line);
  padding: 8px;
}
.codeActions button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  font-size: 12px;
  font-weight: 500;
  border: 1px solid var(--abs-line);
  border-radius: 7px;
}
.codeActions button:hover { border-color: var(--abs-accent); }
.download { background: var(--abs-teal); color: var(--abs-slate); }
.codeLine { cursor: pointer; }
.codeLine:hover { background: var(--abs-surface-2); }
.highlightedLine { background: var(--abs-accent-bg); color: var(--abs-accent-soft); }
.code {
  flex: 1;
  overflow: auto;
  background: var(--abs-surface);
  color: var(--abs-text);
  padding: 16px;
  font: 12px/1.6 var(--abs-font-code);
}
</style>
