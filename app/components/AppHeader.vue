<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { exampleMenu } from '#shared/data/examples'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import { useDebuggerStore } from '~/stores/debugger'
import { useUiStore } from '~/stores/ui'
import { useSimulationClock } from '~/composables/useSimulationClock'
import { useToast } from '~/composables/useToast'
import { useDragTrash } from '~/composables/useDragTrash'
import { useCompilerStore } from '~/stores/compiler'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useProjectsStore } from '~/stores/projects'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { DEMO_EDITOR_MESSAGE } from '#shared/saas/editorRights'
import BrandMark from './BrandMark.vue'
import type { ExampleKey } from '#shared/types/blocks'

const docsHref = '/docs/'
const workspace = useWorkspaceStore()
const compiler = useCompilerStore()
const usb = useUsbUploaderStore()
const projects = useProjectsStore()
const access = useEditorAccessStore()
const simulator = useSimulatorStore()
const debuggerStore = useDebuggerStore()
const ui = useUiStore()
const { toggle, stop, startDebug, pause, resume, step } = useSimulationClock()
const { showToast } = useToast()
const { visible: trashVisible, over: trashOver, drop: dropOnTrash } = useDragTrash()

type HeaderMenu = 'project' | 'tools' | 'mobile'
const openMenu = ref<HeaderMenu | null>(null)
const examplesOpen = ref(false)
const desktopMenus = ref<HTMLElement | null>(null)
const mobileMenus = ref<HTMLElement | null>(null)

function closeMenus() { openMenu.value = null; examplesOpen.value = false }
function toggleMenu(menu: HeaderMenu) {
  if (openMenu.value === menu) closeMenus()
  else { openMenu.value = menu; examplesOpen.value = false }
}
function toggleExamples() { examplesOpen.value = !examplesOpen.value }
function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node
  if (openMenu.value && !desktopMenus.value?.contains(target) && !mobileMenus.value?.contains(target)) closeMenus()
}
function onDocumentKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMenus()
}
onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  document.addEventListener('keydown', onDocumentKeydown)
  debuggerStore.connect({ startDebug, pause, resume, step, stop })
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  document.removeEventListener('keydown', onDocumentKeydown)
  debuggerStore.connect(null)
})

function loadExample(key: ExampleKey) {
  stop()
  workspace.loadExample(key)
  projects.loadExampleWiring()
  closeMenus()
  showToast('Exemple chargé.', 'success')
}
function openProjects() { closeMenus(); projects.open = true }
function openLibraries() { closeMenus(); ui.librariesOpen = true }
function openDebug() { closeMenus(); ui.rightTab = 'debug' }
function clear() {
  closeMenus()
  stop()
  workspace.clearWorkspace()
  showToast('Espace de travail effacé.')
}
function trashDrop(event: DragEvent) {
  event.preventDefault()
  event.stopPropagation()
  if (dropOnTrash(event.clientX, event.clientY)) showToast('Bloc supprimé.', 'success')
}
</script>

<template>
  <header :class="$style.siteHeader">
    <div :class="$style.brandSection">
      <BrandMark section="Studio" />
      <span :class="$style.projectName">Éditeur de blocs<span v-if="projects.activeProject"> — {{ projects.activeProject.name }}</span> · Arduino Uno R3</span>
    </div>
    <div :class="$style.headerActions">
      <nav ref="desktopMenus" :class="$style.desktopMenus" aria-label="Navigation principale">
        <div :class="$style.menuAnchor">
          <button id="btn-project-menu" type="button" :class="$style.navButton"
            aria-haspopup="menu" aria-controls="header-project-menu"
            :aria-expanded="openMenu === 'project'" @click="toggleMenu('project')">
            <i class="fa-solid fa-folder-open" aria-hidden="true" />
            <span>Projet</span>
            <i class="fa-solid fa-chevron-down" :class="$style.chevron" aria-hidden="true" />
          </button>
          <div v-if="openMenu === 'project'" id="header-project-menu" role="menu" :class="$style.dropdown">
            <button id="btn-projects" type="button" role="menuitem" :class="$style.menuItem" @click="openProjects">
              <i class="fa-solid fa-folder-open" aria-hidden="true" /><span>Projets</span>
            </button>
            <button id="btn-examples" type="button" :class="$style.menuItem"
              aria-haspopup="menu" aria-controls="header-project-examples"
              :aria-expanded="examplesOpen" @click="toggleExamples">
              <i class="fa-solid fa-folder" :class="$style.examplesIcon" aria-hidden="true" />
              <span>Exemples</span>
              <i class="fa-solid fa-chevron-right" :class="$style.trailingIcon" aria-hidden="true" />
            </button>
            <div v-if="examplesOpen" id="header-project-examples" role="menu" :class="$style.submenu">
              <button v-for="example in exampleMenu" :key="example.key" role="menuitem"
                :class="$style.exampleItem" @click="loadExample(example.key)">
                <i class="fa-solid" :class="['fa-' + example.icon, $style[example.color]]" aria-hidden="true" />
                <span>{{ example.title }}</span>
              </button>
            </div>
          </div>
        </div>
        <div :class="$style.menuAnchor">
          <button id="btn-tools-menu" type="button" :class="$style.navButton"
            aria-haspopup="menu" aria-controls="header-tools-menu"
            :aria-expanded="openMenu === 'tools'" @click="toggleMenu('tools')">
            <i class="fa-solid fa-screwdriver-wrench" aria-hidden="true" />
            <span>Outils</span>
            <i class="fa-solid fa-chevron-down" :class="$style.chevron" aria-hidden="true" />
          </button>
          <div v-if="openMenu === 'tools'" id="header-tools-menu" role="menu" :class="$style.dropdown">
            <button id="btn-libraries" type="button" role="menuitem" :class="$style.menuItem" @click="openLibraries">
              <i class="fa-solid fa-book" aria-hidden="true" /><span>Bibliothèques</span>
            </button>
            <button id="btn-debug" type="button" role="menuitem" :class="$style.menuItem" @click="openDebug">
              <i class="fa-solid fa-bug" aria-hidden="true" /><span>Débogage</span>
            </button>
          </div>
        </div>
        <NuxtLink :to="docsHref" :class="$style.navButton" aria-label="Documentation" title="Documentation">
          <i class="fa-solid fa-book-open" aria-hidden="true" /><span>Aide</span>
        </NuxtLink>
      </nav>

      <button id="btn-run" type="button" :aria-label="simulator.running ? 'Arrêter' : 'Simuler'"
        :class="[$style.simulateButton, simulator.running ? $style.state1 : $style.state2]" @click="toggle">
        <i class="fa-solid" :class="simulator.running ? 'fa-stop' : 'fa-play'" aria-hidden="true" />
        <span>{{ simulator.running ? 'Arrêter' : 'Simuler' }}</span>
      </button>
      <button id="btn-compile" type="button" :aria-label="compiler.status === 'running' ? 'Compilation en cours' : 'Compiler'"
        :title="access.rights.compile ? undefined : DEMO_EDITOR_MESSAGE"
        :disabled="!access.rights.compile || compiler.status === 'running' || usb.uploading" :aria-busy="compiler.status === 'running'"
        :class="[$style.simulateButton, $style.compileButton]" @click="compiler.compile()">
        <i class="fa-solid" :class="compiler.status === 'running' ? 'fa-spinner fa-spin' : 'fa-gears'" aria-hidden="true" />
        <span>{{ compiler.status === 'running' ? 'Compilation…' : 'Compiler' }}</span>
      </button>
      <button id="btn-usb" type="button" :disabled="!access.rights.upload"
        :aria-label="usb.selected ? 'Arduino USB connecté' : 'Connecter un Arduino USB'"
        :title="access.rights.upload ? (usb.selected ? usb.portLabel : 'Connexion USB Arduino Uno') : DEMO_EDITOR_MESSAGE"
        :class="[$style.clearButton, $style.usbButton, usb.selected ? $style.usbConnected : '']"
        @click="compiler.open = true">
        <i class="fa-solid fa-usb" aria-hidden="true" />
        <span :class="$style.usbLabel">Arduino USB</span>
      </button>
      <button data-trash-trigger type="button" aria-label="Effacer" :class="$style.clearButton" @click="clear">
        <i class="fa-solid fa-trash-can" aria-hidden="true" />
        <span :class="$style.clearLabel">Effacer</span>
      </button>
      <div ref="mobileMenus" :class="$style.mobileMenus">
        <button id="btn-mobile-menu" type="button" :class="$style.clearButton"
          aria-label="Ouvrir le menu" aria-haspopup="menu" aria-controls="header-mobile-menu"
          :aria-expanded="openMenu === 'mobile'" @click="toggleMenu('mobile')">
          <i class="fa-solid fa-bars" aria-hidden="true" />
        </button>
        <div v-if="openMenu === 'mobile'" id="header-mobile-menu" role="menu" :class="$style.mobileDropdown">
          <div :class="$style.menuHeading">Projet</div>
          <button type="button" role="menuitem" :class="$style.menuItem" @click="openProjects">
            <i class="fa-solid fa-folder-open" aria-hidden="true" /><span>Projets</span>
          </button>
          <button id="btn-mobile-examples" type="button" :class="$style.menuItem"
            aria-haspopup="menu" aria-controls="header-mobile-examples"
            :aria-expanded="examplesOpen" @click="toggleExamples">
            <i class="fa-solid fa-folder" :class="$style.examplesIcon" aria-hidden="true" />
            <span>Exemples</span>
            <i class="fa-solid fa-chevron-right" :class="$style.trailingIcon" aria-hidden="true" />
          </button>
          <div v-if="examplesOpen" id="header-mobile-examples" role="menu" :class="$style.submenu">
            <button v-for="example in exampleMenu" :key="example.key" role="menuitem"
              :class="$style.exampleItem" @click="loadExample(example.key)">
              <i class="fa-solid" :class="['fa-' + example.icon, $style[example.color]]" aria-hidden="true" />
              <span>{{ example.title }}</span>
            </button>
          </div>
          <div :class="$style.menuDivider" />
          <div :class="$style.menuHeading">Outils</div>
          <button type="button" role="menuitem" :class="$style.menuItem" @click="openLibraries">
            <i class="fa-solid fa-book" aria-hidden="true" /><span>Bibliothèques</span>
          </button>
          <button type="button" role="menuitem" :class="$style.menuItem" @click="openDebug">
            <i class="fa-solid fa-bug" aria-hidden="true" /><span>Débogage</span>
          </button>
          <div :class="$style.menuDivider" />
          <NuxtLink :to="docsHref" role="menuitem" :class="$style.menuItem" @click="closeMenus">
            <i class="fa-solid fa-book-open" aria-hidden="true" />
            <span>Documentation</span>
          </NuxtLink>
        </div>
      </div>
      <div v-if="trashVisible" id="trash-drop-zone" data-trash-drop-zone
        aria-label="Déposer pour supprimer le bloc"
        :class="[$style.trashDropZone, trashOver ? $style.trashActive : '']"
        @dragover.prevent.stop @drop="trashDrop">
        <i class="fa-solid fa-trash-can" aria-hidden="true" />
        <span>Déposer pour supprimer</span>
      </div>
    </div>
  </header>
</template>

<style module>
.siteHeader {
  position:relative; z-index:40; display:flex; align-items:center; justify-content:space-between;
  flex-shrink:0; height:56px; min-height:56px; gap:10px; padding-inline:16px;
  border-bottom:1px solid var(--abs-line); background-color: var(--abs-surface);
}
.brandSection {
  display:flex; align-items:center; gap: 12px; flex-shrink:0; min-width:0; color:var(--abs-text);
}
.projectName {
  max-width: min(440px, calc(100vw - 1060px));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}
@media (max-width: 1330px) { .projectName { display: none; } }
.headerActions {
  display:flex; align-items:center; gap: 12px; min-width:0;
}
.desktopMenus { display:flex; align-items:center; gap:8px; }
.menuAnchor { position:relative; }
.navButton, .clearButton {
  display:flex; align-items:center; justify-content:center; gap: 6px;
  border:1px solid var(--abs-line); border-radius:10px;
  background:var(--abs-surface); color:var(--abs-text);
  padding:7px 11px; font-size:12px; text-decoration:none; white-space:nowrap;
}
.navButton { gap: 8px; }
.navButton:hover, .navButton[aria-expanded="true"], .clearButton:hover, .clearButton[aria-expanded="true"] {
  color:var(--abs-accent-soft); border-color:var(--abs-accent);
}
.navButton:focus-visible, .clearButton:focus-visible, .menuItem:focus-visible, .exampleItem:focus-visible {
  outline:2px solid var(--abs-accent-soft); outline-offset:2px;
}
.chevron { font-size:10px; color:var(--abs-muted); }
.dropdown, .mobileDropdown {
  position:absolute; top:calc(100% + 7px); z-index:55;
  width:246px; padding:6px; border:1px solid var(--abs-surface-2);
  border-radius:var(--radius-lg); background:var(--abs-surface);
  box-shadow:0 20px 35px rgb(0 0 0 / .38);
}
.dropdown { left:0; }
.menuItem, .exampleItem {
  display:flex; align-items:center; gap:12px; width:100%; text-align:left;
  min-height:37px; padding:8px 12px; border-radius:var(--radius-md);
  color: var(--abs-muted); font-size:12px; text-decoration:none;
}
.menuItem:hover, .exampleItem:hover { color:var(--abs-accent-soft); background:var(--abs-surface-2); }
.menuItem > i:first-child, .exampleItem > i:first-child { width:17px; text-align:center; flex-shrink:0; }
.menuItem > span, .exampleItem > span { flex:1; }
.trailingIcon { margin-left:auto; font-size:11px; color:var(--abs-muted); }
.examplesIcon { color:var(--abs-amber-soft); }
.submenu {
  margin:4px 0 7px 17px; padding:4px 0 4px 7px;
  border-left:1px solid var(--abs-surface-2);
}
.exampleItem { font-size:11px; min-height:33px; padding:6px 8px; }
.iconBlink { color:#facc15; }
.iconPotentiometer { color:#2dd4bf; }
.iconMatrix { color:#f472b6; }
.iconServo { color:#c084fc; }
.iconSerial { color:#4ade80; }
.simulateButton {
  display:flex; align-items:center; justify-content:center; gap: 8px;
  padding:7px 14px; color:white;
  white-space:nowrap; font-size:12px; font-weight:600;
  border-radius:10px;
}
.simulateButton:hover:not(:disabled) { filter:brightness(1.08); }
.simulateButton:disabled { opacity:.45; cursor:not-allowed; }
.clearButton:disabled { opacity:.45; cursor:not-allowed; }
.state1 { background:var(--color-red-600); }
.state2 { background:var(--color-emerald-600); }
.compileButton { background:var(--abs-surface); border:1px solid var(--abs-line); color:var(--abs-text); }
.usbButton { color:#042f2e; background:#2dd4bf; border-color:transparent; }
.usbConnected { background:var(--abs-accent-bg); color:var(--abs-accent-soft); border-color:var(--abs-accent); }
.usbLabel { white-space:nowrap; }
.clearButton:hover:not(:disabled)[data-trash-trigger] { color:var(--abs-danger); border-color:var(--abs-danger); }
.mobileMenus { display:none; position:relative; }
.menuHeading { padding:9px 12px 4px; color:var(--abs-muted); font-size:11px; font-weight:700; }
.menuDivider { margin:7px 9px; border-top:1px solid var(--abs-surface-2); }
.trashDropZone {
  position:fixed; right:8px; top:62px; z-index:65; width:min(230px,calc(100vw - 16px));
  min-height:84px; display:flex; align-items:center; justify-content:center; gap:9px;
  border:2px dashed var(--abs-danger); border-radius:var(--radius-lg);
  background:var(--abs-surface); color:var(--abs-danger); font-size:var(--text-sm);
  box-shadow:0 12px 24px rgb(0 0 0 / .3);
}
.trashActive { background:var(--color-red-900); color:var(--color-white); }
@media (max-width:1199px) {
  .siteHeader { padding-inline:8px; gap:5px; }
  .headerActions { gap:5px; }
  .desktopMenus { display:none; }
  .mobileMenus { display:block; }
  .simulateButton > span, .usbLabel, .clearLabel { display:none; }
  .simulateButton, .clearButton { width:36px; height:36px; padding:0; flex-shrink:0; }
  .mobileDropdown {
    right:0; left:auto; width:min(290px,calc(100vw - 16px));
    max-height:calc(100dvh - 68px); overflow-y:auto;
  }
}
@media (max-width:640px) {
  .siteHeader { min-width:0; }
  .brandSection { gap:4px; min-width:0; }
}

/* LOT2-A chrome editeur Light */
:global([data-theme="light"]) .siteHeader { background: var(--abs-surface); color: var(--abs-text); border-bottom: 1px solid var(--abs-line); }
:global([data-theme="light"]) .siteHeader button { color: var(--abs-text); }

</style>
