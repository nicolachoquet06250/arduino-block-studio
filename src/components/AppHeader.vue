<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { exampleMenu } from '@/data/examples'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { useDebuggerStore } from '@/stores/debugger'
import { useUiStore } from '@/stores/ui'
import { useSimulationClock } from '@/composables/useSimulationClock'
import { useToast } from '@/composables/useToast'
import { useDragTrash } from '@/composables/useDragTrash'
import { useCompilerStore } from '@/stores/compiler'
import { useUsbUploaderStore } from '@/stores/usbUploader'
import { useProjectsStore } from '@/stores/projects'
import BrandMark from './BrandMark.vue'
import type { ExampleKey } from '@/types/blocks'

const docsHref = import.meta.env.BASE_URL + 'docs/'
const workspace = useWorkspaceStore()
const compiler = useCompilerStore()
const usb = useUsbUploaderStore()
const projects = useProjectsStore()
const simulator = useSimulatorStore()
const debuggerStore = useDebuggerStore()
const ui = useUiStore()
const { toggle, stop, startDebug, pause, resume, step } = useSimulationClock()
const { showToast } = useToast()
const { visible: trashVisible, over: trashOver, drop: dropOnTrash } = useDragTrash()
function trashDrop(event: DragEvent) {
  event.preventDefault()
  event.stopPropagation()
  if (dropOnTrash(event.clientX, event.clientY)) showToast('Bloc supprimé.', 'success')
}
const examplesOpen = ref(false)
const examplesDropdown = ref<HTMLElement | null>(null)

function onDocumentPointerDown(event: PointerEvent) {
  if (examplesOpen.value && !examplesDropdown.value?.contains(event.target as Node)) {
    examplesOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
  debuggerStore.connect({ startDebug, pause, resume, step, stop })
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  debuggerStore.connect(null)
})

function loadExample(key: ExampleKey) {
  stop()
  workspace.loadExample(key)
  examplesOpen.value = false
  showToast('Exemple chargé.', 'success')
}
function clear() {
  stop()
  workspace.clearWorkspace()
  showToast('Espace de travail effacé.')
}
</script>

<template>
  <header  :class="$style.siteHeader">
    <div  :class="$style.brandSection">
      <BrandMark suffix="Studio" />
      <span :class="$style.span2">v2.5</span>
    </div>
    <div  :class="$style.headerActions">
      <a :href="docsHref" :class="$style.docLink" aria-label="Documentation">
        <i class="fa-solid fa-book-open" aria-hidden="true" />
        <span :class="$style.docLinkLabel">Documentation</span>
      </a>
      <button id="btn-projects" type="button" :class="$style.docLink" @click="projects.open = true">
        <i class="fa-solid fa-folder-open" aria-hidden="true" />
        <span :class="$style.docLinkLabel">Projets</span>
      </button>
      <div ref="examplesDropdown" :class="$style.examplesDropdown">
        <button  aria-haspopup="menu" aria-label="Exemples" :aria-expanded="examplesOpen" @click="examplesOpen = true" :class="$style.examplesTrigger">
          <i class="fa-solid fa-folder-open"  :class="$style.i5" /><span>Exemples</span><i class="fa-solid fa-chevron-down"  :class="$style.i4" />
        </button>
        <div role="menu"  :class="[$style.examplesMenu, examplesOpen ? $style.state3 : $style.state4]">
          <button v-for="example in exampleMenu" :key="example.key" role="menuitem"  @click="loadExample(example.key)" :class="$style.exampleItem">
            <i class="fa-solid" :class="[$style.i3, [`fa-${example.icon}`, $style[example.color]]]" />{{ example.title }}
          </button>
        </div>
      </div>
      <button id="btn-wiring" type="button" :class="$style.docLink" @click="ui.wiringOpen = true">
        <i class="fa-solid fa-diagram-project" aria-hidden="true" />
        <span :class="$style.docLinkLabel">Câblage</span>
      </button>
      <button id="btn-libraries" type="button" :class="$style.docLink" @click="ui.librariesOpen = true">
        <i class="fa-solid fa-book" aria-hidden="true" /> <span :class="$style.docLinkLabel">Bibliothèques</span>
      </button>
      <button id="btn-debug" type="button" :class="$style.docLink" @click="ui.rightTab = 'debug'">
        <i class="fa-solid fa-bug" aria-hidden="true" /> <span :class="$style.docLinkLabel">Débogage</span>
      </button>
      <button id="btn-run" :aria-label="simulator.running ? 'Arrêter' : 'Simuler'"
        :class="[$style.simulateButton, simulator.running ? $style.state1 : $style.state2]" @click="toggle">
        <i class="fa-solid" :class="[$style.i2, simulator.running ? 'fa-stop' : 'fa-play']" /><span>{{ simulator.running ? 'Arrêter' : 'Simuler' }}</span>
      </button>
      <button id="btn-compile" type="button" :aria-label="compiler.status === 'running' ? 'Compilation en cours' : 'Compiler'"
        :disabled="compiler.status === 'running' || usb.uploading" :aria-busy="compiler.status === 'running'"
        :class="[$style.simulateButton, $style.compileButton]" @click="compiler.compile()">
        <i class="fa-solid" :class="compiler.status === 'running' ? 'fa-spinner fa-spin' : 'fa-gears'" aria-hidden="true" />
        <span>{{ compiler.status === 'running' ? 'Compilation…' : 'Compiler' }}</span>
      </button>
      <button id="btn-usb" type="button"
        :aria-label="usb.selected ? 'Arduino USB connecté' : 'Connecter un Arduino USB'"
        :title="usb.selected ? usb.portLabel : 'Connexion USB Arduino Uno'"
        :class="[$style.clearButton, $style.usbButton, usb.selected ? $style.usbConnected : '']"
        @click="compiler.open = true">
        <i class="fa-solid fa-usb" aria-hidden="true" />
        <span>{{ usb.selected ? 'Arduino connecté' : 'Arduino USB' }}</span>
      </button>
      <button data-trash-trigger aria-label="Effacer" @click="clear" :class="$style.clearButton">
        <i class="fa-solid fa-trash-can"  :class="$style.i1" /><span  :class="$style.span1">Effacer</span>
      </button>
      <div v-if="trashVisible" id="trash-drop-zone" data-trash-drop-zone
        aria-label="Déposer pour supprimer le bloc" :class="[$style.trashDropZone, trashOver ? $style.trashActive : '']"
        @dragover.prevent.stop @drop="trashDrop">
        <i class="fa-solid fa-trash-can" aria-hidden="true" />
        <span>Déposer pour supprimer</span>
      </div>
    </div>
  </header>
</template>

<style module>
.siteHeader {
z-index: 20;
display: flex;
height: calc(var(--spacing) * 14);
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding-inline: calc(var(--spacing) * 4);

}

.brandSection {
display: flex;
align-items: center;
gap: 12px;

}

.span2 {
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: color-mix(in srgb, #00979d 20%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-brand-500) 20%, transparent);
  }
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
color: var(--color-brand-400);

}

.headerActions {
display: flex;
align-items: center;
gap: 12px;

}

.docLink { display:flex; align-items:center; gap:8px; padding:7px 10px; color:var(--color-slate-300); border:1px solid var(--color-slate-700); background:var(--color-slate-800); border-radius:var(--radius-lg); font-size:12px; text-decoration:none; white-space:nowrap; }
.docLink:hover { color:var(--color-brand-400); border-color:var(--color-brand-500); }
@media (max-width:1050px) { .docLinkLabel { display:none; } }
.examplesDropdown {
position: relative;

}

.examplesTrigger {
display: flex;
align-items: center;
gap: 8px;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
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

.i5 {
color: var(--color-amber-400);

}

.i4 {
margin-left: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
opacity: 70%;

}

.examplesMenu {
position: absolute;
right: calc(var(--spacing) * 0);
z-index: 50;
margin-top: calc(var(--spacing) * 1);
width: calc(var(--spacing) * 64);
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-900);
padding-block: calc(var(--spacing) * 1);
--ui-shadow: 0 25px 50px -12px var(--ui-shadow-color, rgb(0 0 0 / 0.25));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);

}

.exampleItem {
display: flex;
width: 100%;
align-items: center;
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 2);
text-align: left;
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-300);
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-800);
    }
  }
&:hover {
    @media (hover: hover) {
      color: var(--color-white);
    }
  }

}

.i3 {
width: calc(var(--spacing) * 5);

}

.simulateButton {
display: flex;
transform: var(--ui-rotate-x,) var(--ui-rotate-y,) var(--ui-rotate-z,) var(--ui-skew-x,) var(--ui-skew-y,);
align-items: center;
gap: 8px;
border-radius: var(--radius-lg);
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-white);
--ui-shadow: 0 10px 15px -3px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 4px 6px -4px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:active {
    --ui-scale-x: 95%;
    --ui-scale-y: 95%;
    --ui-scale-z: 95%;
    scale: var(--ui-scale-x) var(--ui-scale-y);
  }

}

.i2 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));

}

.compileButton {
  background-color: var(--color-brand-600);
  --ui-shadow-color: rgb(0 151 157 / .2);
}
.compileButton:disabled { opacity: .7; cursor: progress; }
.usbButton { color: var(--color-slate-300); }
.usbConnected { color: var(--color-emerald-400); border-color: var(--color-brand-500); }
.compileButton:not(:disabled):hover { background-color: var(--color-brand-500); }
.clearButton {
display: flex;
align-items: center;
gap: 6px;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
color: var(--color-slate-300);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: color-mix(in srgb, oklch(39.6% 0.141 25.723) 40%, transparent);
      @supports (color: color-mix(in lab, red, red)) {
        background-color: color-mix(in oklab, var(--color-red-900) 40%, transparent);
      }
    }
  }
&:hover {
    @media (hover: hover) {
      color: var(--color-red-400);
    }
  }

}

.i1 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));

}

.span1 {
display: none;
@media (width >= 40rem) {
    display: inline;
  }

}

.state1 {
background-color: var(--color-red-600);
&:hover { @media(hover:hover){ background-color:#ef4444; } }
--ui-shadow-color:rgb(127 29 29 / .3);

}

.state2 {
background-color: var(--color-emerald-600);
--ui-shadow-color: color-mix(in srgb, oklch(37.8% 0.077 168.94) 30%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    --ui-shadow-color: color-mix(in oklab, color-mix(in oklab, var(--color-emerald-900) 30%, transparent) var(--ui-shadow-alpha), transparent);
  }
&:hover {
    @media (hover: hover) {
      background-color: var(--color-emerald-500);
    }
  }

}

.state3 {
display:block;

}

.state4 {
display: none;

}


.iconBlink { color:#facc15; }
.iconPotentiometer { color:#2dd4bf; }
.iconMatrix { color:#f472b6; }
.iconServo { color:#c084fc; }
.iconSerial { color:#4ade80; }
.trashDropZone {
  position: fixed;
  right: 8px;
  top: 62px;
  z-index: 50;
  width: min(230px, calc(100vw - 16px));
  min-height: 84px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 2px dashed var(--color-red-400);
  border-radius: var(--radius-lg);
  background-color: var(--color-slate-900);
  color: var(--color-red-400);
  font-size: var(--text-sm);
  box-shadow: 0 12px 24px rgb(0 0 0 / 0.3);
}
.trashActive { background-color: var(--color-red-900); color: var(--color-white); }
@media (max-width: 640px) {
  .siteHeader { padding-inline:8px; gap:6px; flex-shrink:0; }
  .brandSection { gap:4px; min-width:0; }
  .span2 { display:none; }
  .headerActions { gap:5px; }
  .examplesTrigger, .simulateButton, .clearButton { padding-inline:8px; min-height:32px; gap:5px; }
  .examplesTrigger > span, .simulateButton > span, .clearButton > span { display:none; }
  .usbButton > span { display:none; }
  .examplesMenu { width:min(256px, calc(100vw - 12px)); }
}
</style>
