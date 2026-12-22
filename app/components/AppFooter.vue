<script setup lang="ts">
// Contenu partagé par l'éditeur, les pages publiques et les espaces
// connectés. La page d’accueil, la documentation et les espaces client et admin utilisent la présentation étendue.
import { computed } from 'vue'
import { brandFooterTitle, normalizeTitleSuffix } from '#shared/saas/titleSuffix'
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
// Suffixe du titre (SPEC-91) : « Arduino Block ICARE Studio » avec
// suffixe (Classe & Pro / propriétaire), « Arduino Block Studio »
// sans. Prop fournie (dashboard SSR) = valeur imposée ; sinon
// suffixe du compte connecté, aucun pour un visiteur déconnecté.
const props = withDefaults(defineProps<{ documentation?: boolean, home?: boolean, titleSuffix?: string | null }>(),
  { documentation: false, titleSuffix: undefined })
const sessionSuffix = useBrandTitleSuffix()
const footerTitle = computed(() => brandFooterTitle(
  props.titleSuffix !== undefined ? normalizeTitleSuffix(props.titleSuffix) : sessionSuffix.value))
const copyrightYear = new Date().getFullYear()
</script>

<template>
  <footer :class="[$style.footer, home && $style.home]">
    <div :class="$style.footerCredits">
      <span>By Nicolas Choquet<span :class="$style.footerSeparator"> | </span><a :class="$style.footerSecondLine" href="https://nicovers06.fr">nicovers06.fr</a></span>
      <span :class="$style.footerCopyright">© {{ copyrightYear }}<span :class="$style.footerSeparator"> - </span><span :class="$style.footerSecondLine" data-footer-title>{{ footerTitle }}</span></span>
    </div>
    <nav :class="$style.footerLinks" aria-label="Liens de Nicolas Choquet et du projet">
      <a href="https://www.linkedin.com/in/nicolas-choquet-23323993" aria-label="Nicolas Choquet sur LinkedIn">
        <i class="fa-brands fa-linkedin" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250/arduino-block-studio" aria-label="Dépôt GitHub du projet">
        <i class="fa-brands fa-github" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250" aria-label="Profil GitHub de nicolachoquet06250">
        <i class="fa-brands fa-github" aria-hidden="true" />
        <span>nicolachoquet06250</span>
      </a>
      <span :class="[$style.footerLegalGroup, documentation && !home && $style.footerLegalGroupRight]">
        <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
        <NuxtLink to="/cgv">CGV / CGU</NuxtLink>
        <NuxtLink to="/confidentialite">Confidentialité</NuxtLink>
        <NuxtLink v-if="documentation" to="/docs/">
          <svg v-if="home" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 18c0-2-1.6-3-3.5-3H1.7V2h4.8C8.4 2 10 3 10 5m0 13c0-2 1.6-3 3.5-3h4.8V2h-4.8C11.6 2 10 3 10 5v13Z" />
          </svg>
          <i v-else class="fa-solid fa-book" aria-hidden="true" />
          <span>Documentation</span>
        </NuxtLink>
      </span>
    </nav>
  </footer>
</template>

<style module>
.footer {
  flex: none;
  padding: 6px 12px;
  border-top: 1px solid var(--color-slate-800);
  background-color: var(--color-slate-900);
  color: var(--color-slate-300);
  font-size: var(--text-xs);
}
.footerCredits {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 16px;
}
.footerCopyright { margin-left: auto; text-align: right; }
.footerLinks { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px; margin-top: 2px; }
.footerLinks a { display: inline-flex; align-items: center; gap: 5px; min-height: 24px; min-width: 24px; }
.footerLinks i { font-size: 16px; }
/* Pages compactes avec documentation : garder le groupe aligné à
   droite même quand il passe sur plusieurs lignes (E2E-SAAS-33). */
.footerLegalGroup { display: contents; }
.footerLegalGroupRight {
  display: flex;
  flex: 1 1 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}
.footer a { color: var(--color-brand-400); }
.footer a:hover { text-decoration: underline; }
.footer a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

@media (max-width: 480px) {
  .footer { font-size: 11px; }
  .footerCredits { flex-wrap: nowrap; gap: 16px; }
  .footerSeparator { display: none; }
  .footerSecondLine { display: block; }
}
.footer{background:var(--abs-surface);color:var(--abs-muted);border-top:1px solid var(--abs-line)}.footer a{color:var(--abs-text)}

.home {
  padding: 24px max(4.4444%, (100% - 1312px) / 2) 26px;
  background: light-dark(#eef4f6, var(--abs-night));
  color: light-dark(#334155, var(--abs-text));
  font-size: .9375rem;
  line-height: 24px;
}
.home .footerCredits { gap: 8px; flex-wrap: wrap; }
.home .footerCopyright { margin: 0; text-align: start; overflow-wrap: anywhere; }
.home .footerSeparator, .home .footerSecondLine { display: inline; }
.home .footerLinks { margin-block-start: 14px; }
.home .footerLinks a { gap: 8px; }
.home .footerLinks > a { text-decoration: none; }
.home .footerLinks > a span { text-decoration: underline; }
.home .footerLinks i { font-size: 20px; }
.home .footerLinks > a:first-child i { font-size: 22px; }
.home .footerLegalGroup { display: flex; flex-wrap: wrap; gap: 4px 28px; }
.home a { color: light-dark(var(--abs-brand), var(--abs-teal)); text-underline-offset: .2em; }
.home a:hover { color: var(--abs-accent-soft); }
@media (max-width: 800px) {
  .home { padding: 20px 24px; font-size: .875rem; line-height: 22px; }
  .home .footerCredits { flex-direction: column; gap: 9px; }
  .home .footerLinks { margin-block-start: 8px; row-gap: 10px; }
  .home .footerLegalGroup { flex-basis: 100%; gap: 4px 18px; }
}
</style>
