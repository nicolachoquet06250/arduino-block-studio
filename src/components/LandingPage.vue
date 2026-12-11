<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

type Theme = 'system' | 'light' | 'dark'
const themeKey = 'arduino-block-studio.landing-theme'
const parseTheme = (value: string | null): Theme =>
  value === 'light' || value === 'dark' ? value : 'system'
function readTheme(): Theme {
  try { return parseTheme(window.localStorage.getItem(themeKey)) }
  catch { return 'system' }
}
const theme = ref<Theme>(readTheme())
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement>()
function setTheme(event: Event) {
  theme.value = parseTheme((event.currentTarget as HTMLSelectElement).value)
  try {
    if (theme.value === 'system') window.localStorage.removeItem(themeKey)
    else window.localStorage.setItem(themeKey, theme.value)
  } catch { /* The preference still works for the current page. */ }
}
function syncTheme(event: StorageEvent) {
  if (event.key === themeKey || event.key === null) theme.value = readTheme()
}
function closeMenu(event: KeyboardEvent) {
  if (!menuOpen.value) return
  event.stopPropagation()
  menuOpen.value = false
  menuButton.value?.focus()
}
onMounted(() => window.addEventListener('storage', syncTheme))
onUnmounted(() => window.removeEventListener('storage', syncTheme))

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
const editor = base + 'editor/'
const wiring = editor + '?mode=wiring'
const benefits = [
  { icon: 'fa-link', title: 'Créez avec des blocs', text: 'Construisez votre programme simplement, bloc par bloc.' },
  { icon: 'fa-circle-play', title: 'Testez sans matériel', text: 'Vérifiez le comportement dans le simulateur intégré.' },
  { icon: 'fa-microchip', title: 'Passez sur votre carte', text: 'Générez le code C++ et téléversez-le sur votre Arduino Uno R3 depuis un navigateur compatible.' },
] as const
</script>

<template>
  <div :class="$style.page" :data-theme="theme">
    <a :class="$style.skip" href="#landing-main">Aller au contenu</a>
    <header :class="[$style.shell, $style.header]" @keydown.esc="closeMenu">
      <a :class="$style.brand" :href="base" aria-label="ArduinoBlock Studio — Accueil">
        <img :src="base + 'brand/pictogramme.webp'" alt="" width="50" height="50" />
        <span>Arduino<span :class="$style.accent">Block</span><br />Studio</span>
      </a>
      <nav id="landing-navigation" :class="$style.nav" :data-open="menuOpen" aria-label="Navigation principale">
        <a href="#fonctionnalites" @click="menuOpen = false">Fonctionnalités</a>
        <a :href="base + 'docs/'">Documentation</a>
      </nav>
      <div :class="$style.headerActions">
        <select :class="$style.theme" aria-label="Thème de la page" :value="theme" @change="setTheme">
          <option value="system">Système</option>
          <option value="light">Clair</option>
          <option value="dark">Sombre</option>
        </select>
        <a :class="[$style.button, $style.navCta]" :href="editor">Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></a>
        <button ref="menuButton" type="button" :class="$style.menuButton" :aria-expanded="menuOpen" aria-controls="landing-navigation"
          :aria-label="menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'" @click="menuOpen = !menuOpen">
          <i class="fa-solid" :class="menuOpen ? 'fa-xmark' : 'fa-bars'" aria-hidden="true" />
        </button>
      </div>
    </header>

    <main id="landing-main" :class="$style.shell">
      <section :class="$style.hero" aria-labelledby="landing-title">
        <div :class="$style.heroCopy">
          <h1 id="landing-title"><span>Vos idées</span> <span :class="$style.accent">prennent vie</span> <span>sur Arduino.</span></h1>
          <p>Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.</p>
          <div :class="$style.actions">
            <a :class="$style.button" :href="editor">Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></a>
            <a :class="$style.link" :href="wiring">Voir le câblage</a>
          </div>
          <p :class="$style.note">Sans compte · Sans installation</p>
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
            <i :class="['fa-solid', benefit.icon]" aria-hidden="true" />
            <div><h3>{{ benefit.title }}</h3><p>{{ benefit.text }}</p></div>
          </li>
        </ul>
      </section>

      <section :class="$style.wiring" aria-labelledby="landing-wiring-title">
        <div>
          <h2 id="landing-wiring-title">Visualisez vos <span :class="$style.accent">branchements</span></h2>
          <p>Reliez vos composants et repérez les broches avant de passer au montage.</p>
          <a :class="$style.link" :href="wiring">Ouvrir l’éditeur de câblage <i class="fa-solid fa-arrow-right" aria-hidden="true" /></a>
        </div>
        <figure :class="$style.wiringVisual">
          <img :src="base + 'landing/wiring-screenshot.png'" alt="Capture de l’éditeur de câblage : composants et fils reliés à une Arduino Uno R3, avec l’inspecteur à droite"
            width="1440" height="900" loading="lazy" decoding="async" />
        </figure>
      </section>

      <section :class="$style.offer" aria-labelledby="landing-offer-title">
        <h2 id="landing-offer-title"><a :href="editor">Éditeur gratuit</a></h2>
        <p>Créez, simulez et générez votre code librement.</p>
        <span>Offres à venir</span>
      </section>
    </main>
    <footer :class="[$style.footer, $style.shell]">
      <span>ArduinoBlock Studio · Nicolas Choquet</span>
      <a :href="base + 'docs/'">Documentation</a>
    </footer>
  </div>
</template>

<style module>
.page {
  --bg: #fbfaf6; --fg: #17212b; --muted: #35404b; --line: #d3e2df;
  --accent: #006963; --cta: #006b64; --on-cta: #fff; --mint: #cfeee6;
  --surface: #f3f8f6; --badge: #fff0c9; --badge-text: #744108;
  --shadow: #163f3b4d;
  --night-bg: #10191e; --night-fg: #f8f6ee; --night-muted: #d0dbdf;
  --night-line: #3a4c55; --night-accent: #65e1ce; --night-cta: #54dfc9;
  --night-on-cta: #092721; --night-mint: #15383b; --night-surface: #16252b;
  --night-badge: #48361a; --night-badge-text: #ffe095; --night-shadow: #000a;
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
.header { min-height: 86px; display: flex; gap: clamp(16px, 3vw, 40px); align-items: center; border-bottom: 1px solid var(--line); position: relative; }
.brand { display: inline-flex; gap: 10px; align-items: center; font-weight: 800; color: var(--fg); text-decoration: none; line-height: 1.04; font-size: clamp(18px, 1.65vw, 25px); letter-spacing: -.05em; }
.brand img { width: clamp(34px, 4vw, 50px); height: auto; }
.accent, .link { color: var(--accent); }
.nav, .headerActions, .actions { display: flex; gap: 20px; align-items: center; }
.headerActions { margin-inline-start: auto; gap: 12px; }
.nav a, .footer a { color: var(--fg); text-decoration: none; font-weight: 550; }
.nav a:hover, .footer a:hover { text-decoration: underline; }
.theme { min-height: 44px; border: 1px solid var(--line); border-radius: 8px; padding: 0 8px; background: var(--bg); font-size: .875rem; }
.menuButton { display: none; }
.button { display: inline-flex; min-height: 48px; align-items: center; justify-content: center; gap: 10px; padding: 9px 16px; border-radius: 10px; background: var(--cta); color: var(--on-cta); font-weight: 700; text-decoration: none; text-align: center; }
.button:hover { filter: brightness(.92); }
.link { font-weight: 750; text-decoration: underline; text-underline-offset: .2em; }
.link i { margin-inline-start: .4em; }
.hero { position: relative; isolation: isolate; display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: clamp(22px, 4vw, 68px); align-items: center; padding: clamp(30px, 5vw, 76px) 0 clamp(37px, 5vw, 76px); }
.hero::before { content: ''; position: absolute; z-index: -1; inset: 34% -1.5% 0 5%; background: var(--mint); border-radius: 58% 40% 2% 2% / 80% 56% 2% 2%; }
.heroCopy { min-width: 0; align-self: center; position: relative; z-index: 1; }
.heroCopy h1 { font-size: clamp(2.6rem, 5.25vw, 5.1rem); line-height: .99; letter-spacing: -.06em; font-weight: 850; max-width: 13ch; }
.heroCopy h1 span { display: block; }
.heroCopy > p:not(.note) { font-size: clamp(1.05rem, 1.55vw, 1.35rem); line-height: 1.45; color: var(--muted); margin: 20px 0; max-width: 33ch; }
.actions { flex-wrap: wrap; gap: 12px 20px; }
.note { margin-top: 10px; color: var(--muted); font-size: .875rem; }
.heroVisual { min-width: 0; position: relative; margin: 0 1.5% 0 0; padding: 0 1% 8%; }
.blocksShot, .wiringVisual img { width: 100%; height: auto; display: block; border: 1px solid #61767d; border-radius: 12px; background: #101820; box-shadow: 0 14px 28px var(--shadow), 0 3px 4px #0005; }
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
.wiring { display: grid; grid-template-columns: minmax(0, .65fr) minmax(0, 1.35fr); gap: clamp(20px, 4vw, 65px); align-items: center; padding: clamp(22px, 3vw, 46px); border: 1px solid var(--line); border-radius: 18px; background: var(--surface); }
.wiring p { margin: 14px 0 12px; max-width: 31ch; }
.wiringVisual { min-width: 0; }
.wiringVisual img { transform: rotate(-3.5deg); }
.offer { margin-top: 19px; display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: center; border: 1px solid var(--line); border-radius: 12px; padding: 12px 16px; }
.offer h2 { font-size: 1.15rem; line-height: 1.2; border-inline-start: 4px solid var(--accent); padding-inline-start: 9px; }
.offer h2 a { color: var(--fg); }
.offer p { color: var(--muted); font-size: .875rem; }
.offer span { margin-inline-start: auto; background: var(--badge); color: var(--badge-text); border-radius: 8px; padding: 4px 10px; font-size: .8rem; font-weight: 700; }
.footer { display: flex; justify-content: space-between; gap: 16px; padding: 20px 0 22px; color: var(--muted); font-size: .82rem; }
@media (max-width: 1000px) {
  .nav { gap: 12px; font-size: .875rem; }
  .header { gap: 16px; }
  .hero { grid-template-columns: 1fr; gap: 32px; }
  .heroCopy h1 { max-width: 14ch; }
  .heroCopy > p:not(.note) { max-width: 44ch; }
  .heroVisual { width: min(96%, 695px); margin-inline: auto; }
  .blocksShot { transform: rotate(-2.2deg); }
  .hardware { width: 61%; }
  .wiring { grid-template-columns: 1fr; }
  .wiringVisual img { transform: rotate(2deg); }
}
@media (max-width: 800px) {
  .shell { width: calc(100% - 32px); }
  .header { min-height: 64px; gap: 8px; }
  .navCta { display: none; }
  .menuButton { display: inline-grid; place-items: center; width: 44px; min-height: 44px; border: 1px solid var(--line); border-radius: 8px; }
  .headerActions { gap: 6px; }
  .brand { gap: 6px; font-size: clamp(16px, 4.5vw, 21px); }
  .nav { display: none; position: absolute; z-index: 3; inset: 100% 0 auto; padding: 12px 16px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; }
  .nav[data-open="true"] { display: grid; }
  .nav a { display: flex; min-height: 44px; align-items: center; }
  .hero { padding-block: 26px 28px; gap: 22px; }
  .heroCopy h1 { font-size: clamp(2.1rem, 8.5vw, 3.5rem); }
  .heroCopy > p:not(.note) { margin: 12px 0 15px; }
  .actions { display: grid; text-align: center; gap: 8px; }
  .actions .link { display: grid; min-height: 44px; place-content: center; }
  .note { text-align: center; margin-top: 2px; }
  .benefits { grid-template-columns: 1fr; }
  .wiring { padding: 16px; gap: 18px; }
  .offer { gap: 6px 12px; }
  .offer p { order: 2; flex: 1 0 100%; }
  .footer { flex-wrap: wrap; }
}
@media (forced-colors: active) {
  .button, .theme, .menuButton { border: 1px solid ButtonText; }
}
</style>
