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
      <button  @click="copyCode(code)" :class="$style.button2"><i class="fa-solid fa-copy" /><span>Copier</span></button>
      <button  @click="downloadCode(code)" :class="$style.button1"><i class="fa-solid fa-download" /><span>Télécharger .ino</span></button>
    </div>
    <pre ref="scrollBox" :class="$style.pre1"><code id="code-output"><span v-for="(line, index) in lines" :key="index"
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
border-color: var(--abs-muted);
background-color: var(--abs-surface);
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
border-color: var(--abs-muted);
background-color: var(--abs-muted);
padding-inline: calc(var(--spacing) * 2.5);
padding-block: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--abs-muted);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--abs-muted);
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
background-color: var(--abs-accent);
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
      background-color: var(--abs-accent);
    }
  }

}

.codeLine { cursor:pointer; }
.codeLine:hover { background:var(--abs-line); }
.highlightedLine { background:color-mix(in srgb, var(--abs-accent) 20%, transparent); color:var(--abs-text); }
.pre1 {
flex: 1;
overflow: auto;
background-color: var(--abs-surface);
padding: calc(var(--spacing) * 4);
font-family: var(--font-mono);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-leading: var(--leading-relaxed);
line-height: var(--leading-relaxed);
color: var(--abs-success);

}

/* LOT2-A panneau code Light */
:global([data-theme="light"]) .codePanel { background: var(--abs-surface); color: var(--abs-text); border-left: 1px solid var(--abs-line); }
:global([data-theme="light"]) .pre { background: var(--abs-surface-2); color: var(--abs-text); }

:global([data-theme=light]) .codeActions,:global([data-theme=light]) .pre{background:var(--abs-surface);color:var(--abs-text)}:global([data-theme=light]) .codeLine{color:var(--abs-text)}</style>
