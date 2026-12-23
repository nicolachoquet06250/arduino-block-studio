<script setup lang="ts">
import { computed } from 'vue'
import { brandHeaderTitle, normalizeTitleSuffix } from '#shared/saas/titleSuffix'
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'

// Variante des pages publiques de la maquette. La taille et la typographie
// historiques sont conservées dans l'éditeur et les espaces connectés.
// Suffixe du titre (Classe & Pro / propriétaire, ex. « ICARE ») :
// ligne 1 « Arduino Block - ICARE », sans suffixe « Arduino Block »
// (aucun tiret). Prop `titleSuffix` fournie (dashboard SSR) =
// valeur imposée, y compris null ; prop absente = suffixe du compte
// connecté lu via la session (déconnecté : aucun suffixe).
const props = withDefaults(defineProps<{
  publicDesign?: boolean
  dashboard?: boolean
  section?: 'Studio' | 'Doc'
  titleSuffix?: string | null
}>(), { section: 'Studio', titleSuffix: undefined })

const sessionSuffix = useBrandTitleSuffix()
const suffix = computed(() =>
  props.titleSuffix !== undefined ? normalizeTitleSuffix(props.titleSuffix) : sessionSuffix.value)
const ariaLabel = computed(() => brandHeaderTitle(suffix.value, props.section))
</script>

<template>
  <span :class="[$style.brandLogo, publicDesign && $style.publicBrand, dashboard && $style.dashboard]" data-brand-mark :aria-label="ariaLabel">
    <picture v-if="dashboard" :class="$style.fullLogo">
      <source media="(max-width:800px)" srcset="/figma-public/pictogramme.png" />
      <img src="/figma-dashboard/logo.png" :class="$style.brandIcon" data-brand-logo width="52" height="45" alt="" />
    </picture>
    <img v-else :src="publicDesign ? '/figma-public/pictogramme.png' : '/brand/pictogramme.webp'" :class="$style.brandIcon" data-brand-logo width="44" height="44" alt="" aria-hidden="true" />
    <slot>
      <span :class="$style.brandWordmark">
        <span :class="$style.brandWordmarkTitle" data-brand-title>{{ publicDesign ? 'Arduino' : 'Arduino ' }}<span :class="$style.brandAccent">Block</span><template v-if="suffix"> - {{ suffix }}</template></span>
        <span :class="$style.brandWordmarkSection" data-brand-section>{{ section }}</span>
      </span>
    </slot>
  </span>
</template>

<style module>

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
.brandAccent { color: var(--brand-accent, var(--color-brand-400, #0f766e)); }

@media (max-width: 800px) {
  .brandLogo { gap: 6px; }
  .brandIcon { width: 36px; height: 36px; }
  .brandWordmarkTitle,
  .brandWordmarkSection { font-size: 14px; max-width: 52vw; }
}

.publicBrand { gap: 12px; }
.dashboard { gap: 24px; }
.fullLogo { display: block; flex: none; }
.fullLogo .brandIcon { width:52px; height:45px; object-fit:cover; border-radius:8px; }
@media (max-width:800px) {
  .dashboard { gap:8px; }
  .fullLogo .brandIcon { width:28px; height:28px; border-radius:6px; }
}
.publicBrand .brandIcon { width: 44px; height: 44px; object-fit: cover; border-radius: 8px; }
.publicBrand .brandWordmark { line-height: 24px; gap: 0; }
.publicBrand .brandWordmarkTitle, .publicBrand .brandWordmarkSection {
  font-size: 17px;
  /* Une limite indépendante du parent empêche le suffixe de réserver
     sa largeur complète avant que le navigateur n’applique l’ellipse. */
  max-width: min(22vw, 360px);
  letter-spacing: normal;
}
@media (max-width: 800px) {
  .publicBrand .brandWordmarkTitle, .publicBrand .brandWordmarkSection { max-width: 100%; }
}
</style>
