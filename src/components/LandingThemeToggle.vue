<script setup lang="ts">
import { useId } from 'vue'

type LandingTheme = 'light' | 'system' | 'dark'

const theme = defineModel<LandingTheme>({ required: true })
const groupName = useId()
const options = [
  { value: 'light', label: 'Clair' },
  { value: 'system', label: 'Système' },
  { value: 'dark', label: 'Sombre' },
] as const
</script>

<template>
  <div :class="$style.toggle" role="radiogroup" aria-label="Thème de la page">
    <label v-for="option in options" :key="option.value" :class="$style.segment" :title="option.label">
      <input v-model="theme" type="radio" :name="groupName" :value="option.value" :aria-label="option.label" />
      <span :class="$style.face">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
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
  position: relative;
  flex: none;
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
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
.face svg { width: 17px; height: 17px; }
.segment input:checked + .face {
  background: var(--cta);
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
  .segment input:checked + .face { border: 2px solid Highlight; color: ButtonText; }
  .segment input:focus-visible + .face { outline-color: Highlight; }
}
</style>
