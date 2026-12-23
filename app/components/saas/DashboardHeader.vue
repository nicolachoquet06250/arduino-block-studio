<script setup lang="ts">
import ui from '~/assets/css/dashboard.module.css'
import { brandHeaderLine } from '#shared/saas/titleSuffix'

defineProps<{
  name?: string
  initials: string
  email?: string
  plan?: string
  titleSuffix?: string | null
  expanded: boolean
  admin?: boolean
}>()
defineEmits<{ toggle: [], logout: [] }>()
</script>

<template>
  <header :class="[$style.header, admin && $style.admin]">
    <NuxtLink to="/" :class="$style.home" aria-label="ArduinoBlock Studio — Accueil">
      <BrandMark dashboard :title-suffix="titleSuffix">
        <span :class="$style.label">
          <span :class="$style.wordmark">
            <span data-brand-title :title="brandHeaderLine(titleSuffix)">Arduino <span :class="$style.accent">Block</span>{{ titleSuffix ? ' - ' + titleSuffix : '' }}</span>
            <span data-brand-section>Studio</span>
          </span>
          <span role="heading" aria-level="1" :class="$style.subtitle">{{ admin ? 'Administration de la plateforme' : 'Mon espace client' }}</span>
        </span>
      </BrandMark>
    </NuxtLink>
    <slot name="actions">
      <NuxtLink to="/editor/" :class="[ui.primary,$style.editor]">Ouvrir l’éditeur →</NuxtLink>
    </slot>
    <NuxtLink to="/dashboard/profil" :class="$style.user" :aria-label="'Mon profil · ' + (name || 'Compte')" title="Mon profil">
      <span :class="$style.avatar">{{ initials }}</span>
      <span :class="$style.identity">
        <span :class="$style.line">
          <strong>{{ name }}</strong>
          <span v-if="plan" :class="$style.plan">{{ plan }}</span>
        </span>
        <span :class="ui.muted">{{ email }}</span>
      </span>
    </NuxtLink>
    <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="$emit('logout')">
      <i class="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
    </button>
    <button type="button" :aria-controls="admin ? 'admin-nav' : 'dashboard-nav'" :aria-expanded="expanded" :class="$style.toggle"
      :aria-label="expanded ? 'Fermer le menu' : 'Ouvrir le menu'" @click="$emit('toggle')"
      @keydown.esc="expanded && $emit('toggle')">{{ expanded ? '×' : '☰' }}</button>
  </header>
</template>

<style module>
.header { display:flex; align-items:center; min-height:136px; gap:24px; padding:18px max(40px, (100% - 1360px) / 2); background:var(--dash-header); }
.home,.user { color:inherit; min-width:0; text-decoration:none; }
.home { margin-right:auto; }
.label { min-width:0; display:grid; }
.wordmark { display:flex; align-items:baseline; gap:5px; font-size:18px; font-weight:800; white-space:nowrap; min-width:0; }
.wordmark span:first-child,.identity strong,.identity > span:last-child { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.accent { color:light-dark(#00a39c,#2dd4bf); }
.subtitle { font-size:12px; color:var(--saas-muted); }
.editor { flex:none; }
.user,.line { display:flex; align-items:center; gap:12px; }
.user { max-width:min(36vw,410px); }
.avatar { display:grid; place-items:center; background:var(--dash-accent); color:var(--dash-on-accent); font-size:15px; font-weight:700; width:42px; border-radius:999px; flex:none; }
.identity { min-width:0; display:grid; gap:2px; grid-template-columns:minmax(0,1fr); }
.line { gap:8px; }
.line strong { font-weight:600; }
.plan { flex:none; padding:4px 10px; font-weight:600; font-size:11px; border-radius:999px; background:light-dark(#ccfbf1,#134e4a); color:light-dark(#0f766e,#5eead4); }
.logout,.toggle { color:var(--saas-label); display:grid; place-items:center; width:32px; height:36px; border-radius:8px; flex:none; }
.logout { margin-left:-14px; }
.toggle { display:none; }
.logout:hover,.toggle:hover,.user:hover .avatar { background:var(--dash-soft); color:var(--saas-link); }
.admin .avatar { aspect-ratio:1; background:#d97706; color:white; }
.admin .plan { background:var(--admin-badge); color:var(--admin-label); }
.admin .accent { color:light-dark(#0d9488,#2dd4bf); }
@media (min-width:801px) and (max-width:1150px) {
  .admin .plan { display:none; }
}
@media (max-width: 1000px) {
  .header { padding-inline:20px; gap:16px; }
  .user { max-width:32vw; }
}
@media (max-width: 800px) {
  .header { padding:12px 16px; min-height:53px; gap:10px; border-bottom:1px solid var(--dash-divider); }
  .toggle { display:grid; font-size:20px; font-weight:700; height:28px; width:28px; }
  .identity,.header .editor,.logout { display:none; }
  .avatar { width:34px; min-height:20px; font-size:11px; color:var(--saas-link); background:var(--dash-soft); }
  .admin .avatar { background:var(--admin-badge); color:var(--admin-label); }
  .admin .accent { color:light-dark(#b45309,#fbbf24); }
  .wordmark { font-size:15px; gap:4px; }
  .subtitle { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
}
</style>
