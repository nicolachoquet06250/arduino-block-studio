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
  { icon: 'fa-link', title: 'Créez avec des blocs', text: 'Construisez votre programme simplement, bloc par bloc.' },
  { icon: 'fa-circle-play', title: 'Testez sans matériel', text: 'Vérifiez le comportement dans le simulateur intégré.' },
  { icon: 'fa-microchip', title: 'Passez sur votre carte', text: 'Générez le code C++ et téléversez-le sur votre Arduino Uno R3 depuis un navigateur compatible.' },
] as const
</script>

<template>
  <div :class="$style.page" :data-theme="theme">
    <a :class="$style.skip" href="#landing-main">Aller au contenu</a>
    <LandingHeader :theme="theme" @update:theme="setTheme" />

    <main id="landing-main" :class="$style.shell">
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
      <p :class="$style.heroNote">Sans compte · Sans installation</p><figure :class="$style.heroVisual">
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
            <i :class="['fa-solid', benefit.icon]" aria-hidden="true" />
            <div><h3>{{ benefit.title }}</h3><p>{{ benefit.text }}</p></div>
          </li>
        </ul>
      </section>

      <section :class="$style.wiring" aria-labelledby="landing-wiring-title">
        <div>
          <h2 id="landing-wiring-title">Visualisez vos <span :class="$style.accent">branchements</span></h2>
          <p>Reliez vos composants et repérez les broches avant de passer au montage.</p>
          <NuxtLink :class="$style.link" :to="wiring">Ouvrir l’éditeur de câblage <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
        </div>
        <figure :class="$style.wiringVisual">
          <img :src="base + 'landing/wiring-screenshot.png'" alt="Capture de l’éditeur de câblage : composants et fils reliés à une Arduino Uno R3, avec l’inspecteur à droite"
            width="1440" height="900" loading="lazy" decoding="async" />
        </figure>
      </section>

      <PricingSection />
    </main>
    <LandingFooter />
  </div>
</template>

<style module>
.page {
  --bg: var(--abs-bg); --fg: var(--abs-text); --muted: var(--abs-muted); --line: var(--abs-line);
  --accent: var(--abs-accent); --cta: var(--abs-accent); --on-cta: var(--abs-on-accent); --mint: var(--abs-hero-bg);
  --surface: var(--abs-surface); --badge: var(--abs-amber-bg); --badge-text: var(--abs-amber-soft);
  --shadow: #163f3b4d;
  --night-bg: var(--abs-night); --night-fg: var(--abs-night-text); --night-muted: var(--abs-night-muted);
  --night-line: var(--abs-night-line); --night-accent: var(--abs-night-accent); --night-cta: var(--abs-teal);
  --night-on-cta: var(--abs-on-accent); --night-mint: var(--abs-night-accent); --night-surface: var(--abs-night-surface);
  --night-badge: var(--abs-night-badge); --night-badge-text: var(--abs-night-badge-text); --night-shadow: var(--abs-shadow);
  color-scheme: light;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
  font-family: Inter, system-ui, sans-serif;
  user-select: text;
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
.skip { position: absolute; z-index: 4; left: 16px; top: 16px; padding: 10px 14px; background: var(--bg); color: var(--fg); transform: translateY(-180%); }
.skip:focus { transform: none; }
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
.header { min-height: 86px; display: flex; gap: clamp(16px, 3vw, 40px); align-items: center; border:none; position: relative; }
.brand { display: inline-flex; gap: 10px; align-items: center; font-weight: 800; color: var(--fg); text-decoration: none; line-height: 1.04; font-size: clamp(18px, 1.65vw, 25px); letter-spacing: -.05em; }
.brand img { width: clamp(34px, 4vw, 50px); height: auto; }
.accent, .link { color: var(--accent); }
.nav, .headerActions, .actions { display: flex; gap: 20px; align-items: center; }
.headerActions { margin-inline-start: auto; gap: 12px; }
.nav a, .footer a { color: var(--fg); text-decoration: none; font-weight: 550; }
.nav a:hover, .footer a:hover { text-decoration: underline; }
.menuButton { display: none; }
.button { display: inline-flex; min-height: 44px; max-inline-size: min(100%, 196px); align-items: center; justify-content: center; gap: 8px; padding: 6px 8px; border-radius: 8px; font-size: .875rem; background: var(--cta); color: var(--on-cta); font-weight: 700; text-decoration: none; text-align: center; }
.button:hover { filter: brightness(.92); }
.link { font-weight: 750; text-decoration: underline; text-underline-offset: .2em; }
.link i { margin-inline-start: .4em; }
.hero { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: clamp(22px, 4vw, 68px); align-items: center; padding: clamp(30px, 5vw, 76px) 0; }
.hero::before { content: ''; position: absolute; z-index: -1; inset: 34% -1.5% 0 5%; background: var(--mint); border-radius: 58% 40% 2% 2% / 80% 56% 2% 2%; }
.heroCopy { min-width: 0; align-self: center; position: relative; z-index: 1; }
.heroCopy h1 { font-size: clamp(2.6rem, 5.25vw, 5.1rem); line-height: .99; letter-spacing: -.06em; font-weight: 850; max-width: 13ch; }
.heroCopy h1 span { display: block; }
.heroCopy > p { font-size: clamp(1.05rem, 1.55vw, 1.35rem); line-height: 1.45; color: var(--muted); margin: 20px 0; max-width: 33ch; }
.actions { flex-wrap: wrap; gap: 12px 20px; }
.heroVisual { min-width: 0; position: relative; margin: 0 1.5% 0 0; padding: 0 1% 8%; }
.blocksShot, .wiringVisual img { width: 100%; height: auto; display: block; border:none; border-radius: 12px; background: #101820; box-shadow: 0 14px 28px var(--shadow), 0 3px 4px #0005; }
.blocksShot { transform: rotate(3deg); }
.hardware { position: absolute; z-index: 1; width: 64%; right: -3%; bottom: -7%; height: auto; pointer-events: none; }
.features { padding: clamp(20px, 3vw, 39px) 0; scroll-margin-top: 18px; }
.features h2, .wiring h2 { font-size: clamp(1.7rem, 3.2vw, 3.15rem); line-height: 1.02; letter-spacing: -.052em; }
.benefits { display: grid; list-style: none; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(14px, 3vw, 44px); margin-top: 18px; }
.benefits li { display: grid; grid-template-columns: 26px 1fr; gap: 10px; }
.benefits i { color: var(--accent); margin-top: .2em; }
.benefits h3 { font-size: 1rem; line-height: 1.22; }
.benefits p, .wiring p { color: var(--muted); line-height: 1.45; }
.benefits p { margin-top: 4px; }
.wiring { display: grid; grid-template-columns: minmax(0, .65fr) minmax(0, 1.35fr); gap: clamp(20px, 4vw, 65px); align-items: center; padding: clamp(22px, 3vw, 46px) 0; border:none; }
.wiring p { margin: 14px 0 12px; max-width: 31ch; }
.wiringVisual { min-width: 0; }
.wiringVisual img { transform: rotate(-3.5deg); }
.footer { display: flex; justify-content: space-between; gap: 16px; padding: 20px 0 22px; color: var(--muted); font-size: .82rem; }
@media (max-width: 1000px) {
  .nav { gap: 12px; font-size: .875rem; }
  .header { gap: 16px; }
  .hero { grid-template-columns: 1fr; gap: 32px; }
  .heroCopy h1 { max-width: 14ch; }
  .heroCopy > p { max-width: 44ch; }
  .heroVisual { width: min(96%, 695px); margin-inline: auto; }
  .blocksShot { transform: rotate(-2.2deg); }
  .hardware { width: 64%; }
  .wiring { grid-template-columns: 1fr; }
  .wiringVisual img { transform: rotate(2deg); }
}
@media (max-width: 800px) {
  .shell { width: calc(100% - 32px); }
  .header { min-height: 64px; gap: 8px; }
  .navCta { display: none; }
  .menuButton { display: inline-grid; place-items: center; width: 44px; min-height: 44px; border:none; border-radius: 8px; }
  .headerActions { gap: 6px; }
  .brand { gap: 6px; font-size: clamp(16px, 4.5vw, 21px); }
  .nav { display: none; position: absolute; z-index: 3; inset: 100% 0 auto; padding: 12px 16px; background: var(--bg); border:none; border-radius: 10px; }
  .nav[data-open="true"] { display: grid; }
  .nav a { display: flex; min-height: 44px; align-items: center; }
  .hero { padding-block: 26px; gap: 22px; }
  .heroCopy h1 { font-size: clamp(2.1rem, 8.5vw, 3.5rem); }
  .heroCopy > p { margin: 12px 0 15px; }
  .actions { display: grid; text-align: center; gap: 8px; }
  .actions .button { justify-self: center; }
  .actions .link { display: grid; min-height: 44px; place-content: center; }
    .benefits { grid-template-columns: 1fr; }
  .wiring { padding: 16px; gap: 18px; }
      .footer { flex-wrap: wrap; }
}
@media (max-width: 360px) {
  .brand { font-size: 15px; }
  .headerActions { gap: 4px; }
}
@media (forced-colors: active) {
  .button, .menuButton { border:none; }
}
.hero{grid-template-columns:1fr;justify-items:center;text-align:center;background:var(--abs-hero-bg);padding:64px 24px}.hero::before{display:none}.heroCopy{display:grid;justify-items:center;max-width:900px}.hero h1{font-size:clamp(40px,5vw,58px)}.hero h1 span{display:inline}.lead{margin-inline:auto}.ctaRow{justify-content:center}.heroVisual{width:min(920px,92vw);margin-top:44px}.wiringVisual img{transform:none}@media (max-width:800px){.hero{padding:40px 16px}.hero h1{font-size:36px}.heroVisual{width:94vw}}.hero{overflow:hidden}.hero h1{white-space:nowrap}@media (max-width:800px){.hero h1{white-space:normal}.heroVisual{width:88vw}}.hero{border-radius:0;margin:0}.heroNote{color:var(--abs-muted);font-size:.9rem;margin-top:14px}.heroActions a{padding:16px 28px;font-size:1.05rem}.features,.wiring{max-width:1180px;margin-left:auto;margin-right:auto}@media(max-width:720px){.hero{text-align:left}.heroActions{flex-direction:column;align-items:stretch}.heroActions a{width:100%;text-align:center}}@media(min-width:1280px){.heroCopy{max-width:1020px;margin:0 auto;text-align:center}.heroCopy h1,.heroCopy>p{max-width:none;margin-left:auto;margin-right:auto}.heroCopy>p{white-space:nowrap}}
.hero{width:100vw;max-width:100vw;margin-inline:calc(50% - 50vw);border-radius:0}.actions{gap:16px}.actions a{flex:none;width:auto;white-space:nowrap;min-height:56px;padding:16px 30px;border-radius:999px;font-size:1.05rem;font-weight:700}.actions a+a{background:var(--abs-surface);color:var(--abs-text);border:none;text-decoration:none}.benefits i{display:none}.benefits li{grid-template-columns:1fr}.benefits{gap:28px;margin-top:36px}.wiring{max-width:1180px;margin-inline:auto}
.hero{padding:72px 24px}.heroCopy h1{font-size:64px;line-height:78px}.heroCopy>p{margin:24px auto}.actions a{min-height:54px}.heroVisual{width:min(1337px,100%)}.heroNote{display:none}@media(max-width:760px){.hero{padding:48px 24px}.heroCopy h1{font-size:40px;line-height:48px}.actions a{min-height:44px;width:100%}.heroNote{display:block;margin:20px 0 0}}.hero{padding:72px 64px;gap:24px}.hero h1{font-size:64px;line-height:78px}.actions{gap:16px}.actions a{padding:15px 28px;border-radius:10px;min-height:54px}.heroVisual{width:min(1337px,100%);height:700px}.heroVisual .blocksShot{width:960px;max-width:100%}.features{background:#eef4f6;padding:72px 64px 72px 160px;gap:36px;width:100vw;margin-inline:calc(50% - 50vw)}.features h2{font-size:36px;line-height:1.4}.features .hardware{width:100%;max-width:100%;margin:0;gap:0;grid-template-columns:repeat(3,minmax(0,1fr))}.features .hardware li{padding:0 32px}.wiring{background:var(--abs-surface);padding:72px 64px;gap:56px;width:100vw;margin-inline:calc(50% - 50vw)}.wiringCopy{width:420px;gap:20px}.wiring h2{font-size:36px}.wiringVisual img{width:800px;max-width:100%;height:500px;border-radius:16px;object-fit:cover}@media(max-width:760px){.hero{padding:48px 24px;gap:20px}.hero h1{font-size:40px;line-height:48px}.actions a{min-height:44px;padding:12px 20px}.heroVisual{height:auto}.features{padding:48px 24px;gap:24px}.features .hardware{grid-template-columns:minmax(0,1fr)}.wiring{padding:48px 24px;gap:16px}.wiringCopy{width:auto}.wiringVisual img{height:auto}}.features{padding:72px 64px}.features>*{max-width:1216px;margin-inline:auto}@media(max-width:760px){.features{padding:48px 24px}}.page{width:100%;margin:0}.hero,.features,.wiring{width:auto;max-width:none;margin-inline:0}@media(max-width:1100px){.hero{padding:56px 24px}.heroVisual{height:auto}.features{padding:56px 24px}.wiring{padding:56px 24px;flex-direction:column}.wiringCopy{width:auto}}@media(max-width:1100px){.hero h1{font-size:48px;line-height:58px;white-space:normal}}.actions a{min-height:56px}</style>
