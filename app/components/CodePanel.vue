<script setup lang="ts">
import { useEditorAccessStore } from '~/stores/editorAccess'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import { useCodeExport } from '~/composables/useCodeExport'
import { generateBlockCodeMap, blockAtCodeLine, codeRangeForBlock } from '~/services/codeMap'
import { useCodeNavigationStore } from '~/stores/codeNavigation'
import { useUiStore } from '~/stores/ui'
import { blockDefinitions } from '#shared/data/blocks'
const access = useEditorAccessStore()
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
// Une sélection peut commencer hors du panneau (Ctrl+A, sélection traversante).
function preventCodeCopy(event: Event) {
  if (!access.demo || !scrollBox.value) return
  const selection = document.getSelection()
  if (!selection || selection.isCollapsed) return
  for (let i = 0; i < selection.rangeCount; i++) {
    if (selection.getRangeAt(i).intersectsNode(scrollBox.value)) {
      event.preventDefault()
      return
    }
  }
}
onMounted(() => {
  document.addEventListener('copy', preventCodeCopy)
  document.addEventListener('cut', preventCodeCopy)
})
onUnmounted(() => {
  document.removeEventListener('copy', preventCodeCopy)
  document.removeEventListener('cut', preventCodeCopy)
})
function preventInDemo(event: Event) {
  if (access.demo) event.preventDefault()
}
const { copyCode, downloadCode } = useCodeExport()
</script>
<template>
  <div id="tab-code" :class="$style.codePanel">
    <div v-if="access.demo" :class="$style.locked">
      <NuxtLink to="/inscription">Créer un compte</NuxtLink> pour copier ou télécharger le code.
    </div>
    <div v-else :class="$style.codeActions">
      <button @click="copyCode(code)" :class="$style.button2"><i class="fa-solid fa-copy" aria-hidden="true" /><span>Copier</span></button>
      <button @click="downloadCode(code)" :class="$style.button1"><i class="fa-solid fa-download" aria-hidden="true" /><span>Télécharger .ino</span></button>
    </div>
    <pre ref="scrollBox" :class="[$style.pre1, access.demo && $style.preview]"
      @contextmenu="preventInDemo" @selectstart="preventInDemo" @dragstart="preventInDemo"
      @copy="preventInDemo" @cut="preventInDemo"><code id="code-output"><span v-for="(line, index) in lines" :key="index"
      :data-code-line="index + 1"
      :class="[selectedLine(index + 1) && $style.highlightedLine, $style.codeLine]"
      @click="clickCodeLine(index + 1)">{{ line }}{{ index < lines.length - 1 ? '\n' : '' }}</span></code></pre>
  </div>
</template>

<style module>
.preview, .preview * { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.locked { background: var(--color-slate-900); color: var(--color-slate-200); padding: 10px 12px; font-size: 13px; }
.locked a { color: light-dark(#00777c, #5eead4); font-weight: 700; }
.codePanel {
display: flex;
flex: 1;
flex-direction: column;
overflow: hidden;

}

.codeActions {
display: flex;
justify-content: flex-end;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 2) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 2) * calc(1 - var(--ui-space-x-reverse)));
  }
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 2);

}

.button2 {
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
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2.5);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-200);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-700);
    }
  }

}

.button1 {
display: flex;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 1) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 1) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: 0.25rem;
background-color: var(--color-brand-600);
padding-inline: calc(var(--spacing) * 2.5);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-white);
--ui-shadow: 0 1px 3px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--color-brand-500);
    }
  }

}

.codeLine { cursor:pointer; }
.codeLine:hover { background:var(--color-slate-800); }
.highlightedLine { background:color-mix(in srgb, var(--color-brand-500) 20%, transparent); color:var(--color-slate-100); }
.pre1 {
flex: 1;
overflow: auto;
background-color: var(--color-slate-950);
padding: calc(var(--spacing) * 4);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-leading: var(--leading-relaxed);
line-height: var(--leading-relaxed);
color: var(--color-emerald-400);

}
</style>
