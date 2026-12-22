<script setup lang="ts">
// Le contenu est commun à l'éditeur et aux pages publiques.
import { computed } from 'vue'
import { brandFooterTitle, normalizeTitleSuffix } from '#shared/saas/titleSuffix'
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
// Suffixe du titre (SPEC-91) : « Arduino Block ICARE Studio » avec
// suffixe (Classe & Pro / propriétaire), « Arduino Block Studio »
// sans. Prop fournie (dashboard SSR) = valeur imposée ; sinon
// suffixe du compte connecté, aucun pour un visiteur déconnecté.
const props = withDefaults(defineProps<{ documentation?: boolean, publicDesign?: boolean, titleSuffix?: string | null }>(),
  { documentation: false, titleSuffix: undefined })
const sessionSuffix = useBrandTitleSuffix()
const footerTitle = computed(() => brandFooterTitle(
  props.titleSuffix !== undefined ? normalizeTitleSuffix(props.titleSuffix) : sessionSuffix.value))
const copyrightYear = new Date().getFullYear()
</script>

<template>
  <footer :class="[$style.footer, publicDesign && $style.publicFooter]">
    <div :class="$style.footerCredits">
      <span>By Nicolas Choquet<span :class="$style.footerSeparator"> | </span><a :class="$style.footerSecondLine" href="https://nicovers06.fr">nicovers06.fr</a></span>
      <span :class="$style.footerCopyright">© {{ copyrightYear }}<span :class="$style.footerSeparator"> - </span><span :class="$style.footerSecondLine" data-footer-title>{{ footerTitle }}</span></span>
    </div>
    <nav :class="$style.footerLinks" aria-label="Liens de Nicolas Choquet et du projet">
      <a href="https://www.linkedin.com/in/nicolas-choquet-23323993" aria-label="Nicolas Choquet sur LinkedIn">
        <img v-if="publicDesign" src="/figma-public/linkedin.svg" alt="" width="20" height="20" />
        <i v-else class="fa-brands fa-linkedin" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250/arduino-block-studio" aria-label="Dépôt GitHub du projet">
        <img v-if="publicDesign" src="/figma-public/github.svg" alt="" width="20" height="20" />
        <i v-else class="fa-brands fa-github" aria-hidden="true" />
      </a>
      <a href="https://github.com/nicolachoquet06250" aria-label="Profil GitHub de nicolachoquet06250">
        <img v-if="publicDesign" src="/figma-public/github.svg" alt="" width="20" height="20" />
        <i v-else class="fa-brands fa-github" aria-hidden="true" />
        <span>nicolachoquet06250</span>
      </a>
      <span :class="[$style.footerLegalGroup, documentation && $style.footerLegalGroupRight]">
        <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
        <NuxtLink to="/cgv">CGV / CGU</NuxtLink>
        <NuxtLink to="/confidentialite">Confidentialité</NuxtLink>
        <NuxtLink v-if="documentation" to="/docs/">
          <img v-if="publicDesign" src="/figma-public/documentation.svg" alt="" width="20" height="20" />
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
/* Demandes Nicolas 2026-12-18 et 2026-12-19 : Mentions légales,
   CGV / CGU et Confidentialité du côté du lien Documentation, à
   droite sur la 2e ligne (home / abonnements / dashboard), et le
   groupe reste aligné à droite même quand il retourne à la ligne
   en mobile : chaque ligne wrappée est collée au bord droit, le
   retour à la ligne ne ramène jamais les liens à gauche. Le groupe
   occupe l'espace restant à droite des liens sociaux et aligne ses
   propres lignes à droite (justify-content: flex-end) ; flex-basis
   0 le garde sur la ligne des liens sociaux au lieu de le renvoyer
   entier à la ligne suivante. Sans
   Documentation (éditeur), display: contents laisse les liens
   participer directement à la ligne, inchangée. */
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

.publicFooter {
  padding: 28px max(4.4444vw, (100% - 1312px) / 2);
  background: var(--band);
  color: var(--text);
  border-color: light-dark(#d7e3e8, var(--divider));
  font-size: 15px;
  line-height: 18px;
}
.publicFooter a { color: var(--cta); text-decoration: underline; text-underline-offset: 2px; }
.publicFooter a:hover { color: var(--fg); }
.publicFooter .footerCredits { gap: 6px; flex-wrap: wrap; }
.publicFooter .footerCopyright { margin-left: 0; text-align: left; overflow-wrap: anywhere; }
.publicFooter .footerLinks { gap: 16px; margin-top: 18px; align-items: center; }
.publicFooter .footerLinks a { gap: 8px; min-height: auto; min-width: auto; }
.publicFooter .footerLegalGroup { flex: 0 1 auto; gap: 28px; justify-content: flex-start; align-items: center; }
@media (max-width: 800px) {
  .publicFooter { padding: 22px 24px; font-size: 14px; line-height: 17px; }
  .publicFooter .footerCredits { flex-direction: column; gap: 14px; }
  .publicFooter .footerSeparator, .publicFooter .footerSecondLine { display: inline; }
  .publicFooter .footerLinks { gap: 14px 16px; margin-top: 14px; }
  .publicFooter .footerLegalGroup { flex-basis: 100%; gap: 10px 18px; }
}
</style>
