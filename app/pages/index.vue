<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSeoMeta } from '#imports'
import { landingDescription, landingTitle } from '#shared/services/socialMetadata'
import { usePublicTheme } from '~/composables/usePublicTheme'

const { theme, setTheme } = usePublicTheme()
const connected = ref(false)
onMounted(async () => {
  try { await $fetch('/api/auth/session'); connected.value = true }
  catch { connected.value = false }
})
useSeoMeta({
  title: landingTitle, description: landingDescription, ogTitle: landingTitle, ogDescription: landingDescription,
  ogImage: '/icons/icon-512.png', twitterCard: 'summary_large_image',
})
const benefits = [
  { title: 'Créez avec des blocs', text: 'Construisez votre programme simplement, bloc par bloc.' },
  { title: 'Testez sans matériel', text: 'Vérifiez le comportement dans le simulateur intégré.' },
  { title: 'Passez sur votre carte', text: 'Générez le code C++ et téléversez-le sur votre Arduino Uno R3 depuis un navigateur compatible.' },
] as const
</script>

<template>
  <div :class="['figmaPublic', 'marketing', $style.home]" :data-theme="theme">
    <a :class="$style.skip" href="#landing-main">Aller au contenu</a>
    <LandingHeader public-design :theme="theme" @update:theme="setTheme" />
    <main id="landing-main">
      <section :class="$style.hero" aria-labelledby="landing-title">
        <h1 id="landing-title">Vos idées <span :class="$style.accent">prennent vie</span> sur Arduino.</h1>
        <p>Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.</p>
        <div :class="$style.actions">
          <NuxtLink :class="$style.button" :to="connected ? '/dashboard/projets#nouveau-projet' : '/editor/?demo=1'">
            {{ connected ? 'Créer un projet' : 'Essayer gratuitement' }} <span aria-hidden="true">→</span>
          </NuxtLink>
          <a v-if="!connected" :class="$style.link" href="#cablage">Voir le câblage</a>
        </div>
        <small v-if="!connected">Sans compte · Sans installation</small>
        <figure :class="$style.heroVisual">
          <img :class="$style.blocksShot" src="/landing/editor-screenshot.png"
            alt="Capture de l’éditeur ArduinoBlock Studio : palette à gauche, blocs Setup et Loop au centre, code C++ généré à droite"
            width="1600" height="1000" fetchpriority="high" />
          <img :class="$style.hardware" src="/figma-public/uno-hero.png" alt="" width="614" height="410" />
        </figure>
      </section>

      <section id="fonctionnalites" :class="$style.features" aria-labelledby="landing-features-title">
        <h2 id="landing-features-title">Des blocs <span :class="$style.accent">au circuit</span></h2>
        <ul :class="$style.benefits">
          <li v-for="(benefit, index) in benefits" :key="benefit.title">
            <span :class="$style.step" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
            <h3>{{ benefit.title }}</h3>
            <p>{{ benefit.text }}</p>
          </li>
        </ul>
      </section>

      <section id="cablage" :class="$style.wiring" aria-labelledby="landing-wiring-title">
        <h2 id="landing-wiring-title">Visualisez vos <span :class="$style.accent">branchements</span></h2>
        <p>Reliez vos composants et repérez les broches avant de passer au montage.</p>
        <NuxtLink :class="$style.wiringVisual" to="/editor/?demo=1&mode=wiring" aria-label="Ouvrir l’éditeur de câblage">
          <img src="/landing/wiring-screenshot.png" alt="Capture de l’éditeur de câblage : composants et fils reliés à une Arduino Uno R3, avec l’inspecteur à droite"
            width="1600" height="1000" loading="lazy" decoding="async" />
          <span :class="[$style.button, $style.wiringLabel]">Ouvrir l’éditeur de câblage <span aria-hidden="true">→</span></span>
        </NuxtLink>
      </section>

      <section :class="$style.offer" aria-labelledby="landing-offer-title">
        <div>
          <h2 id="landing-offer-title">Éditeur gratuit</h2>
          <p>Créez, simulez et générez votre code librement.</p>
        </div>
        <a href="#tarifs">Abonnements</a>
      </section>
      <PricingSection />
    </main>
    <LandingFooter public-design />
  </div>
</template>

<style module>
.home[data-theme="dark"] { --dark-only: flex; }
@media (prefers-color-scheme: dark) {
  .home[data-theme="system"] { --dark-only: flex; }
}
.skip { position: absolute; z-index: 4; left: 12px; top: 12px; padding: 12px; background: var(--surface); color: var(--fg); }
.skip:not(:focus) { transform: translateY(-160%); }
.accent { color: var(--accent); }
.hero {
  background: var(--mint);
  padding-block: 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 24px;
}
.hero h1 { font-size: clamp(36px, 5vw, 56px); font-weight: 800; line-height: 1.393; }
.hero h1, .hero p { max-width: calc(100% - 48px); }
.hero p { width: 760px; font-size: 19px; line-height: 27px; color: var(--muted); }
.hero small { display: var(--dark-only, none); color: var(--subtle); font-size: 13px; font-weight: 500; line-height: 18px; }
.actions { display: flex; align-items: center; gap: 16px; }
.button, .link { border-radius: 10px; padding: 15px 28px; font-size: 16px; line-height: 22px; font-weight: 600; text-decoration: none; }
.button { display: flex; align-items: center; justify-content: center; gap: 4px; background: var(--cta); color: var(--on-cta); }
@media (min-width: 801px) {
  .button { width: 241px; flex: none; white-space: nowrap; }
}
.button span { font-family: system-ui, sans-serif; font-weight: 700; }
.button:hover { filter: brightness(.92); }
.link { border: 1px solid var(--line); color: var(--fg); }
.link:hover { background: var(--surface); }

/* Position et taille des deux images rapportées au cadre de 1337 × 700. */
.heroVisual { position: relative; width: min(100%, 1337px); aspect-ratio: 1337 / 700; }
.heroVisual img { position: absolute; object-fit: cover; border-radius: 16px; }
.blocksShot { left: 10%; top: 4.673%; width: 71.8025%; height: 85.57%; transform: rotate(3deg); }
.hardware { left: 39.267%; top: 41.143%; width: 45.924%; height: 58.571%; }

.features, .wiring, .offer {
  --gutter: max(4.4444vw, (100% - 1312px) / 2);
  padding: 72px var(--gutter);
}
.features { background: var(--band); padding-left: calc(var(--gutter) + min(6.6667vw, 96px)); }
.features h2, .wiring h2 { font-size: 36px; line-height: 50px; font-weight: 800; }
.features .accent { margin-left: 12px; }
.benefits { display: grid; grid-template-columns: repeat(3, 1fr); list-style: none; margin-top: 36px; }
.benefits li { padding-inline: min(2.2222vw, 32px); min-height: 120px; }
.benefits li + li { border-left: 1px solid var(--divider); border-image: linear-gradient(var(--divider) 120px, transparent 120px) 1; }
.step { display: var(--dark-only, none); font: 700 15px/21px var(--mono); color: var(--accent); margin-bottom: 12px; }
.benefits h3 { font-size: 20px; line-height: 28px; margin-bottom: 12px; }
.benefits p, .wiring p { color: var(--muted); font-size: 15px; line-height: 21px; }

.wiring { display: flex; align-items: center; gap: min(4vw, 56px); background: var(--surface); }
.wiring p, .wiringLabel { display: none; }
.wiring h2 { flex: 0 0 32%; }
.wiring .accent { display: block; }
.wiringVisual {
  display: grid;
  place-items: center;
  text-decoration: none;
  width: min(808.604px, 64%);
  aspect-ratio: 808.604 / 513.886;
}
.wiringVisual img { width: 98.936%; height: auto; border-radius: 16px; transform: rotate(-1deg); }
.offer {
  display: var(--dark-only, none);
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  padding-block: 40px;
  background: var(--cta);
  color: var(--on-cta);
}
.offer h2 { font-size: 28px; font-weight: 800; line-height: 39px; }
.offer p { margin-top: 4px; font-size: 15px; line-height: 21px; color: #e0f2f2; }
.offer a {
  background: #141e33;
  color: #5eead4;
  padding: 4px 10px;
  font-size: 11px;
  line-height: 15px;
  font-weight: 700;
  border-radius: 999px;
  text-decoration: none;
}
.offer a:hover { text-decoration: underline; }
@media (max-width: 1000px) {
  .features { padding-left: var(--gutter); }
  .wiring h2 { font-size: 30px; line-height: 42px; }
}
@media (max-width: 800px) {
  .hero, .features, .wiring { padding: 48px 24px; }
  .accent { color: inherit; }
  .hero { text-align: left; align-items: stretch; gap: 20px; }
  .hero h1, .hero p { max-width: 100%; }
  .hero h1 { font-size: 34px; line-height: 48px; }
  .hero p { font-size: 16px; line-height: 22px; }
  .actions { flex-direction: column; align-items: stretch; gap: 20px; }
  .button, .link { font-size: 14px; line-height: 20px; padding: 11px 20px; text-align: center; }
  .hero small { display: block; }
  .heroVisual { width: min(100%, 450px); aspect-ratio: 342 / 226.971; align-self: center; }
  .heroVisual img { border-radius: 12px; }
  .blocksShot { width: 100%; height: 94.286%; top: 2.857%; left: 1.164%; transform: rotate(-2.2deg); }
  .hardware { width: 64.035%; height: 64.326%; left: 41.228%; top: 42.296%; }
  .features h2, .wiring h2 { font-size: 26px; line-height: 36px; }
  .features .accent { margin-left: 0; }
  .benefits { grid-template-columns: 1fr; gap: 24px; margin-top: 24px; }
  .benefits li { padding: 0; min-height: 0; }
  .benefits li + li { border: 0; }
  .step { font-size: 13px; line-height: 18px; margin-bottom: 24px; }
  .benefits h3 { font-size: 18px; line-height: 25px; margin-bottom: 24px; }
  .benefits p { font-size: 14px; line-height: 20px; }
  .wiring { align-items: stretch; flex-direction: column; gap: 16px; }
  .wiring h2 { flex: none; }
  .wiring .accent { display: inline; }
  .wiring p { display: block; }
  .wiringVisual { width: 100%; aspect-ratio: auto; gap: 16px; }
  .wiringVisual img { width: 100%; aspect-ratio: 342 / 214; object-fit: cover; border-radius: 12px; transform: none; }
  .wiringLabel { display: var(--dark-only, none); width: 100%; }
  .offer { display: none; }
}
</style>
