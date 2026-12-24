<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ui from '~/assets/css/dashboard.module.css'

defineProps<{ actor: string, message: string }>()
defineEmits<{ confirm: [], cancel: [] }>()
const dialog = ref<HTMLElement>()
onMounted(() => dialog.value?.focus({ preventScroll: true }))
</script>

<template>
  <section ref="dialog" :class="ui.stack" role="dialog" tabindex="-1" aria-labelledby="admin-confirm-title"
    aria-describedby="admin-confirm-action" @keydown.esc.prevent="$emit('cancel')">
    <div>
      <h2 id="admin-confirm-title" :class="ui.pageTitle">Confirmation d’action super admin</h2>
      <p :class="ui.subtitle">Vérifiez l’action sensible avant son inscription au journal d’audit.</p>
    </div>
    <p :class="$style.alert">Super admin — accès restreint · Action super admin — confirmation requise.</p>
    <div :class="$style.backdrop">
      <div :class="$style.dialog">
        <span :class="[ui.badge, $style.badge]">Super admin — accès restreint</span>
        <h3 :class="ui.title">Action super admin — confirmation requise.</h3>
        <p id="admin-confirm-action">{{ message }}</p>
        <p :class="ui.muted">Elle sera inscrite au journal d’audit au nom de {{ actor }}.</p>
        <div :class="[ui.actions, $style.buttons]">
          <button type="button" :class="ui.primary" data-admin-confirm @click="$emit('confirm')">Confirmer</button>
          <button type="button" :class="ui.secondary" @click="$emit('cancel')">Annuler</button>
        </div>
      </div>
    </div>
  </section>
</template>

<style module>
.backdrop { display:grid; justify-items:center; background:light-dark(#fff7ed,#292524); padding:64px; border-radius:20px; }
.dialog { display:grid; gap:18px; width:min(640px,100%); background:var(--saas-card); padding:36px; border-radius:20px; font-size:15px; }
.dialog .badge { color:var(--admin-label); background:var(--admin-soft); }
.alert { display:none; }
@media (max-width:800px) {
  .backdrop { display:contents; }
  .dialog { padding:16px; border:1px solid var(--saas-line); border-radius:16px; gap:12px; width:100%; }
  .dialog h3,.dialog .badge { display:none; }
  .alert { display:block; background:var(--admin-soft); color:var(--admin-label); padding:12px 14px; font-size:13px; font-weight:600; border-radius:14px; }
  .dialog p:first-of-type { font-weight:700; font-size:16px; }
  .dialog p:last-of-type { padding-top:12px; border-top:1px solid var(--dash-divider); }
  .dialog .buttons { display:grid; }
  .buttons button { min-height:46px; width:100%; }
  .buttons button:first-child { background:light-dark(#b45309,#d97706); }
}
</style>
