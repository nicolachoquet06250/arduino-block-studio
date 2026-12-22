<script setup lang="ts">
// Footer unique du produit : celui de l'éditeur, réutilisé à l'identique
// sur la home (avec le lien Documentation en plus, demande Nicolas
// 2026-12-17). Quand Documentation est présent, Mentions légales,
// CGV / CGU et Confidentialité sont placés du même côté qu'elle, à
// droite (demande Nicolas 2026-12-18) ; sans Documentation (éditeur),
// la ligne reste inchangée. Le groupe légal + Documentation est un
// conteneur flex aligné à droite : en mobile, les liens qui
// retournent à la ligne restent à droite, jamais ramenés à gauche
// (demande Nicolas 2026-12-19, capture à l'appui).
import { computed } from 'vue'
import { brandFooterTitle, normalizeTitleSuffix } from '#shared/saas/titleSuffix'
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
// Suffixe du titre (SPEC-91) : « Arduino Block ICARE Studio » avec
// suffixe (Classe & Pro / propriétaire), « Arduino Block Studio »
// sans. Prop fournie (dashboard SSR) = valeur imposée ; sinon
// suffixe du compte connecté, aucun pour un visiteur déconnecté.
const props = withDefaults(defineProps<{ documentation?: boolean, titleSuffix?: string | null }>(),
  { documentation: false, titleSuffix: undefined })
const sessionSuffix = useBrandTitleSuffix()
const footerTitle = computed(() => brandFooterTitle(
  props.titleSuffix !== undefined ? normalizeTitleSuffix(props.titleSuffix) : sessionSuffix.value))
const copyrightYear = new Date().getFullYear()
</script>

<template>
  <footer :class="$style.footer">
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
      <span :class="[$style.footerLegalGroup, documentation && $style.footerLegalGroupRight]">
        <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
        <NuxtLink to="/cgv">CGV / CGU</NuxtLink>
        <NuxtLink to="/confidentialite">Confidentialité</NuxtLink>
        <NuxtLink v-if="documentation" to="/docs/">
          <i class="fa-solid fa-book" aria-hidden="true" />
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
  border:none;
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
.footer{background:var(--abs-surface);color:var(--abs-muted);border-top:1px solid var(--abs-line)}.footer a{color:var(--abs-text)}
.shell{background:#eef4f6;border-top:1px solid #d7e3e8;padding:28px 12px;gap:18px;font-size:15px}@media(max-width:760px){.shell{padding:24px 12px}}</style>
