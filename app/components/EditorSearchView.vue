<script setup lang="ts">
import { blockDefinitions } from '#shared/data/blocks'
import type { Block } from '#shared/types/blocks'
import { DEMO_EDITOR_MESSAGE } from '#shared/saas/editorRights'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import { useCompilerStore } from '~/stores/compiler'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useEditorAccessStore } from '~/stores/editorAccess'
import LibrariesModal from './LibrariesModal.vue'
import AppFooter from './AppFooter.vue'

defineProps<{ active: boolean; preparingDrop: boolean }>()
const emit = defineEmits<{ close: [] }>()
const projects = useProjectsStore()
const workspace = useWorkspaceStore()
const compiler = useCompilerStore()
const usb = useUsbUploaderStore()
const access = useEditorAccessStore()

function instruction(block: Block): string {
  const { pin, mode, state, ms } = block.fields
  if ([pin, mode, state, ms].some(value => typeof value === 'object')) return blockDefinitions[block.key].title
  if (block.key === 'pin_mode') return `Configurer Broche ${pin} en ${mode}`
  if (block.key === 'digital_write') return `Écrire ${state}`
  if (block.key === 'delay') return `Attendre ${ms} ms`
  return blockDefinitions[block.key].title
}
function summary(block: Block): string {
  const label = block.key === 'setup' ? 'Setup' : block.key === 'loop' ? 'Loop' : instruction(block)
  return block.children.length ? label + ' — ' + block.children.map(instruction).join(' · ') : label
}
function openCompiler(upload: boolean) {
  emit('close')
  if (upload) compiler.open = true
  else void compiler.compile()
}
</script>

<template>
  <!-- Le champ de recherche et la source du glisser-déposer restent montés. -->
  <div :class="active ? [$style.searchView, preparingDrop && $style.preparing] : $style.passThrough"
    :role="active ? 'region' : undefined" :aria-label="active ? 'Recherche de blocs et bibliothèques' : undefined">
    <header v-if="active" :class="$style.header">
      <h2>Éditeur de blocs<span> — {{ projects.activeProject?.name || 'Projet' }} · Arduino Uno R3</span></h2>
      <small v-if="access.demo" :title="DEMO_EDITOR_MESSAGE">Mode démo</small>
      <button type="button" :class="$style.close" aria-label="Fermer la recherche et revenir au programme" @click="emit('close')">
        <i class="fa-solid fa-xmark" aria-hidden="true" />
      </button>
      <button type="button" :class="$style.compile" :disabled="!access.rights.compile || compiler.status === 'running' || usb.uploading"
        :title="access.rights.compile ? undefined : DEMO_EDITOR_MESSAGE" @click="openCompiler(false)">Compiler</button>
      <button type="button" :class="$style.upload" :disabled="!access.rights.upload || usb.uploading"
        :title="access.rights.upload ? undefined : DEMO_EDITOR_MESSAGE" @click="openCompiler(true)">Téléverser</button>
    </header>
    <div :class="active ? $style.layout : $style.passThrough">
      <slot />
      <div v-if="active" :class="$style.details">
        <section :class="$style.program">
          <h2>Programme</h2>
          <button v-for="block in workspace.blocks" :key="block.id" type="button" title="Revenir au programme"
            @click="emit('close')">{{ summary(block) }}</button>
          <p v-if="!workspace.blocks.length">Ajoutez un bloc pour commencer.</p>
        </section>
        <LibrariesModal inline />
      </div>
    </div>
    <AppFooter v-if="active" documentation home />
  </div>
</template>

<style module>
.passThrough { display: contents; }
.searchView {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  overflow: auto;
  overscroll-behavior: contain;
  background: var(--abs-night);
}
/* Dès la prise du bloc, révéler les cibles sans déplacer le bouton sous le pointeur. */
.preparing { background: transparent; pointer-events: none; }
.preparing .header, .preparing .details, .preparing > footer { visibility: hidden; }
.preparing :global([data-palette-key]) { pointer-events: auto; }
.header, .layout {
  color-scheme: dark;
  --abs-bg: #0f172a;
  --abs-surface: #111a2e;
  --abs-surface-2: #1e293b;
  --abs-text: #e8eef7;
  --abs-line: #334155;
  --abs-muted: #9fb0c3;
  --abs-accent: #2dd4bf;
  --abs-accent-soft: #5eead4;
  color: var(--abs-text);
  font-size: 13px;
  line-height: 1.4;
}
.header {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 32px;
  min-height: 74px;
  border: 1px solid #263449;
  background: var(--abs-surface);
}
.header h2, .program h2 { font-size: 16px; font-weight: 700; line-height: 22px; letter-spacing: normal; }
.header h2 { margin-right: auto; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.header small { color: #fde68a; white-space: nowrap; margin-right: 8px; }
.header button { min-width: 160px; min-height: 44px; border: 1px solid var(--abs-line); border-radius: 10px; font-size: 14px; font-weight: 600; }
.header button:disabled { cursor: not-allowed; }
.header .upload { min-height: 42px; color: #042f2e; background: var(--abs-accent); border: none; }
.header .close { min-width: 36px; border: 0; font-size: 16px; }
.header button:enabled:hover, .program button:hover { border-color: var(--abs-accent); outline: 1px solid var(--abs-accent); }
.layout {
  flex: 1 0 auto;
  display: grid;
  grid-template-columns: 340px minmax(0, 940px);
  align-content: start;
  align-items: start;
  gap: 20px;
  margin-inline: auto;
  width: min(100%, 1440px);
  padding: 32px;
}
.details { display: grid; gap: 16px; min-width: 0; }
.program {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  background: var(--abs-surface);
  border: 1px solid #263449;
  border-radius: 16px;
  max-height: max(215px, 42vh);
  overflow: auto;
}
.program button {
  background: var(--abs-surface-2);
  border-radius: 10px;
  padding: 14px;
  font-size: 13.5px;
  line-height: 19px;
  font-weight: 500;
  overflow-wrap: anywhere;
  text-align: left;
}
@media (max-width: 1024px) {
  .header { padding: 3px 16px; min-height: 52px; }
  .header h2 span, .header .compile, .header .upload { display: none; }
  .layout { padding: 16px; grid-template-columns: minmax(0, 1fr); }
}
</style>
