<script setup lang="ts">
// Cartes de thème des Préférences (maquette Nicolas 2026-12-18) :
// Clair / Système / Sombre, aperçu miniature de l'interface en CSS
// pur (aucune image externe), carte sélectionnée entourée en teal
// avec coche. Radios natifs : navigation clavier et lecteur d'écran.
import { THEME_PREFERENCES, type ThemePreference } from '#shared/saas/themePreference'
defineProps<{ modelValue: ThemePreference }>()
const emit = defineEmits<{ 'update:modelValue': [value: ThemePreference] }>()
</script>
<template>
  <fieldset :class="$style.fieldset">
    <legend :class="$style.legend">Apparence</legend>
    <p :class="$style.description">Thème de l’application et du dashboard</p>
    <div :class="$style.options" role="radiogroup" aria-label="Thème de l'interface">
      <label v-for="option in THEME_PREFERENCES" :key="option.value" :class="$style.card" :data-theme-option="option.value">
        <input type="radio" name="theme-preference" :value="option.value"
          :checked="modelValue === option.value"
          @change="emit('update:modelValue', option.value)" />
        <span :class="$style.preview" aria-hidden="true">
          <span :class="[$style.mini, $style.miniLight]" />
          <span v-if="option.value !== 'clair'" :class="[$style.mini, $style.miniDark, option.value === 'systeme' && $style.miniHalf]" />
          <span :class="$style.miniChrome">
            <i :class="$style.miniBrand" /><i :class="$style.miniDot" /><i :class="$style.miniDot" /><i :class="[$style.miniDot, $style.miniAvatar]" />
          </span>
          <span :class="$style.miniSide"><i /><i /><i /><i /><i /><i :class="$style.miniGear" /></span>
          <span :class="$style.miniMain">
            <i :class="$style.miniTitle" />
            <span :class="$style.miniRow"><i /><i /></span>
            <i :class="$style.miniLine" /><i :class="$style.miniLine" /><i :class="$style.miniLine" />
          </span>
        </span>
        <span :class="$style.caption">
          <svg v-if="option.value === 'clair'" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          <svg v-else-if="option.value === 'systeme'" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>
          <svg v-else width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" /></svg>
          {{ option.label }}
          <span v-if="modelValue === option.value" :class="$style.check" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
          </span>
        </span>
      </label>
    </div>
    <p :class="$style.note">Système suit automatiquement le thème de votre appareil.</p>
  </fieldset>
</template>
<style module>
.fieldset { border: 0; margin: 0; padding: 0 var(--dash-padding); min-width: 0; }
.legend { font-size: 17px; font-weight: 700; margin-bottom: 2px; padding-top: var(--dash-padding); color: var(--saas-fg, var(--abs-text)); }
.description { color: var(--abs-muted); margin-bottom: 16px; font-size: 13px; }
.options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.card { position: relative; display: grid; gap: 18px; padding: 22px 18px 20px; border: 1.5px solid var(--saas-line, var(--abs-line)); border-radius: 14px; background: var(--saas-card, #0b1220); cursor: pointer; }
.card:has(input:checked) { border-color: #2dd4bf; box-shadow: 0 0 0 1px #2dd4bf; }
.card:has(input:focus-visible) { outline: 3px solid #2dd4bf; outline-offset: 3px; }
.card input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.preview { position: relative; display: block; aspect-ratio: 1.45; border-radius: 8px; overflow: hidden; border: 1px solid #33415555; }
.mini { position: absolute; inset: 0; }
.miniLight { background: #f8fafc; }
.miniDark { background: #0a0f1e; }
.miniHalf { left: 50%; }
.miniChrome { position: absolute; top: 0; left: 0; right: 0; height: 17%; display: flex; align-items: center; gap: 4%; padding: 0 5%; border-bottom: 1px solid #64748b33; }
.miniBrand { width: 18%; height: 45%; border-radius: 3px; background: var(--abs-accent); }
.miniDot { width: 7%; aspect-ratio: 1; border-radius: 50%; background: var(--abs-muted); margin-inline-start: auto; }
.miniDot + .miniDot { margin-inline-start: 0; }
.miniAvatar { background: #2dd4bf; }
.miniSide { position: absolute; left: 0; top: 17%; bottom: 0; width: 15%; display: grid; justify-items: center; align-content: start; gap: 9%; padding-top: 8%; border-right: 1px solid #64748b33; }
.miniSide i { width: 42%; aspect-ratio: 1; border-radius: 3px; background: var(--abs-muted); }
.miniSide .miniGear { background: #2dd4bf; border-radius: 50%; }
.miniMain { position: absolute; left: 15%; right: 0; top: 17%; bottom: 0; padding: 6% 6%; display: grid; align-content: start; gap: 8%; }
.miniTitle { width: 42%; height: 10px; border-radius: 5px; background: var(--abs-muted); }
.miniRow { display: grid; grid-template-columns: 1.5fr 1fr; gap: 6%; }
.miniRow i { height: 34px; border-radius: 6px; background: rgba(100, 116, 139, .45); }
.miniLine { height: 7px; border-radius: 4px; background: rgba(100, 116, 139, .45); }
.caption { display: flex; align-items: center; justify-content: flex-start; gap: 10px; font-size: 19px; font-weight: 700; color: var(--saas-fg, var(--abs-text)); }
.check { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: #2dd4bf; color: #042f2e; }
.note { text-align: center; color: var(--saas-muted, var(--abs-muted)); margin-top: 22px; font-size: 16px; }
@media (max-width: 1080px) {
  .options { gap: 10px; }
  .card { padding: 10px; gap: 10px; }
  .caption { gap: 5px; font-size: 14px; }
  .caption svg, .check { width: 18px; height: 18px; }
}
@media (max-width: 900px) {
  .options { grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 22px; }
  .card { width: min(100%, 326px); padding: 22px 18px 20px; gap: 18px; }
  .caption { gap: 10px; font-size: 19px; }
  .caption > svg, .check { width: 26px; height: 26px; }
  .note { margin-top: 16px; }
}
</style>
