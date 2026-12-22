<script setup lang="ts">
import { useId } from 'vue'

type LandingTheme = 'light' | 'system' | 'dark'

defineProps<{ publicDesign?: boolean }>()
const theme = defineModel<LandingTheme>({ required: true })
const groupName = useId()
const options = [
  { value: 'light', label: 'Clair' },
  { value: 'system', label: 'Système' },
  { value: 'dark', label: 'Sombre' },
] as const
</script>

<template>
  <div :class="[$style.toggle, publicDesign && $style.publicToggle]" :data-selected-theme="theme" role="radiogroup" aria-label="Thème de la page">
    <span :class="$style.indicator" data-theme-indicator aria-hidden="true" />
    <label v-for="option in options" :key="option.value" :class="$style.segment" :title="option.label">
      <input v-model="theme" type="radio" :name="groupName" :value="option.value" :aria-label="option.label" />
      <span :class="$style.face">
        <PublicIcon v-if="publicDesign" :name="option.value" :size="17" />
        <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <template v-if="option.value === 'light'">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
          </template>
          <template v-else-if="option.value === 'system'">
            <rect x="3" y="4" width="18" height="13" rx="2" />
            <path d="M12 17v4m-4 0h8" />
          </template>
          <path v-else d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z" />
        </svg>
      </span>
    </label>
  </div>
</template>

<style module>
.toggle {
  --segment-width: 34px;
  --segment-offset: 0;
  position: relative;
  flex: none;
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
}
.toggle[data-selected-theme="system"] { --segment-offset: 1; }
.toggle[data-selected-theme="dark"] { --segment-offset: 2; }
.indicator {
  position: absolute;
  top: 50%;
  left: 2px;
  width: calc(var(--segment-width) - 4px);
  height: 30px;
  border-radius: 6px;
  background: var(--cta);
  pointer-events: none;
  transform: translate(calc(var(--segment-offset) * var(--segment-width)), -50%);
  transition: transform 180ms ease-out;
}
@media (prefers-reduced-motion: reduce) {
  .indicator { transition: none; }
}
.segment {
  position: relative;
  width: var(--segment-width);
  min-height: 44px;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.segment input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.face {
  width: calc(100% - 4px);
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  pointer-events: none;
  color: var(--muted);
}
.publicToggle { background: light-dark(#f3f8f6, #16252b); border-color: light-dark(#d3e2df, #3a4c55); }
.publicToggle .indicator { background: light-dark(#006b64, #54dfc9); }
.publicToggle[data-selected-theme="light"] .face img { filter: brightness(0) invert(24%); }
.publicToggle[data-selected-theme="light"] input:checked + .face img { filter: brightness(0) invert(1); }
@media (prefers-color-scheme: light) {
  .publicToggle[data-selected-theme="system"] .face img { filter: brightness(0) invert(24%); }
  .publicToggle[data-selected-theme="system"] input:checked + .face img { filter: brightness(0) invert(1); }
}
@media (prefers-color-scheme: dark) {
  .publicToggle[data-selected-theme="system"] input:checked + .face img { filter: brightness(0); }
  .publicToggle[data-selected-theme="system"] input[value="dark"] + .face img { filter: brightness(0) invert(1); }
}
.publicToggle .segment:hover input:not(:checked) + .face { background: light-dark(#d3e2df, #3a4c55); }
.face svg { width: 17px; height: 17px; }
.segment input:checked + .face {
  color: var(--on-cta);
}
.segment input:focus-visible + .face {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
@media (hover: hover) {
  .segment:hover input:not(:checked) + .face { color: var(--accent); background: var(--mint); }
}
@media (max-width: 360px) {
  .toggle { --segment-width: 28px; }
}
@media (forced-colors: active) {
  .toggle { border-color: ButtonText; }
  .indicator { border: 2px solid Highlight; }
  .segment input:checked + .face { color: ButtonText; }
  .segment input:focus-visible + .face { outline-color: Highlight; }
}
</style>
