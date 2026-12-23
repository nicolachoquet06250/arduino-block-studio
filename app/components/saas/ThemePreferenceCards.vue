<script setup lang="ts">
import { interfaceThemeFor, THEME_PREFERENCES, type ThemePreference } from '#shared/saas/themePreference'
import DashboardIcon from '~/components/saas/DashboardIcon.vue'
import ui from '~/assets/css/dashboard.module.css'

defineProps<{ modelValue: ThemePreference }>()
const emit = defineEmits<{ 'update:modelValue': [value: ThemePreference] }>()
</script>

<template>
  <fieldset :class="$style.fieldset">
    <legend :class="ui.title">Apparence</legend>
    <p :class="ui.muted">Thème de l’application et du dashboard</p>
    <div :class="$style.cards" role="radiogroup" aria-label="Thème de l’interface">
      <label v-for="option in THEME_PREFERENCES" :key="option.value" :class="$style.card" :data-theme-option="option.value">
        <input type="radio" name="theme-preference" :value="option.value"
          :checked="modelValue === option.value"
          @change="emit('update:modelValue', option.value)" />
        <span :class="$style.preview" aria-hidden="true">
          <span :class="$style.miniChrome">
            <i :class="$style.miniBrand" /><i :class="$style.miniDot" /><i :class="$style.miniDot" /><i :class="$style.miniAvatar" />
          </span>
          <span :class="$style.miniSide"><i v-for="n in 6" :key="n" /></span>
          <span :class="$style.miniMain">
            <i :class="$style.miniTitle" />
            <span :class="$style.miniRow"><i /><i /></span>
            <i v-for="n in 3" :key="n" :class="$style.miniLine" />
          </span>
        </span>
        <span :class="$style.caption">
          <DashboardIcon :name="interfaceThemeFor(option.value)" :width="26" :height="26" />
          {{ option.label }}
          <span v-if="modelValue === option.value" :class="$style.check" aria-hidden="true">
            <DashboardIcon name="check" :width="16" :height="16" />
          </span>
        </span>
      </label>
    </div>
    <p :class="$style.note">Système suit automatiquement le thème de votre appareil.</p>
  </fieldset>
</template>

<style module>
.fieldset {
  min-width: 0;
  margin: 0;
  padding: 28px;
  border: 0;
}
/* Le titre reste dans le flux du groupe, sans cadre autour des trois cartes. */
.fieldset legend { float: left; width: 100%; margin-bottom: 2px; padding: 0; }
.fieldset > p { clear: both; }
.cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: start;
  gap: 22px;
  margin-top: 16px;
}
.card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  padding: 24px 18px 22px;
  background: light-dark(#fff, #111a2e);
  box-shadow: inset 0 0 0 1.5px light-dark(#d3e2df, #1e293b);
  border-radius: 14px;
  cursor: pointer;
}
.card:has(input:checked) { box-shadow: inset 0 0 0 2.5px #2dd4bf; }
.card:has(input:focus-visible) { outline: 3px solid var(--saas-link); outline-offset: 3px; }
.card input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.preview {
  position: relative;
  aspect-ratio: 1.45;
  border-radius: 8px;
  overflow: hidden;
  background: #f8fafc;
  box-shadow: inset 0 0 0 1px #33415554;
}
.card[data-theme-option="sombre"] .preview { background: #0b1220; }
.card[data-theme-option="systeme"] .preview { background: linear-gradient(90deg, #f8fafc 50%, #0b1220 50%); }
.miniChrome { position: absolute; inset: 0 0 auto; height: 17%; background: #94a3b81f; }
.miniChrome i { position: absolute; background: #94a3b8; border-radius: 50%; width: 4.69%; height: 40%; top: 30%; }
.miniChrome .miniBrand { left: 5%; top: 27%; width: 18%; height: 45%; border-radius: 3px; background: #14b8a6; }
.miniDot { left: 78%; }
.miniDot + .miniDot { left: 85%; }
.miniChrome .miniAvatar { left: 92%; background: #2dd4bf; }
.miniSide {
  position: absolute;
  left: 4.35%;
  top: 23.64%;
  width: 6.3%;
  height: 67.25%;
  display: grid;
  align-content: space-between;
}
.miniSide i { aspect-ratio: 1; background: #94a3b8; border-radius: 3px; }
.miniSide i:last-child { background: #2dd4bf; border-radius: 50%; }
.miniMain {
  position: absolute;
  left: 20.1%;
  top: 23.64%;
  width: 74.8%;
  height: 58.4%;
  display: grid;
  grid-template-rows: 8.4% 28.5% repeat(3, 5.9%);
  align-content: space-between;
}
.miniTitle { width: 42%; border-radius: 5px; background: #94a3b8; }
.miniRow { display: grid; grid-template-columns: 58% 36%; gap: 6%; }
.miniRow i { border-radius: 6px; background: #64748b73; }
.miniLine { border-radius: 4px; background: #64748b73; }
.caption {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
  font-weight: 700;
  line-height: normal;
  color: light-dark(#17212b, #f1f5f9);
}
.check { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #2dd4bf; }
.note { margin-top: 22px; text-align: center; font-size: 16px; line-height: normal; color: light-dark(#52616e, #94a3b8); }

@media (min-width: 801px) and (max-width: 1100px) {
  .fieldset { padding-inline: 0; }
  .cards { gap: 12px; }
  .card { padding-inline: 10px; }
  .caption { gap: 6px; font-size: 15px; }
}
@media (max-width: 800px) {
  .fieldset { padding: 16px; }
  .cards { grid-template-columns: minmax(0, 1fr); margin-top: 12px; }
}
@media (forced-colors: active) {
  .card { border: 1px solid CanvasText; }
  .card:has(input:checked) { border: 3px solid Highlight; }
}
</style>
