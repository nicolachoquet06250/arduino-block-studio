<script setup lang="ts">
useSeoMeta({ title: 'Paiement annulé — ArduinoBlock Studio', robots: 'noindex' })
</script>
<template>
  <SaasShell public title="Paiement annulé" subtitle="Aucun prélèvement n'a été effectué.">
    <SaasCard :class="$style.payment" title="Votre plan est inchangé">
      <p>Vous pouvez réessayer quand vous voulez depuis votre espace, onglet Mon abonnement. L'éditeur reste gratuit et complet.</p>
      <p><NuxtLink to="/dashboard/vue-ensemble">Retourner à mon espace</NuxtLink> · <NuxtLink to="/editor/">Ouvrir l'éditeur</NuxtLink></p>
    </SaasCard>
  </SaasShell>
</template>
<style module>
.payment a { color: var(--saas-link); }
.payment p { margin-bottom: 14px; line-height: 1.6; }
</style>
