<script setup lang="ts">
// Pages légales éditables (SPEC-84) : le markdown publié par le
// propriétaire est interprété en HTML sanitisé (renderLegalMarkdown,
// même rendu que l'aperçu de l'éditeur) dans le thème visuel du site.
// Bandeau « brouillon à relire » tant que des placeholders subsistent.
import { computed } from 'vue'
import { legalHasPlaceholders } from '#shared/saas/legalPages'
import { renderLegalMarkdown } from '~/services/legalMarkdown'

const props = defineProps<{ title: string, subtitle: string, markdown: string, version?: number, publishedAt?: string | null }>()
const html = computed(() => renderLegalMarkdown(props.markdown))
const draft = computed(() => legalHasPlaceholders(props.markdown))
</script>
<template>
  <SaasShell public :title="title" :subtitle="subtitle">
    <div :class="$style.wrap">
      <p v-if="draft" :class="$style.draft" role="note">
        <strong>Brouillon à relire</strong> — ce texte n'est pas encore validé juridiquement.
        Les champs entre crochets doivent être complétés avant l'ouverture des ventes.
      </p>
      <!-- HTML sanitisé : HTML brut échappé, URL filtrées, DOMPurify navigateur. -->
      <article class="legal-article" v-html="html" />
      <p v-if="version" :class="$style.versionLine">
        Version {{ version }}<template v-if="publishedAt"> — en vigueur depuis le {{ new Date(publishedAt).toLocaleDateString('fr-FR') }}</template>
      </p>
      <nav :class="$style.legalNav" aria-label="Pages légales">
        <NuxtLink to="/mentions-legales">Mentions légales</NuxtLink>
        <NuxtLink to="/cgv">Conditions générales de vente et d'utilisation</NuxtLink>
        <NuxtLink to="/confidentialite">Confidentialité</NuxtLink>
        <NuxtLink to="/abonnements">Abonnements</NuxtLink>
      </nav>
    </div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 820px; margin: 32px auto 0; display: grid; gap: 18px; padding: 8px 4px 28px; }
.draft { border: 1px solid var(--saas-error); color: var(--saas-fg); border-radius: 12px; padding: 14px 16px; line-height: 1.55; }
.versionLine { color: var(--saas-muted); font-size: 13.5px; border-top: 1px solid var(--saas-input-line); padding-top: 14px; }
.legalNav { display: flex; flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1px solid var(--saas-input-line); }
.legalNav a { color: var(--saas-link); }
</style>
