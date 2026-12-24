<script setup lang="ts">
import ui from '~/assets/css/dashboard.module.css'

useSeoMeta({ title: 'Vérification de l’abonnement — ArduinoBlock Studio', robots: 'noindex' })
const route = useRoute()
const result = ref<{ plan: string, period: string, trial: boolean, invoice: string, free?: boolean, grossCents?: number, discountLabel?: string }>()
const pending = ref(true)
const title = computed(() => pending.value ? 'Vérification de l’abonnement' : !result.value ? 'Activation à vérifier'
  : result.value.invoice === 'simulation' ? 'Paiement confirmé' : result.value.trial ? 'Essai activé' : 'Abonnement activé')

async function verify() {
  pending.value = true
  try {
    const sessionId = route.query.session_id
    if (!sessionId && route.query.dev !== '1') return
    result.value = await $fetch('/api/me/billing/sync', { method: 'POST', body: { sessionId: sessionId ?? undefined } })
    clearNuxtData('dashboard-initial')
  } catch {
    result.value = undefined
  } finally { pending.value = false }
}
onMounted(verify)
</script>
<template>
  <SaasShell public :title="title">
    <SaasCard :class="$style.payment" title="Mon abonnement">
      <div role="status">
        <p v-if="pending">Nous vérifions votre abonnement auprès de Stripe…</p>
        <template v-else-if="result">
          <p>Votre plan <strong>{{ result.plan }} ({{ result.period }})</strong> est actif{{ result.trial ? ' en période d’essai' : '' }}.</p>
          <p v-if="result.free">
            <template v-if="result.discountLabel && result.grossCents">Tarif TTC {{ (result.grossCents / 100).toFixed(2).replace('.', ',') }} € · {{ result.discountLabel }} 100 % · </template>
            Net à payer 0,00 €. Aucun montant encaissé.
          </p>
          <p v-if="result.invoice === 'issued'">Votre facture est disponible dans <NuxtLink to="/dashboard/factures">Mes factures</NuxtLink>.</p>
          <p v-else-if="result.invoice === 'retry'">La génération de votre facture Abby a échoué. Une nouvelle tentative est prévue.</p>
          <p v-else-if="result.invoice === 'pending'">La facturation est en attente de confirmation.</p>
        </template>
        <template v-else>
          <p>Nous n’avons pas pu confirmer votre abonnement. Ne payez pas à nouveau. Connectez-vous avec le compte utilisé lors de la souscription, puis réessayez.</p>
          <p><button :class="ui.primary" @click="verify">Réessayer</button> · <NuxtLink to="/dashboard/abonnement">Mon abonnement</NuxtLink></p>
        </template>
      </div>
      <p><NuxtLink to="/dashboard/vue-ensemble">Retourner à mon espace</NuxtLink> · <NuxtLink to="/editor/">Ouvrir l'éditeur</NuxtLink></p>
    </SaasCard>
  </SaasShell>
</template>
<style module>
.payment a { color: var(--saas-link); }
.payment p { margin-bottom: 14px; line-height: 1.6; }
</style>
