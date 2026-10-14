<script setup lang="ts">
import { useUiStore } from '@/stores/ui'
const ui = useUiStore()
</script>
<template>
  <div id="toast-container"  aria-live="polite" :class="$style.toastContainer">
    <div v-for="notice in ui.notices" :key="notice.id" 
      :class="[$style.div1, notice.type === 'success' ? $style.state1 : notice.type === 'error' ? $style.state2 : $style.state3]">
      <i class="fa-solid" :class="[notice.type === 'success' ? 'fa-circle-check' : notice.type === 'error' ? 'fa-triangle-exclamation' : 'fa-circle-info', notice.type === 'success' ? $style.successIcon : notice.type === 'error' ? $style.errorIcon : $style.infoIcon]" /><span>{{ notice.message }}</span>
      <button :aria-label="`Fermer : ${notice.message}`"  @click="ui.dismiss(notice.id)" :class="$style.button1"><i class="fa-solid fa-xmark" /></button>
    </div>
  </div>
</template>

<style module>
.toastContainer {
pointer-events: none;
position: fixed;
right: calc(var(--spacing) * 4);
bottom: calc(var(--spacing) * 4);
z-index: 50;
display: flex;
flex-direction: column;
gap: calc(var(--spacing) * 2);

}

.div1 {
pointer-events: auto;
display: flex;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 2) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 2) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
padding-inline: calc(var(--spacing) * 4);
padding-block: calc(var(--spacing) * 2.5);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-shadow: 0 20px 25px -5px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 8px 10px -6px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
--ui-backdrop-blur: blur(8px);
-webkit-backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);
backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);

}

.button1 {
margin-left: calc(var(--spacing) * 2);
color: var(--color-slate-400);

}

.state1 {
border-color: var(--color-emerald-500);
background-color: color-mix(in srgb, oklch(37.8% 0.077 168.94) 90%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-emerald-900) 90%, transparent);
  }
color:#a7f3d0;

}

.state2 {
border-color: var(--color-red-500);
background-color: color-mix(in srgb, oklch(39.6% 0.141 25.723) 90%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-red-900) 90%, transparent);
  }
color:#fecaca;

}

.state3 {
border-color: var(--color-slate-700);
background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 90%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-800) 90%, transparent);
  }
color: var(--color-slate-200);

}

.successIcon { color: #34d399; }
.errorIcon { color: #f87171; }
.infoIcon { color: #2dd4bf; }
</style>
