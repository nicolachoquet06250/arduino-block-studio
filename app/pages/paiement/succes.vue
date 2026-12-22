<script setup lang="ts">
useSeoMeta({ title: 'Paiement confirmé — ArduinoBlock Studio', robots: 'noindex' })
</script>
<template>
  <SaasShell public title="Paiement confirmé" subtitle="Merci ! Votre abonnement est en cours d'activation.">
    <SaasCard :class="$style.receipt" title="Et maintenant ?">
      <p>Stripe a confirmé votre paiement. Votre plan est mis à jour dès réception du webhook Stripe, et votre facture légale Abby arrive par email puis dans votre espace, onglet Factures.</p>
      <p><NuxtLink to="/dashboard/vue-ensemble">Retourner à mon espace</NuxtLink> · <NuxtLink to="/editor/">Ouvrir l'éditeur</NuxtLink></p>
    </SaasCard>
  </SaasShell>
</template>
<style module>
.receipt a { color: var(--saas-link); }
.receipt p { margin-bottom: 14px; line-height: 1.6; }
</style>
