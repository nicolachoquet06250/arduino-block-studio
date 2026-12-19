<script setup lang="ts">
// Page distincte de chaque onglet du dashboard (SPEC-89) :
// /dashboard/vue-ensemble, /dashboard/projets, /dashboard/classe,
// /dashboard/projets-classe, /dashboard/profil, /dashboard/abonnement,
// /dashboard/factures, /dashboard/securite, /dashboard/preferences,
// /dashboard/aide. Le contenu de l’onglet est rendu par la page
// parente (app/pages/dashboard.vue), qui lit le segment d’URL : le
// rafraîchissement retombe sur le même onglet et l’historique du
// navigateur traverse les onglets visités. Slug inconnu : la parente
// remplace l’URL par /dashboard/vue-ensemble.
</script>
<template>
  <span hidden aria-hidden="true" data-dashboard-tab-page />
</template>
