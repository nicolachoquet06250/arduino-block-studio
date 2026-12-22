<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useProjectsStore } from '~/stores/projects'
import { useHistoryStore } from '~/stores/history'
import { useUiStore } from '~/stores/ui'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useRoute, useSeoMeta } from '#imports'
import { editorDescription, editorTitle } from '#shared/services/socialMetadata'
import type { EditorMode } from '~/services/editorMode'

const usb = useUsbUploaderStore()
const projects = useProjectsStore()
const history = useHistoryStore()
const ui = useUiStore()
const access = useEditorAccessStore()
const desktopPaletteOpen = ref(false)
const editorTheme = ref('light')
onMounted(() => { const stored = window.localStorage.getItem('arduino-block-studio.landing-theme'); if (stored === 'dark' || stored === 'system' || stored === 'light') editorTheme.value = stored })
// `?mode=wiring` (lien de la section câblage de la landing) ouvre
// directement la vue câblage ; sinon mode Blocs par défaut.
// `?demo=1` est le point d'entrée démo de la home, mais la règle est
// systématique (Nicolas 2026-12-17) : déconnecté = démo, connecté =
// droits du plan réel, quel que soit le lien d'arrivée. La résolution
// se fait dans projects.initCloud() via la session serveur.
useSeoMeta({ title: editorTitle, description: editorDescription, ogTitle: editorTitle, ogDescription: editorDescription, ogImage: '/icons/icon-512.png', twitterCard: 'summary_large_image' })
const route = useRoute()
const editorMode = ref<EditorMode>(route.query.mode === 'wiring' ? 'wiring' : 'blocks')
const leftOpen = ref(false)
const searching = ref(false)
const preparingDrop = ref(false)
function releaseDrop() { preparingDrop.value = false }
function prepareDrop(event: MouseEvent) {
  if (showSearch.value && event.button === 0 && (event.target as Element).closest('[data-palette-key]')) {
    preparingDrop.value = true
    window.addEventListener('mouseup', releaseDrop, { once: true })
  }
}
const showSearch = computed(() => editorMode.value === 'blocks' && searching.value && !!ui.paletteSearch.trim())
function closeDrawers() {
  searching.value = false
  leftOpen.value = false
  ui.rightDrawerOpen = false
  releaseDrop()
  window.removeEventListener('mouseup', releaseDrop)
}
function focusPaletteToggle() {
  void nextTick(() => {
    const toggle = [...document.querySelectorAll<HTMLButtonElement>('button[aria-controls="mobile-palette"]')]
      .find(button => button.offsetWidth > 0)
    toggle?.focus({ preventScroll: true })
  })
}
function closeSearch() {
  desktopPaletteOpen.value = false
  closeDrawers()
  focusPaletteToggle()
}
function afterBlockAdded() {
  const drawerWasOpen = leftOpen.value
  closeDrawers()
  if (drawerWasOpen) focusPaletteToggle()
}
function startDrag() {
  // Attendre que le navigateur ait fixé l’image du glisser-déposer.
  if (showSearch.value) requestAnimationFrame(closeDrawers)
}
watch(editorMode, mode => {
  if (mode === 'wiring') { leftOpen.value = false; desktopPaletteOpen.value = false }
})
function toggleLeft() { ui.rightDrawerOpen = false; leftOpen.value = !leftOpen.value }
function toggleRight() { leftOpen.value = false; ui.rightDrawerOpen = !ui.rightDrawerOpen }
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && showSearch.value) { event.preventDefault(); closeSearch(); return }
  if (event.key === 'Escape') closeDrawers()
  if (projects.open || !(event.ctrlKey || event.metaKey) || event.altKey) return
  const element = event.target
  if (element instanceof Element && element.closest('input, textarea, select, [contenteditable="true"]')) return
  const key = event.key.toLowerCase()
  if (key === 'z') {
    if (event.shiftKey ? history.redo() : history.undo()) event.preventDefault()
  } else if (key === 'y' && !event.shiftKey && history.redo()) event.preventDefault()
}
onMounted(() => {
  projects.initialize()
  // Un lien enseignant garde la priorité pour que la copie de consultation
  // reste isolée des projets personnels et de leur synchronisation.
  void projects.initCloud().then(() => {
    if (!projects.cloudUser) return
    const teacherCopy = route.query.projetClasse !== undefined
    const rawId = teacherCopy ? route.query.projetClasse : route.query.projet
    if (typeof rawId !== 'string' || !/^[1-9]\d*$/.test(rawId)) return
    const projectId = Number(rawId)
    if (!Number.isSafeInteger(projectId)) return
    if (teacherCopy) void projects.openClassProjectCopy(projectId)
    else void projects.openCloudProject(projectId)
  })
  history.reset()
  window.addEventListener('keydown', onKeydown)
  void usb.startWatching()
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('mouseup', releaseDrop)
  usb.stopWatching()
})
</script>

<template>
  <div :class="$style.appShell" :data-theme="editorTheme" :data-editor-access="access.resolved ? access.rights.kind : 'verification'">
    <AppHeader :inert="showSearch" />
    <div v-if="access.resolved && access.demo" :class="$style.demoBanner" role="status" :inert="showSearch">
      <strong>Mode démo</strong>
      <span>Compilation et téléversement désactivés. Vos projets restent sur cet appareil.</span>
      <NuxtLink to="/connexion">Se connecter</NuxtLink>
      <NuxtLink to="/inscription">Créer un compte</NuxtLink>
    </div>
    <div v-if="projects.classSession?.status === 'active'" :inert="showSearch" :class="$style.classBanner" role="status">
      <strong>Session à plusieurs active</strong>
      <span>Classe « {{ projects.classSession.className }} » : tout nouveau projet créé sera enregistré dans le cloud dans cette classe et visible par votre enseignant, sans consommer vos projets personnels.</span>
      <NuxtLink to="/dashboard/vue-ensemble">Mon espace</NuxtLink>
    </div>
    <div v-if="projects.classConsultation" :inert="showSearch" :class="$style.classBanner" role="status">
      <strong>Consultation</strong>
      <span>Projet de {{ projects.classConsultation.authorDisplayName }} ({{ projects.classConsultation.className }}) ouvert en copie locale : vos modifications ne sont pas renvoyées à l'élève.</span>
      <NuxtLink to="/dashboard/projets-classe">Projets par classe</NuxtLink>
    </div>
    <div :class="[$style.mainLayout, (!desktopPaletteOpen || editorMode === 'wiring') ? $style.paletteCollapsed : '']"
      :data-desktop-palette="desktopPaletteOpen && editorMode === 'blocks' ? 'open' : 'closed'">
      <!-- These controls and the overlay do not exist visually in the desktop layout. -->
      <nav :class="$style.drawerControls" :inert="showSearch" aria-label="Panneaux de l'éditeur">
        <button v-if="editorMode === 'blocks'" type="button" :class="$style.drawerToggle" aria-label="Afficher la palette de blocs"
          aria-controls="mobile-palette" :aria-expanded="leftOpen" @click="toggleLeft">
          <i class="fa-solid fa-bars" aria-hidden="true" /><span>Blocs</span>
        </button>
        <div :class="$style.mobileHistory" aria-label="Commandes d'historique">
          <button type="button" aria-label="Annuler la modification" :class="$style.historyButton"
            :disabled="!history.canUndo" @click="history.undo()">
            <i class="fa-solid fa-rotate-left" aria-hidden="true" />
          </button>
          <button type="button" aria-label="Rétablir la modification" :class="$style.historyButton"
            :disabled="!history.canRedo" @click="history.redo()">
            <i class="fa-solid fa-rotate-right" aria-hidden="true" />
          </button>
          <button type="button" aria-label="Afficher l'historique" :class="$style.historyButton"
            :aria-expanded="ui.historyOpen" aria-controls="workspace-history-panel" @click="ui.historyOpen = !ui.historyOpen">
            <i class="fa-solid fa-clock-rotate-left" aria-hidden="true" />
          </button>
        </div>
        <button type="button" :class="$style.drawerToggle" aria-label="Afficher le simulateur et le code"
          aria-controls="mobile-inspector" :aria-expanded="ui.rightDrawerOpen" @click="toggleRight">
          <span>Simulateur</span><i class="fa-solid fa-sliders" aria-hidden="true" />
        </button>
      </nav>
      <button v-if="editorMode === 'blocks'" type="button" :class="$style.desktopPaletteToggle" :inert="showSearch"
        :aria-label="desktopPaletteOpen ? 'Replier le panneau Palette' : 'Déplier le panneau Palette'"
        aria-controls="mobile-palette" :aria-expanded="desktopPaletteOpen"
        @click="desktopPaletteOpen = !desktopPaletteOpen">
        <i class="fa-solid" :class="desktopPaletteOpen ? 'fa-chevron-left' : 'fa-chevron-right'" aria-hidden="true" />
      </button>
      <button v-if="!showSearch && (leftOpen || ui.rightDrawerOpen)" type="button" :class="$style.drawerBackdrop"
        aria-label="Fermer les panneaux" @click="closeDrawers" />
      <EditorSearchView v-if="editorMode === 'blocks'" :active="showSearch" :preparing-drop="preparingDrop" @close="closeSearch">
        <BlockPalette id="mobile-palette" :expanded-search="showSearch"
          :class="!showSearch && [$style.leftDrawer, leftOpen && $style.drawerVisible]"
          @search-input="searching = true" @mousedown="prepareDrop" @dragstart="startDrag"
          @block-added="afterBlockAdded" @touch-drag-start="closeDrawers" />
      </EditorSearchView>
      <div :class="$style.workspaceRegion" :inert="showSearch && !preparingDrop">
        <div :class="$style.editorModeBar">
          <div :class="$style.editorSwitch" role="group" aria-label="Mode d'édition">
            <label :class="$style.modeControl">
              <span :class="editorMode === 'blocks' ? $style.modeActive : ''">Blocs</span>
              <input id="editor-mode-switch" type="checkbox" role="switch" aria-label="Mode câblage"
                :checked="editorMode === 'wiring'" @change="editorMode = ($event.target as HTMLInputElement).checked ? 'wiring' : 'blocks'" />
              <span :class="$style.switchTrack" aria-hidden="true"><span :class="$style.switchThumb" /></span>
              <span :class="editorMode === 'wiring' ? $style.modeActive : ''">Câblage</span>
            </label>
          </div>
          <button type="button" :class="$style.cloudIndicator" :data-cloud-state="projects.cloudState"
            :title="projects.cloudError || projects.cloudLabel" @click="projects.open = true">
            <i class="fa-solid" :class="projects.cloudState === 'enregistre' ? 'fa-cloud' : projects.cloudState === 'en-cours' || projects.cloudState === 'chargement' ? 'fa-cloud-arrow-up' : projects.cloudState === 'demo' ? 'fa-hard-drive' : 'fa-triangle-exclamation'" aria-hidden="true" />
            <span role="status">{{ projects.cloudLabel }}</span>
          </button>
        </div>
        <WorkspaceCanvas v-show="editorMode === 'blocks'" />
        <WiringEditor v-show="editorMode === 'wiring'" />
      </div>
      <RightSidebar id="mobile-inspector" :inert="showSearch" :class="[$style.rightDrawer, ui.rightDrawerOpen ? $style.drawerVisible : '']" />
    </div>
    <AppFooter :inert="showSearch" />
    <AddChildModal /><CompilationModal /><ProjectsModal /><PinDiagnostics /><LibrariesModal /><ToastArea />
  </div>
</template>

<style module>
.demoBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:var(--abs-amber-bg); color:var(--abs-amber-soft); border-bottom:1px solid var(--abs-line); font-size:12px; }
.demoBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.demoBanner a { color:var(--abs-accent-soft); font-weight:700; }
.classBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:var(--abs-accent-bg); color:var(--abs-accent-soft); border-bottom:1px solid var(--abs-line); font-size:13px; }
.classBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.classBanner a { color:var(--abs-accent-soft); font-weight:700; }
.appShell { display:flex; height:100vh; height:100dvh; flex-direction:column; overflow:hidden; background-color: var(--abs-surface); color:var(--abs-text); }
.mainLayout { display:flex; flex:1; min-height:0; min-width:0; position:relative; overflow:hidden; }
.drawerControls, .drawerBackdrop, .desktopPaletteToggle { display:none; }
.workspaceRegion { container-type:inline-size; display:flex; flex:1; min-width:0; min-height:0; flex-direction:column; }
.cloudIndicator { position:absolute; right:12px; display:inline-flex; align-items:center; gap:6px; padding:5px 9px; border:1px solid var(--abs-surface-2); border-radius:99px; background:var(--abs-surface); color:var(--abs-muted); font-size:11px; white-space:nowrap; }
.cloudIndicator[data-cloud-state="enregistre"] { color:var(--abs-success); border-color:var(--color-emerald-700, var(--abs-surface-2)); }
.cloudIndicator[data-cloud-state="erreur"], .cloudIndicator[data-cloud-state="hors-ligne"] { color:var(--abs-amber-soft); }
@container (max-width: 720px) { .cloudIndicator span { display:none; } }
.editorModeBar { position:relative; display:flex; justify-content:center; align-items:center; flex:none; min-height:46px; padding:5px 52px; border-bottom:1px solid var(--abs-line); background:var(--abs-surface); }
.editorSwitch { display:flex; align-items:center; padding:5px 9px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-lg); background:var(--abs-surface); }
.modeControl { display:flex; align-items:center; gap:9px; font-size:12px; color:var(--abs-muted); cursor:pointer; white-space:nowrap; }
.modeActive { color:var(--abs-accent-soft); font-weight:600; }
.modeControl input { position:absolute; width:1px; height:1px; opacity:0; }
.switchTrack { display:flex; align-items:center; width:34px; height:19px; padding:2px; border-radius:99px; background:var(--abs-muted); transition:background .15s; }
.switchThumb { width:15px; height:15px; background:white; border-radius:50%; transition:transform .15s; }
.modeControl input:checked + .switchTrack { background:var(--abs-accent); }
.modeControl input:checked + .switchTrack .switchThumb { transform:translateX(15px); }
.modeControl input:focus-visible + .switchTrack { outline:2px solid var(--abs-accent-soft); outline-offset:3px; }



@media (min-width: 1025px) {
  /* The palette slides on its own composited layer; the editor reclaims its space. */
  .mainLayout {
    --desktop-palette-width: 340px;
    padding-left: var(--desktop-palette-width);
    transition: padding-left .28s cubic-bezier(.2, .8, .2, 1);
  }
  .mainLayout.paletteCollapsed { padding-left: 0; }
  .leftDrawer {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    height: 100%;
    transform: translateX(0);
    visibility: visible;
    transition: transform .28s cubic-bezier(.2, .8, .2, 1), visibility 0s;
    will-change: transform;
  }
  .paletteCollapsed .leftDrawer {
    transform: translateX(-100%);
    visibility: hidden;
    transition: transform .28s cubic-bezier(.2, .8, .2, 1), visibility 0s linear .28s;
  }
  .desktopPaletteToggle {
    position: absolute;
    z-index: 31;
    top: 5px;
    left: calc(var(--desktop-palette-width) - 16px);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--abs-surface-2);
    border-radius: var(--radius-md);
    background: var(--abs-surface);
    color: var(--abs-muted);
    transition: left .28s cubic-bezier(.2, .8, .2, 1), border-color .15s ease, color .15s ease;
  }
  .desktopPaletteToggle:hover, .desktopPaletteToggle:focus-visible {
    border-color: var(--abs-accent);
    color: var(--abs-accent-soft);
  }
  .paletteCollapsed .desktopPaletteToggle { left: 12px; }
  .workspaceRegion > main > nav[role="tablist"] {
    transition: padding-left .28s cubic-bezier(.2, .8, .2, 1);
  }
  .paletteCollapsed .workspaceRegion > main > nav[role="tablist"] { padding-left: 52px; }
}


@media (max-width: 1024px) {
  .workspaceRegion > main { min-width:0; }
  .editorModeBar { min-height:94px; padding:49px 8px 5px; }
  .drawerControls { position:absolute; display:flex; justify-content:space-between; top:12px; left:12px; right:12px; z-index:30; pointer-events:none; gap:8px; }
  .drawerToggle { display:flex; align-items:center; justify-content:center; gap:8px; padding:6px 10px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-lg); background-color: var(--abs-surface); color: var(--abs-muted); font-size:var(--text-xs); box-shadow:0 2px 8px rgba(0,0,0,.2); pointer-events:auto; }
  .mobileHistory { display:flex; align-items:center; gap:3px; pointer-events:auto; }
  .historyButton { display:flex; align-items:center; justify-content:center; width:32px; height:32px; flex-shrink:0;
    border:1px solid var(--abs-surface-2); border-radius:var(--radius-md); background:var(--abs-line); color:var(--abs-muted); font-size:12px; }
  .historyButton:disabled { opacity:.35; cursor:not-allowed; }
  .historyButton[aria-expanded="true"], .historyButton:hover:not(:disabled) { border-color:var(--abs-accent); color:var(--abs-accent-soft); }
  .drawerToggle[aria-expanded="true"] { color:var(--abs-accent-soft); border-color:var(--abs-accent); }
  .drawerBackdrop { display:block; position:absolute; inset:0; z-index:27; background:rgba(2,6,23,.5); }
  .leftDrawer, .rightDrawer { position:absolute !important; top:0; bottom:0; height:100%; overflow:hidden; z-index:28 !important; padding-top:44px; transition:transform .18s ease; }
  .leftDrawer { left:0; width:min(358px, calc(100vw - 30px)) !important; transform:translateX(-102%); visibility:hidden; }
  .rightDrawer { right:0; width:min(384px, calc(100vw - 30px)) !important; transform:translateX(102%); visibility:hidden; }
  .drawerVisible { transform:translateX(0); visibility:visible; }
}
@media (max-width:360px) {
  .drawerControls { gap:3px; }
  .drawerToggle[aria-label="Afficher le simulateur et le code"] span { display:none; }
}
@media (prefers-reduced-motion: reduce) {
  .leftDrawer, .rightDrawer, .mainLayout, .desktopPaletteToggle, .workspaceRegion > main > nav[role="tablist"] { transition:none; }
}
@media (max-width: 600px) {
  .demoBanner, .classBanner { font-size: 11px; gap: 3px 12px; padding: 6px 12px; }
  .drawerControls { top: 6px; }
  .editorModeBar { min-height: 78px; padding-top: 40px; }
}
@media (max-height: 600px) {
  .demoBanner, .classBanner { gap: 2px 8px; padding-block: 4px; }
}
</style>
