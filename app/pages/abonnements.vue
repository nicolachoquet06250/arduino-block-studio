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
  --bg: var(--abs-bg); --fg: var(--abs-text); --muted: var(--abs-muted); --line: var(--abs-line);
  --accent: var(--abs-accent); --cta: var(--abs-accent); --on-cta: var(--abs-on-accent); --mint: var(--abs-accent-soft);
  --surface: var(--abs-surface); --badge: var(--abs-amber-bg); --badge-text: var(--abs-amber-soft); --shadow: #163f3b4d;
  --night-bg: var(--abs-night); --night-fg: var(--abs-night-text); --night-muted: var(--abs-night-muted);
  --night-line: var(--abs-night-line); --night-accent: var(--abs-night-accent); --night-cta: var(--abs-teal);
  --night-on-cta: var(--abs-on-accent); --night-mint: var(--abs-night-accent); --night-surface: var(--abs-night-surface);
  --night-badge: var(--abs-night-badge); --night-badge-text: var(--abs-night-badge-text); --night-shadow: var(--abs-night);
  color-scheme: light; min-height: 100vh; background: var(--bg); color: var(--fg);
  font-family: Inter, system-ui, sans-serif; user-select: text;
}
.page[data-theme="dark"] {
  color-scheme: dark;
  --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
  --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
  --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
  --badge: var(--night-badge); --badge-text: var(--night-badge-text); --shadow: var(--night-shadow);
}
@media (prefers-color-scheme: dark) {
  .page[data-theme="system"] {
    color-scheme: dark;
    --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
    --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
    --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
    --badge: var(--night-badge); --badge-text: var(--night-badge-text); --shadow: var(--night-shadow);
  }
}
.page :focus-visible { outline: 3px solid var(--accent); outline-offset: 4px; }
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
@media (max-width: 800px) { .shell { width: calc(100% - 32px); } }
</style>
