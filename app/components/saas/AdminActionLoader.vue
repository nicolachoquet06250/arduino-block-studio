<script setup lang="ts">
// Loader plein écran des actions d'administration (SPEC-88, demande
// Nicolas 2026-12-19 : « Lorsque j'effectue une action comme ajouter
// un role a un utilisateur, affiche un loader sur toute la page »).
// Overlay fixe couvrant tout le viewport : il bloque les interactions
// (pointeur) pendant l'opération, affiche un spinner dans le thème
// produit (fond nuit bleuté, accent teal/menthe du shell SaaS) et le
// libellé de l'action en cours. Le parent pose `aria-busy` sur la zone
// d'administration et `inert` pendant l'action ; l'overlay lui-même est
// annoncé en `role="status"` (aria-live poli).
defineProps<{ label: string }>()
</script>
<template>
  <div v-if="label" :class="$style.overlay" role="status" aria-live="polite" data-admin-loader>
    <div :class="$style.spinner" aria-hidden="true" />
    <p :class="$style.label">{{ label }}</p>
    <p :class="$style.hint">Merci de patienter, ne fermez pas cette page.</p>
  </div>
</template>
<style module>
.overlay {
  position: fixed; inset: 0; z-index: 1000;
  display: grid; place-content: center; justify-items: center; gap: 18px;
  background: rgba(2, 6, 23, .72); backdrop-filter: blur(3px);
  cursor: progress; text-align: center; padding: 24px;
}
.spinner {
  width: 64px; height: 64px; border-radius: 50%;
  border: 6px solid rgba(94, 234, 212, .22);
  border-top-color: var(--abs-brand); border-right-color: var(--abs-accent-soft);
  animation: admin-loader-spin .8s linear infinite;
}
.label { color: var(--abs-text); font-size: 20px; font-weight: 800; letter-spacing: -.01em; margin: 0; }
.hint { color: var(--abs-muted); font-size: 14.5px; margin: 0; }
@keyframes admin-loader-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation-duration: 2.4s; }
}
</style>
