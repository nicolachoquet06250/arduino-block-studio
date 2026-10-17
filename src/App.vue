<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useWorkspaceStore } from '@/stores/workspace'
import AppHeader from '@/components/AppHeader.vue'
import BlockPalette from '@/components/BlockPalette.vue'
import WorkspaceCanvas from '@/components/WorkspaceCanvas.vue'
import RightSidebar from '@/components/RightSidebar.vue'
import AddChildModal from '@/components/AddChildModal.vue'
import ToastArea from '@/components/ToastArea.vue'
import CompilationModal from '@/components/CompilationModal.vue'
import { useUsbUploaderStore } from '@/stores/usbUploader'

const workspace = useWorkspaceStore()
const usb = useUsbUploaderStore()
const leftOpen = ref(false)
const rightOpen = ref(false)
function closeDrawers() { leftOpen.value = false; rightOpen.value = false }
function toggleLeft() { rightOpen.value = false; leftOpen.value = !leftOpen.value }
function toggleRight() { leftOpen.value = false; rightOpen.value = !rightOpen.value }
function onKeydown(event: KeyboardEvent) { if (event.key === 'Escape') closeDrawers() }
onMounted(() => {
  if (workspace.blocks.length === 0) workspace.loadExample('blink')
  window.addEventListener('keydown', onKeydown)
  void usb.startWatching()
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  usb.stopWatching()
})
</script>

<template>
  <div :class="$style.appShell">
    <AppHeader />
    <div :class="$style.mainLayout">
      <!-- These controls and the overlay do not exist visually in the desktop layout. -->
      <nav :class="$style.drawerControls" aria-label="Panneaux de l'éditeur">
        <button type="button" :class="$style.drawerToggle" aria-label="Afficher la palette de blocs"
          aria-controls="mobile-palette" :aria-expanded="leftOpen" @click="toggleLeft">
          <i class="fa-solid fa-bars" aria-hidden="true" /><span>Blocs</span>
        </button>
        <button type="button" :class="$style.drawerToggle" aria-label="Afficher le simulateur et le code"
          aria-controls="mobile-inspector" :aria-expanded="rightOpen" @click="toggleRight">
          <span>Simulateur</span><i class="fa-solid fa-sliders" aria-hidden="true" />
        </button>
      </nav>
      <button v-if="leftOpen || rightOpen" type="button" :class="$style.drawerBackdrop"
        aria-label="Fermer les panneaux" @click="closeDrawers" />
      <BlockPalette id="mobile-palette" :class="[$style.leftDrawer, leftOpen ? $style.drawerVisible : '']"
        @block-added="closeDrawers" @touch-drag-start="closeDrawers" />
      <WorkspaceCanvas />
      <RightSidebar id="mobile-inspector" :class="[$style.rightDrawer, rightOpen ? $style.drawerVisible : '']" />
    </div>
    <AddChildModal /><CompilationModal /><ToastArea />
  </div>
</template>

<style module>
.appShell { display:flex; height:100vh; height:100dvh; flex-direction:column; overflow:hidden; background-color:var(--color-slate-950); color:var(--color-slate-100); }
.mainLayout { display:flex; flex:1; min-height:0; min-width:0; position:relative; overflow:hidden; }
.drawerControls, .drawerBackdrop { display:none; }

@media (max-width: 1024px) {
  .mainLayout > main { min-width:0; }
  .drawerControls { position:absolute; display:flex; justify-content:space-between; top:12px; left:12px; right:12px; z-index:30; pointer-events:none; gap:8px; }
  .drawerToggle { display:flex; align-items:center; justify-content:center; gap:8px; padding:6px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-lg); background-color:var(--color-slate-900); color:var(--color-slate-200); font-size:var(--text-xs); box-shadow:0 2px 8px rgba(0,0,0,.2); pointer-events:auto; }
  .drawerToggle[aria-expanded="true"] { color:var(--color-brand-400); border-color:var(--color-brand-500); }
  .drawerBackdrop { display:block; position:absolute; inset:0; z-index:27; background:rgba(2,6,23,.5); }
  .leftDrawer, .rightDrawer { position:absolute !important; top:0; bottom:0; height:100%; overflow:hidden; z-index:28 !important; padding-top:44px; transition:transform .18s ease; }
  .leftDrawer { left:0; width:min(448px, calc(100vw - 30px)) !important; transform:translateX(-102%); visibility:hidden; }
  .rightDrawer { right:0; width:min(384px, calc(100vw - 30px)) !important; transform:translateX(102%); visibility:hidden; }
  .drawerVisible { transform:translateX(0); visibility:visible; }
}
@media (prefers-reduced-motion: reduce) {
  .leftDrawer, .rightDrawer { transition:none; }
}
</style>
