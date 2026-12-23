<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import BlockAgent from './BlockAgent.vue'

const open = ref(false)
const launcher = ref<HTMLButtonElement>()
const closeButton = ref<HTMLButtonElement>()
const viewport = ref({ x: 0, y: 0, width: 0, height: 0 })
const position = ref<{ x: number, y: number }>()
const size = 56
const margin = 12
const clamp = (n: number, max: number) => Math.max(margin, Math.min(n, max - margin))
const coords = computed(() => {
  const { width, height } = viewport.value
  return {
    x: clamp(position.value?.x ?? width - size - 20, width - size),
    y: clamp(position.value?.y ?? height - size - 20, height - size),
  }
})
const mobile = computed(() => viewport.value.width <= 1024)
const panelStyle = computed(() => {
  const { width, height } = viewport.value
  if (mobile.value) return { left: '0px', top: '0px', width: width + 'px', height: height + 'px' }
  const { x, y } = coords.value
  const w = 392
  const h = Math.min(610, height - margin * 2)
  const above = y - margin - h
  const below = y + size + margin
  const beside = above < margin && below + h > height - margin
  const side = x < width / 2 ? x + size + margin : x - w - margin
  return {
    width: w + 'px', height: h + 'px',
    left: (beside ? side : clamp(x + size / 2 - w / 2, width - w)) + 'px',
    top: (beside ? clamp(y + size / 2 - h / 2, height - h) : above >= margin ? above : below) + 'px',
  }
})

function measure() {
  const v = window.visualViewport
  viewport.value = { x: v?.offsetLeft ?? 0, y: v?.offsetTop ?? 0,
    width: v?.width ?? window.innerWidth, height: v?.height ?? window.innerHeight }
}
onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  window.visualViewport?.addEventListener('resize', measure)
  window.visualViewport?.addEventListener('scroll', measure)
})
onUnmounted(() => {
  window.removeEventListener('resize', measure)
  window.visualViewport?.removeEventListener('resize', measure)
  window.visualViewport?.removeEventListener('scroll', measure)
})

let drag: { id: number, x: number, y: number, start: typeof coords.value } | undefined
let moved = false
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  moved = false
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: coords.value }
  launcher.value?.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (drag?.id !== e.pointerId) return
  const dx = e.clientX - drag.x
  const dy = e.clientY - drag.y
  if (!moved && Math.hypot(dx, dy) < 6) return
  moved = true
  position.value = { x: drag.start.x + dx, y: drag.start.y + dy }
}
function nudge(e: KeyboardEvent) {
  const delta: Record<string, number[]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }
  const step = delta[e.key]
  if (!step) return
  e.preventDefault()
  position.value = { x: coords.value.x + step[0]!, y: coords.value.y + step[1]! }
}
async function show(e: MouseEvent) {
  if (moved && e.detail) return
  if (open.value) return close()
  open.value = true
  await nextTick()
  closeButton.value?.focus({ preventScroll: true })
}
async function close() {
  open.value = false
  await nextTick()
  launcher.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div :class="$style.layer" :style="{ left: viewport.x + 'px', top: viewport.y + 'px' }" @pointerdown.stop>
    <button v-show="!open || !mobile" ref="launcher" type="button" :class="$style.launcher"
      :style="{ left: coords.x + 'px', top: coords.y + 'px', width: size + 'px', height: size + 'px' }"
      :aria-expanded="open" :aria-label="open ? 'Masquer l’agent IA' : 'Ouvrir l’agent IA'" aria-haspopup="dialog" title="Agent IA · Déplacer par glisser-déposer ou avec les flèches"
      @pointerdown="start" @pointermove="move" @lostpointercapture="drag = undefined"
      @keydown="nudge" @keydown.esc="close" @click="show">
      <svg viewBox="0 0 40 40" width="38" height="38" fill="none" aria-hidden="true">
        <path d="M20 6v6M4 20v6m32-6v6" stroke="white" stroke-width="3" stroke-linecap="round"/>
        <circle cx="20" cy="5" r="3" fill="#a5fff0"/>
        <rect x="7" y="11" width="26" height="22" rx="8" fill="white"/>
        <rect x="10" y="15" width="20" height="12" rx="6" fill="#072e40"/>
        <path d="M16 20v2m8-2v2" stroke="#61ffdf" stroke-width="3" stroke-linecap="round"/>
        <path d="M18 30h4" stroke="#008582" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </button>
    <div v-show="open" role="dialog" aria-label="Agent IA" :class="[$style.window, mobile && $style.fullscreen]" @keydown.stop :style="panelStyle" @keydown.esc.prevent="close">
      <BlockAgent :open="open" @applied="close">
        <button ref="closeButton" type="button" aria-label="Fermer l’agent IA" :class="$style.close" @click="close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </BlockAgent>
    </div>
  </div>
</template>

<style module>
.layer { position:fixed; z-index:45; }
.launcher,.window { position:absolute; box-shadow:0 12px 38px #02061738, 0 2px 6px #02061724; }
.launcher {
  display:grid; place-items:center; touch-action:none; user-select:none; cursor:grab; border-radius:50%;
  border:2px solid #ffffff85; background:linear-gradient(145deg,#009e9a,#00646b);
}
.launcher:hover { box-shadow:0 0 0 4px #14b8a633,0 8px 22px #02061745; }
.launcher:active { cursor:grabbing; }
.launcher:focus-visible { outline:3px solid var(--color-brand-400); outline-offset:3px; }
.window {
  display:flex; background:var(--color-slate-900); border:1px solid var(--color-slate-700);
  border-radius:20px; overflow:hidden; overscroll-behavior:contain;
}
.window.fullscreen { border:0; border-radius:0; padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.window .close { display:grid; place-items:center; width:40px; height:40px; flex:none; background:var(--color-slate-800); border-radius:50%; font-size:15px; }
.window .close i { margin:0; }
</style>
