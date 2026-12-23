<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { usePublicTheme } from '~/composables/usePublicTheme'
import { interfaceThemeFor } from '#shared/saas/themePreference'
import { useProjectsStore } from '~/stores/projects'
import { useHistoryStore } from '~/stores/history'
import { useUiStore } from '~/stores/ui'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useRoute, useSeoMeta } from '#imports'
import { editorDescription, editorTitle } from '#shared/services/socialMetadata'
import type { EditorMode } from '~/services/editorMode'

const usb = useUsbUploaderStore()
const projects = useProjectsStore()
const { theme } = usePublicTheme()
const history = useHistoryStore()
const ui = useUiStore()
const access = useEditorAccessStore()
const desktopPaletteOpen = ref(false)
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
watch(editorMode, mode => {
  if (mode === 'wiring') { leftOpen.value = false; desktopPaletteOpen.value = false }
})
function closeDrawers() { leftOpen.value = false; ui.rightDrawerOpen = false }
function toggleLeft() { ui.rightDrawerOpen = false; leftOpen.value = !leftOpen.value }
function toggleRight() { leftOpen.value = false; ui.rightDrawerOpen = !ui.rightDrawerOpen }
function onKeydown(event: KeyboardEvent) {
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
  // ?projetClasse=<id> : consultation enseignant en copie locale
  // (SPEC-81), après résolution de la session serveur.
  void projects.initCloud().then(() => {
    const classProjectId = Number(route.query.projetClasse)
    const projectId = Number(route.query.projet)
    if (Number.isInteger(classProjectId) && classProjectId > 0) void projects.openClassProjectCopy(classProjectId)
    else if (Number.isSafeInteger(projectId) && projectId > 0) void projects.openCloudProject(projectId)
  })
  history.reset()
  window.addEventListener('keydown', onKeydown)
  void usb.startWatching()
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  usb.stopWatching()
})
</script>

<template>
  <div :class="$style.appShell" :data-theme="projects.cloudUser ? interfaceThemeFor(projects.cloudUser.themePreference) : theme" :data-editor-access="access.resolved ? access.rights.kind : 'verification'">
    <AppHeader />
    <div v-if="access.resolved && access.demo" :class="$style.demoBanner" role="status">
      <strong>Mode démo</strong>
      <span>Compilation et téléversement désactivés — créez un compte ou connectez-vous pour les activer. Blocs, câblage et simulateur restent utilisables ; aucun projet n'est enregistré sur le serveur.</span>
      <NuxtLink to="/connexion">Se connecter</NuxtLink>
      <NuxtLink to="/inscription">Créer un compte</NuxtLink>
    </div>
    <div v-if="projects.classSession?.status === 'active'" :class="$style.classBanner" role="status">
      <strong>Session à plusieurs active</strong>
      <span>Classe « {{ projects.classSession.className }} » : tout nouveau projet créé sera enregistré dans le cloud dans cette classe et visible par votre enseignant, sans consommer vos projets personnels.</span>
      <NuxtLink to="/dashboard/vue-ensemble">Mon espace</NuxtLink>
    </div>
    <div v-if="projects.classConsultation" :class="$style.classBanner" role="status">
      <strong>Consultation</strong>
      <span>Projet de {{ projects.classConsultation.authorDisplayName }} ({{ projects.classConsultation.className }}) ouvert en copie locale : vos modifications ne sont pas renvoyées à l'élève.</span>
      <NuxtLink to="/dashboard/projets-classe">Projets par classe</NuxtLink>
    </div>
    <div :class="[$style.mainLayout, (!desktopPaletteOpen || editorMode === 'wiring') ? $style.paletteCollapsed : '']"
      :data-desktop-palette="desktopPaletteOpen && editorMode === 'blocks' ? 'open' : 'closed'">
      <!-- These controls and the overlay do not exist visually in the desktop layout. -->
      <nav :class="$style.drawerControls" aria-label="Panneaux de l'éditeur">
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
      <button v-if="editorMode === 'blocks'" type="button" :class="$style.desktopPaletteToggle"
        :aria-label="desktopPaletteOpen ? 'Replier le panneau Palette' : 'Déplier le panneau Palette'"
        aria-controls="mobile-palette" :aria-expanded="desktopPaletteOpen"
        @click="desktopPaletteOpen = !desktopPaletteOpen">
        <i class="fa-solid" :class="desktopPaletteOpen ? 'fa-chevron-left' : 'fa-chevron-right'" aria-hidden="true" />
      </button>
      <button v-if="leftOpen || ui.rightDrawerOpen" type="button" :class="$style.drawerBackdrop"
        aria-label="Fermer les panneaux" @click="closeDrawers" />
      <BlockPalette v-if="editorMode === 'blocks'" id="mobile-palette" :class="[$style.leftDrawer, leftOpen ? $style.drawerVisible : '']"
        @block-added="closeDrawers" @touch-drag-start="closeDrawers" />
      <div :class="$style.workspaceRegion">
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
      <RightSidebar id="mobile-inspector" :class="[$style.rightDrawer, ui.rightDrawerOpen ? $style.drawerVisible : '']" />
    </div>
    <AppFooter />
    <AddChildModal /><CompilationModal /><ProjectsModal /><PinDiagnostics /><LibrariesModal /><ToastArea />
  </div>
</template>

<style module>
.demoBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:#3b2f0b; color:#fde68a; border-bottom:1px solid #92600e; font-size:13px; }
.demoBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.demoBanner a { color:#5eead4; font-weight:700; }
.classBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:#042f2e; color:#99f6e4; border-bottom:1px solid #115e59; font-size:13px; }
.classBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.classBanner a { color:#5eead4; font-weight:700; }
.appShell[data-theme="light"] { color-scheme:light; }
.appShell[data-theme="dark"] { color-scheme:dark; }
.appShell { color-scheme:light dark; display:flex; height:100vh; height:100dvh; flex-direction:column; overflow:hidden; background-color:var(--color-slate-950); color:var(--color-slate-100); }
.mainLayout { display:flex; flex:1; min-height:0; min-width:0; position:relative; overflow:hidden; }
.drawerControls, .drawerBackdrop, .desktopPaletteToggle { display:none; }
.workspaceRegion { display:flex; flex:1; min-width:0; min-height:0; flex-direction:column; }
.cloudIndicator { position:absolute; right:12px; display:inline-flex; align-items:center; gap:6px; padding:5px 9px; border:1px solid var(--color-slate-700); border-radius:99px; background:var(--color-slate-900); color:var(--color-slate-300); font-size:11px; white-space:nowrap; }
.cloudIndicator[data-cloud-state="enregistre"] { color:var(--color-emerald-400); border-color:var(--color-emerald-700, var(--color-slate-700)); }
.cloudIndicator[data-cloud-state="erreur"], .cloudIndicator[data-cloud-state="hors-ligne"] { color:var(--color-amber-400); }
@media (max-width: 720px) { .cloudIndicator span { display:none; } }
.editorModeBar { position:relative; display:flex; justify-content:center; align-items:center; flex:none; min-height:46px; padding:5px 52px; border-bottom:1px solid var(--color-slate-800); background:var(--color-slate-900); }
.editorSwitch { display:flex; align-items:center; padding:5px 9px; border:1px solid var(--color-slate-700); border-radius:var(--radius-lg); background:var(--color-slate-900); }
.modeControl { display:flex; align-items:center; gap:9px; font-size:12px; color:var(--color-slate-400); cursor:pointer; white-space:nowrap; }
.modeActive { color:var(--color-brand-400); font-weight:600; }
.modeControl input { position:absolute; width:1px; height:1px; opacity:0; }
.switchTrack { display:flex; align-items:center; width:34px; height:19px; padding:2px; border-radius:99px; background:var(--color-slate-600); transition:background .15s; }
.switchThumb { width:15px; height:15px; background:white; border-radius:50%; transition:transform .15s; }
.modeControl input:checked + .switchTrack { background:var(--color-brand-600); }
.modeControl input:checked + .switchTrack .switchThumb { transform:translateX(15px); }
.modeControl input:focus-visible + .switchTrack { outline:2px solid var(--color-brand-400); outline-offset:3px; }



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
    border: 1px solid var(--color-slate-700);
    border-radius: var(--radius-md);
    background: var(--color-slate-900);
    color: var(--color-slate-300);
    transition: left .28s cubic-bezier(.2, .8, .2, 1), border-color .15s ease, color .15s ease;
  }
  .desktopPaletteToggle:hover, .desktopPaletteToggle:focus-visible {
    border-color: var(--color-brand-500);
    color: var(--color-brand-400);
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
  .drawerToggle { display:flex; align-items:center; justify-content:center; gap:8px; padding:6px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-lg); background-color:var(--color-slate-900); color:var(--color-slate-200); font-size:var(--text-xs); box-shadow:0 2px 8px rgba(0,0,0,.2); pointer-events:auto; }
  .mobileHistory { display:flex; align-items:center; gap:3px; pointer-events:auto; }
  .historyButton { display:flex; align-items:center; justify-content:center; width:32px; height:32px; flex-shrink:0;
    border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:var(--color-slate-800); color:var(--color-slate-300); font-size:12px; }
  .historyButton:disabled { opacity:.35; cursor:not-allowed; }
  .historyButton[aria-expanded="true"], .historyButton:hover:not(:disabled) { border-color:var(--color-brand-500); color:var(--color-brand-400); }
  .drawerToggle[aria-expanded="true"] { color:var(--color-brand-400); border-color:var(--color-brand-500); }
  .drawerBackdrop { display:block; position:absolute; inset:0; z-index:27; background:rgba(2,6,23,.5); }
  .leftDrawer, .rightDrawer { position:absolute !important; top:0; bottom:0; height:100%; overflow:hidden; z-index:28 !important; padding-top:44px; transition:transform .18s ease; }
  .leftDrawer { left:0; width:min(358px, calc(100vw - 32px)) !important; transform:translateX(-102%); visibility:hidden; }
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
</style>
