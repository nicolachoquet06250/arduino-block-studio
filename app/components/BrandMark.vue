<script setup lang="ts">
import { computed } from 'vue'
import { brandHeaderTitle, normalizeTitleSuffix } from '#shared/saas/titleSuffix'
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'

// Marque unique du produit (SPEC-91, demande Nicolas 2026-12-20 :
// « la même taille de logo et de titre sur toutes les pages »).
// Utilisée par TOUS les headers : home / abonnements / pages
// publiques (LandingHeader), dashboard / admin (SaasShell), éditeur
// (AppHeader, section « Studio ») et documentation (section
// « Doc »). Dimensions fixes, identiques partout à largeur d'écran
// égale : logo 44×44 px et titre 17 px en desktop, 36×36 px et
// 14 px en mobile (≤ 800 px). Le texte reste visible en très petit
// écran (ellipsis si le suffixe est long), il ne disparaît plus.
//
// Suffixe du titre (Classe & Pro / propriétaire, ex. « ICARE ») :
// ligne 1 « Arduino Block - ICARE », sans suffixe « Arduino Block »
// (aucun tiret). Prop `titleSuffix` fournie (dashboard SSR) =
// valeur imposée, y compris null ; prop absente = suffixe du compte
// connecté lu via la session (déconnecté : aucun suffixe).
const props = withDefaults(defineProps<{
  section?: 'Studio' | 'Doc'
  context?: string
  titleSuffix?: string | null
}>(), { section: 'Studio', titleSuffix: undefined })

const sessionSuffix = useBrandTitleSuffix()
const suffix = computed(() =>
  props.titleSuffix !== undefined ? normalizeTitleSuffix(props.titleSuffix) : sessionSuffix.value)
const ariaLabel = computed(() => brandHeaderTitle(suffix.value, props.section))
</script>

<template>
  <span :class="[$style.brandLogo, context && $style.withContext, section === 'Doc' && $style.doc]" data-brand-mark :aria-label="ariaLabel">
    <img src="/brand/pictogramme.webp" :class="$style.brandIcon" data-brand-logo width="44" height="44" alt="" aria-hidden="true" />
    <span :class="$style.brandWordmark">
      <span :class="$style.brandWordmarkTitle" data-brand-title>Arduino <span :class="$style.brandAccent">Block</span><template v-if="suffix"> - {{ suffix }}</template></span>
      <span :class="$style.brandWordmarkSection" data-brand-section>{{ section }}</span>
      <span v-if="context" :class="$style.context">{{ context }}</span>
    </span>
  </span>
</template>

<style module>
/* Géométrie unique (SPEC-91) : ne pas redéfinir ces tailles dans les
   headers parents, sinon les pages divergent à nouveau. La couleur
   du texte hérite du header (clair/sombre), l'accent suit
   --brand-accent quand le parent le pose. */
.brandLogo {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.brandIcon {
  display: block;
  width: 44px;
  height: 44px;
  object-fit: contain;
  flex-shrink: 0;
}
.brandWordmark {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  line-height: 1.08;
  min-width: 0;
}
.brandWordmarkTitle,
.brandWordmarkSection {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.035em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: min(46vw, 360px);
}
.brandAccent { color: var(--brand-accent, var(--color-brand-400, var(--abs-accent))); }

.withContext { gap: 24px; }
.withContext.doc { gap: 12px; }
.withContext .brandWordmark { display: flex; flex-flow: row wrap; gap: 2px 4px; }
.withContext .brandWordmarkTitle { max-width: 100%; }
.withContext .brandWordmarkTitle, .withContext .brandWordmarkSection { letter-spacing: normal; }
.context { flex-basis: 100%; color: var(--abs-muted); font: 400 12px/1.4 var(--abs-font); }
@media (max-width: 760px) {
  .context { display: none; }
  .withContext { gap: 6px; }
}
@media (max-width: 800px) {
  .brandLogo { gap: 6px; }
  .brandIcon { width: 36px; height: 36px; }
  .brandWordmarkTitle,
  .brandWordmarkSection { font-size: 14px; max-width: 52vw; }
}
@media (max-width: 850px) {
  .withContext.doc { gap: 6px; }
  .doc .context { display:block; font-size:11px; }
}
@media (max-width: 375px) {
  .doc .context { display:none; }
  .withContext .brandWordmark { flex-direction:column; }
}
</style>
