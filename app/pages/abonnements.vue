<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useSeoMeta } from '#imports'

// Page d'abonnements : même section prix que la home (maquette SaaS),
// dans le thème clair/sombre du produit.
type Theme = 'system' | 'light' | 'dark'
const themeKey = 'arduino-block-studio.landing-theme'
const parseTheme = (value: string | null): Theme => value === 'light' || value === 'dark' ? value : 'system'
function readTheme(): Theme {
  try { return parseTheme(window.localStorage.getItem(themeKey)) } catch { return 'system' }
}
const theme = ref<Theme>(readTheme())
function setTheme(value: Theme) {
  theme.value = value
  try {
    if (theme.value === 'system') window.localStorage.removeItem(themeKey)
    else window.localStorage.setItem(themeKey, theme.value)
  } catch { /* préférence valable pour la page courante */ }
}
function syncTheme(event: StorageEvent) {
  if (event.key === themeKey || event.key === null) theme.value = readTheme()
}
onMounted(() => window.addEventListener('storage', syncTheme))
onUnmounted(() => window.removeEventListener('storage', syncTheme))
useSeoMeta({
  title: 'Abonnements — ArduinoBlock Studio',
  description: 'Découverte gratuit, Maker et Classe & Pro en abonnement mensuel ou annuel, prix TTC : projets cloud illimités, historique, partage et espaces classe.',
})
</script>

<template>
  <div :class="$style.page" :data-theme="theme">
    <LandingHeader :theme="theme" features-href="/#fonctionnalites" @update:theme="setTheme" />
    <main :class="$style.shell">
      <PricingSection />
    </main>
    <LandingFooter />
  </div>
</template>

<style module>
.page {
  --accent: var(--abs-accent);
  --line: var(--abs-line);
  min-height: 100vh;
  background: var(--abs-bg);
  color: var(--abs-text);
  font-family: var(--abs-font);
}
.page[data-theme="light"] { color-scheme: light; }
.page :focus-visible { outline: 3px solid var(--accent); outline-offset: 4px; }
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
@media (max-width: 800px) { .shell { width: calc(100% - 48px); } }
</style>
