<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useSeoMeta } from '#imports'
import { landingDescription, landingTitle } from '#shared/services/socialMetadata'

type Theme = 'system' | 'light' | 'dark'
const themeKey = 'arduino-block-studio.landing-theme'
const parseTheme = (value: string | null): Theme =>
  value === 'light' || value === 'dark' ? value : 'system'
function readTheme(): Theme {
  try { return parseTheme(window.localStorage.getItem(themeKey)) }
  catch { return 'system' }
}
const theme = ref<Theme>(readTheme())
function setTheme(value: Theme) {
  theme.value = value
  try {
    if (theme.value === 'system') window.localStorage.removeItem(themeKey)
    else window.localStorage.setItem(themeKey, theme.value)
  } catch { /* The preference still works for the current page. */ }
}
function syncTheme(event: StorageEvent) {
  if (event.key === themeKey || event.key === null) theme.value = readTheme()
}
onMounted(() => window.addEventListener('storage', syncTheme))
onUnmounted(() => window.removeEventListener('storage', syncTheme))

const base = '/'
// Bouton hero DANS la page : déconnecté, « Essayer gratuitement » ouvre
// la démo de l'éditeur et « Voir le câblage » entre directement dans la
// partie câblage de cette même démo (inchangé, demande Nicolas
// 2026-12-18 : « Mais pas en mode déconnecté »). Connecté, le bouton
// devient « Créer un projet » vers le formulaire de création existant
// du dashboard (page Mes projets /dashboard/projets, même flux que « + Nouveau projet »)
// et « Voir le câblage » disparaît. Le bouton « Ouvrir l'éditeur de
// câblage » de la section branchements reste présent dans les deux
// modes (non mentionné par Nicolas). Le CTA d'en-tête, lui, va à la
// connexion en mode déconnecté (LandingHeader).
const editor = base + 'editor/?demo=1'
const wiring = base + 'editor/?demo=1&mode=wiring'
const createProject = '/dashboard/projets'
// Même source de session que l'en-tête (vignette) et les tarifs (plan
// actuel) : /api/auth/session interrogée après montage, donc rendu SSR
// déconnecté puis bascule client sans erreur d'hydratation.
const connected = ref(false)
onMounted(async () => {
  try { await $fetch('/api/auth/session'); connected.value = true }
  catch { connected.value = false }
})
useSeoMeta({ title: landingTitle, description: landingDescription, ogTitle: landingTitle, ogDescription: landingDescription, ogImage: '/icons/icon-512.png', twitterCard: 'summary_large_image' })
const benefits = [
  { title: 'Créez avec des blocs', text: 'Construisez votre programme simplement, bloc par bloc.' },
  { title: 'Testez sans matériel', text: 'Vérifiez le comportement dans le simulateur intégré.' },
  { title: 'Passez sur votre carte', text: 'Générez le code C++ et téléversez-le sur votre Arduino Uno R3 depuis un navigateur compatible.' },
] as const
</script>

<template>
  <div :class="$style.page" :data-theme="theme">
    <a :class="$style.skip" href="#landing-main">Aller au contenu</a>
    <LandingHeader :theme="theme" @update:theme="setTheme" />

    <main id="landing-main">
      <section :class="$style.hero" aria-labelledby="landing-title">
        <div :class="$style.heroCopy">
          <h1 id="landing-title"><span>Vos idées</span> <span :class="$style.accent">prennent vie</span> <span>sur Arduino.</span></h1>
          <p>Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.</p>
          <div :class="$style.actions">
            <NuxtLink v-if="connected" :class="$style.button" :to="createProject">Créer un projet <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
            <NuxtLink v-else :class="$style.button" :to="editor">Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
            <NuxtLink v-if="!connected" :class="$style.link" :to="wiring">Voir le câblage</NuxtLink>
          </div>
        </div>
        <figure :class="$style.heroVisual">
          <img :class="$style.blocksShot" :src="base + 'landing/editor-screenshot.png'"
            alt="Capture de l’éditeur ArduinoBlock Studio : blocs Setup et Loop à gauche, code C++ généré à droite"
            width="1440" height="900" fetchpriority="high" />
          <img :class="$style.hardware" :src="base + 'landing/uno-hero.webp'" alt="" width="960" height="640" />
        </figure>
      </section>

      <section id="fonctionnalites" :class="$style.features" aria-labelledby="landing-features-title">
        <h2 id="landing-features-title">Des blocs <span :class="$style.accent">au circuit</span></h2>
        <ul :class="$style.benefits">
          <li v-for="benefit in benefits" :key="benefit.title">
            <h3>{{ benefit.title }}</h3>
            <p>{{ benefit.text }}</p>
          </li>
        </ul>
      </section>

      <section :class="$style.wiring" aria-labelledby="landing-wiring-title">
        <div>
          <h2 id="landing-wiring-title">Visualisez vos <span :class="$style.accent">branchements</span></h2>
          <p>Reliez vos composants et repérez les broches avant de passer au montage.</p>
        </div>
        <NuxtLink :class="$style.wiringVisual" :to="wiring" aria-label="Ouvrir l’éditeur de câblage">
          <img :src="base + 'landing/wiring-screenshot.png'" alt="Capture de l’éditeur de câblage : composants et fils reliés à une Arduino Uno R3, avec l’inspecteur à droite"
            width="1440" height="900" loading="lazy" decoding="async" />
          <span>Ouvrir l’éditeur de câblage <i class="fa-solid fa-arrow-right" aria-hidden="true" /></span>
        </NuxtLink>
      </section>

      <div :class="$style.shell">
        <PricingSection />
      </div>
    </main>
    <LandingFooter home />
  </div>
</template>

<style module>
.page {
  --bg: var(--abs-bg); --fg: var(--abs-text); --muted: var(--abs-muted); --line: var(--abs-line);
  --accent: var(--abs-accent); --cta: var(--abs-accent); --on-cta: var(--abs-on-accent); --mint: var(--abs-hero-bg);
  --surface: var(--abs-surface); --badge: var(--abs-amber-bg); --badge-text: var(--abs-amber-soft);
  --hero-surface: #eef7f5;
  --feature-surface: #eef4f6;
  --landing-copy: #475569;
  --landing-emphasis: var(--abs-teal-strong);
  --landing-border: #cbd5e1;
  --night-bg: var(--abs-night); --night-fg: var(--abs-night-text); --night-muted: var(--abs-night-muted);
  --night-line: var(--abs-night-line); --night-accent: var(--abs-night-accent); --night-cta: var(--abs-teal);
  --night-on-cta: var(--abs-on-accent); --night-mint: var(--abs-night-accent); --night-surface: var(--abs-night-surface);
  --night-badge: var(--abs-night-badge); --night-badge-text: var(--abs-night-badge-text);
  color-scheme: light;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--abs-font);
  user-select: text;
}
.page[data-theme="dark"] {
  color-scheme: dark;
  --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
  --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
  --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
  --badge: var(--night-badge); --badge-text: var(--night-badge-text);
  --hero-surface: var(--abs-hero-bg);
  --feature-surface: var(--abs-surface-2);
  --landing-copy: var(--muted);
  --landing-emphasis: var(--accent);
  --landing-border: var(--line);
}
@media (prefers-color-scheme: dark) {
  .page[data-theme="system"] {
    color-scheme: dark;
    --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
    --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
    --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
    --badge: var(--night-badge); --badge-text: var(--night-badge-text);
    --hero-surface: var(--abs-hero-bg);
    --feature-surface: var(--abs-surface-2);
    --landing-copy: var(--muted);
    --landing-emphasis: var(--accent);
    --landing-border: var(--line);
  }
}
.page :focus-visible { outline: 3px solid var(--accent); outline-offset: 4px; }
.skip {
  position: absolute;
  z-index: 4;
  top: 16px;
  left: 16px;
  padding: 10px 14px;
  color: var(--fg);
  background: var(--bg);
  transform: translateY(-180%);
}
.skip:focus { transform: none; }
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
.accent { color: var(--landing-emphasis); }

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: clamp(44px, 4vw, 56px);
  padding: clamp(48px, 5vw, 72px) 24px clamp(64px, 9.6vw, 138px);
  text-align: center;
  background: var(--hero-surface);
}
.heroCopy { min-width: 0; }
.heroCopy h1 {
  font-size: clamp(2.125rem, 5vw, 3.5rem);
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0;
}
.heroCopy > p {
  margin-block: 24px;
  font-size: 1.1875rem;
  color: var(--landing-copy);
}
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; }
.actions a {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  min-height: 54px;
  padding: 12px 28px;
  border-radius: 10px;
  font-weight: 600;
  text-decoration: none;
}
.button { background: var(--cta); color: var(--on-cta); }
.button i { font-size: .875em; }
.link { border: 1px solid var(--landing-border); color: var(--fg); }
.button:hover { filter: brightness(.92); }
.link:hover { background: var(--surface); }
.heroVisual {
  position: relative;
  width: min(100%, 1080px);
}
.blocksShot, .wiringVisual img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 16px;
}
.blocksShot { width: 88.8889%; transform: rotate(3deg); }
.hardware {
  position: absolute;
  width: 57%;
  right: 6%;
  bottom: -14%;
  height: auto;
  pointer-events: none;
}

.features, .wiring { padding-block: clamp(48px, 5vw, 72px); }
.features {
  padding-inline: max(24px, (100% - 1120px) / 2) 24px;
  background: var(--feature-surface);
}
.features h2, .wiring h2 {
  font-size: clamp(1.625rem, 3vw, 2.25rem);
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: 0;
}
.benefits {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  max-width: 1216px;
  margin-top: 36px;
  list-style: none;
}
.benefits li { min-height: 120px; padding-inline: clamp(16px, 2.25vw, 32px); }
.benefits li + li { border-inline-start: 1px solid var(--line); }
.benefits h3 { font-size: 1.25rem; line-height: 1.4; letter-spacing: 0; }
.benefits p, .wiring p {
  margin-top: 12px;
  color: var(--landing-copy);
  font-size: .9375rem;
  line-height: 1.4;
}
.wiring {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  align-items: center;
  gap: clamp(32px, 5vw, 72px);
  padding-inline: max(24px, (100% - 1312px) / 2);
  padding-block: clamp(48px, 5.5vw, 79px);
  background: var(--surface);
}
.wiring p { margin-top: 16px; }
.wiringVisual {
  display: block;
  position: relative;
  max-width: 800px;
  border-radius: 16px;
  transform: rotate(-1deg);
}
.wiringVisual span {
  position: absolute;
  inset: auto 12px 12px;
  width: fit-content;
  max-width: calc(100% - 24px);
  margin: auto;
  padding: 10px 16px;
  border-radius: 10px;
  color: var(--on-cta);
  background: var(--cta);
  font-weight: 600;
}
@media (hover: hover) {
  .wiringVisual:not(:hover, :focus-visible) span { opacity: 0; }
}
@media (max-width: 1000px) {
  .wiring { grid-template-columns: 1fr; gap: 16px; }
  .wiringVisual { transform: none; }
}
@media (max-width: 800px) {
  .shell { width: calc(100% - 48px); }
  .hero { padding-block: 48px 52px; gap: 64px; text-align: left; }
  .heroCopy, .heroVisual { width: 100%; }
  .heroCopy .accent, .features .accent, .wiring .accent { color: inherit; }
  .heroCopy > p { font-size: 1rem; line-height: 1.4; margin-block: 20px; }
  .actions { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .actions a { width: 100%; min-height: 44px; padding: 10px 12px; font-size: .875rem; }
  .blocksShot { width: 100%; transform: rotate(-2.2deg); }
  .hardware { right: max(-5%, -20px); bottom: -9%; }
  .blocksShot, .wiringVisual img { border-radius: 12px; }
  .benefits { grid-template-columns: 1fr; width: auto; margin-top: 24px; gap: 24px; }
  .benefits li { min-height: 0; padding: 0; }
  .benefits li + li { border: 0; }
  .benefits h3 { font-size: 1.125rem; }
  .benefits p { margin-top: 24px; font-size: .875rem; }
}
@media (max-width: 360px) {
  .heroCopy h1 { font-size: 1.875rem; }
}
@media (forced-colors: active) {
  .button { border: 1px solid ButtonText; }
}
</style>
