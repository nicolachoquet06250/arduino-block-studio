<script setup lang="ts">
// Pages légales (SPEC-80) : brouillons à relire/valider par Nicolas avant
// ouverture des ventes. Aucune donnée d'identité inventée : les champs
// manquants sont des placeholders explicites [À COMPLÉTER : …].
defineProps<{ title: string, subtitle: string }>()
</script>
<template>
  <SaasShell public :title="title" :subtitle="subtitle">
    <div :class="$style.wrap">
      <p :class="$style.draft" role="note">
        <strong>Brouillon à relire</strong> — ce texte n'est pas encore validé juridiquement.
        Les champs entre crochets doivent être complétés avant l'ouverture des ventes.
      </p>
      <article :class="$style.article">
        <slot />
      </article>
      <nav :class="$style.legalNav" aria-label="Pages légales">
        <a href="/mentions-legales">Mentions légales</a>
        <a href="/cgv">Conditions générales de vente et d'utilisation</a>
        <a href="/confidentialite">Confidentialité</a>
        <a href="/abonnements">Abonnements</a>
      </nav>
    </div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 820px; margin: 32px auto 0; display: grid; gap: 18px; background: var(--saas-card); border: 1px solid var(--saas-line); border-radius: 16px; padding: 28px; }
.draft { border: 1px solid var(--saas-error); color: var(--saas-fg); border-radius: 12px; padding: 14px 16px; line-height: 1.55; }
.article { display: grid; gap: 14px; line-height: 1.65; color: var(--saas-fg); }
.article h2 { font-size: 1.15rem; margin-top: 14px; }
.article p, .article li { color: var(--saas-muted, var(--saas-fg)); }
.article ul { padding-left: 20px; display: grid; gap: 6px; }
.article a { color: var(--saas-link); text-decoration: underline; }
.legalNav { display: flex; flex-wrap: wrap; gap: 16px; padding-top: 14px; border-top: 1px solid var(--saas-input-line); }
.legalNav a { color: var(--saas-link); }
</style>
