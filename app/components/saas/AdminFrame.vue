<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { ROLE_LABELS, type AdminRole } from '#shared/saas/permissions'
import { voiceInitials } from '#shared/saas/voiceChannel'
import ui from '~/assets/css/dashboard.module.css'

interface Section {
  key: string
  label: string
  count?: number
  short?: string
  icon?: string
}
const props = defineProps<{
  groups: { label: string, items: Section[] }[]
  tab: string
  role?: AdminRole
  user?: { displayName: string, titleSuffix?: string | null }
}>()
const emit = defineEmits<{ navigate: [key: string, query?: string], logout: [] }>()
const description: Record<AdminRole, string> = {
  proprietaire: 'Accès total à la plateforme',
  super_admin: 'Administration de la plateforme',
  super_admin_readonly: 'Consultation en lecture seule',
  support: 'Assistance et modération',
  finance: 'Abonnements et paiements',
}
const expanded = ref(false)
const navigation = ref<HTMLElement>()
const query = ref('')
const searching = ref(false)
const searchable = computed(() => props.groups.some(g => g.items.some(i => i.key === 'users')))
const mobileSection = computed(() => {
  const sections: Record<string, string> = {
    admins: 'users', plans: 'subscriptions', promos: 'subscriptions', projects: 'support',
    settings: 'kpi', flags: 'kpi', audit: 'kpi',
  }
  const key = sections[props.tab] ?? props.tab
  const shortcuts = props.groups.flatMap(group => group.items).filter(item => item.icon)
  return shortcuts.some(item => item.key === key) ? key : shortcuts[0]?.key
})
function revealActive() {
  const nav = navigation.value
  const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!nav || !active) return
  if (expanded.value) active.focus()
  else nav.scrollLeft = 0
}
function toggle() {
  expanded.value = !expanded.value
  nextTick(() => {
    if (!expanded.value) document.querySelector<HTMLElement>('[aria-controls="admin-nav"]')?.focus()
    revealActive()
  })
}
function go(key: string, search = '') {
  expanded.value = false
  searching.value = false
  query.value = ''
  emit('navigate', key, search)
  nextTick(revealActive)
}
function leaveSearch(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) searching.value = false
}
onMounted(revealActive)
watch(() => [props.tab, props.groups], revealActive, { flush: 'post' })
</script>

<template>
  <div :class="$style.frame" @keydown.esc="expanded && toggle()">
    <div :class="$style.banner" data-admin-banner>
      <span>Super admin — accès restreint</span>
      <span>Back-office de la plateforme · aucun client n’a accès à cet espace</span>
      <strong>Toute action est journalisée</strong>
      <strong>Journalisé</strong>
    </div>
    <DashboardHeader admin :expanded="expanded" :name="user?.displayName" :title-suffix="user?.titleSuffix ?? null"
      :initials="voiceInitials(user?.displayName)" :email="role && description[role]"
      :plan="role === 'proprietaire' ? 'Super admin · Propriétaire' : role && ROLE_LABELS[role]"
      @logout="$emit('logout')" @toggle="toggle">
      <template #actions>
        <div v-if="searchable" role="search" :class="$style.search" @focusout="leaveSearch" @keydown.esc="searching = false">
          <input v-model="query" type="search" placeholder="Rechercher un utilisateur, un projet…"
            aria-label="Rechercher un utilisateur, un projet" @input="searching = true" @focus="searching = true"
            @keydown.enter.prevent="go('users', query.trim())" />
          <div v-if="searching && query.trim()" :class="$style.results">
            <button type="button" @click="go('users', query.trim())">Rechercher parmi les utilisateurs</button>
            <button type="button" @click="go('projects', query.trim())">Rechercher parmi les projets</button>
          </div>
        </div>
        <NuxtLink to="/" :class="[ui.secondary, $style.site]">Voir le site</NuxtLink>
      </template>
    </DashboardHeader>
    <div :class="[$style.layout, !groups.length && $style.empty]">
      <nav v-if="groups.length || expanded" id="admin-nav" ref="navigation" aria-label="Sections administration"
        :class="[$style.side, expanded && $style.expanded]">
        <div v-for="group in groups" :key="group.label" :class="$style.group">
          <h3>{{ group.label }}</h3>
          <button v-for="item in group.items" :key="item.key" type="button" :aria-label="item.label"
            :data-active="item.key === tab" :data-section="item.key === mobileSection" :aria-current="item.key === tab ? 'page' : undefined"
            :class="[$style.item, item.icon && $style.priority]" @click="go(item.key)">
            <span :class="$style.full">{{ item.label }}</span>
            <span v-if="item.count" :class="[ui.badge, $style.count]">{{ item.count }}</span>
            <span v-if="item.icon" aria-hidden="true" :class="$style.symbol">{{ item.icon }}</span>
            <span :class="$style.short">{{ item.short || item.label }}</span>
          </button>
        </div>
        <div :class="$style.links">
          <NuxtLink to="/editor/">Éditeur</NuxtLink>
          <NuxtLink to="/docs/">Documentation</NuxtLink>
          <button type="button" @click="$emit('logout')">Se déconnecter</button>
        </div>
      </nav>
      <main :class="[$style.content, ui.stack]"><slot /></main>
    </div>
  </div>
</template>

<style module>
.frame {
  --dash-header:light-dark(#fff,#292524);
  --admin-badge:light-dark(#fde68a,#451a03);
  --admin-label:light-dark(#92400e,#fbbf24);
  --admin-soft:light-dark(#fef3c7,#3a2a05);
  display:flex; flex-direction:column; flex:1;
}
.banner { display:flex; align-items:center; gap:16px; background:var(--admin-badge); color:var(--admin-label); padding:14px max(40px, (100% - 1360px) / 2); font-size:13px; font-weight:500; }
.banner span:first-child { padding:4px 10px; font-size:11px; font-weight:600; color:white; background:#d97706; border-radius:999px; }
.banner strong { margin-left:auto; }
.banner strong:last-child,.links button,.short,.symbol { display:none; }
.search { position:relative; flex:0 1 280px; min-width:140px; }
.search input { background:var(--saas-card); }
.results { position:absolute; z-index:4; inset:calc(100% + 6px) 0 auto; display:grid; border-radius:10px; border:1px solid var(--dash-border); background:var(--saas-card); }
.results button { padding:12px; text-align:left; }
.results button:hover { color:var(--saas-link); }
.site { flex:none; border-color:light-dark(#fed7aa,#57534e); }
.layout { display:grid; flex:1; grid-template-columns:264px minmax(0,1fr); margin:0 auto; width:100%; max-width:1440px; }
.layout.empty { grid-template-columns:minmax(0,1fr); }
.side,.group { display:grid; align-content:start; grid-template-columns:minmax(0,1fr); }
.side { background:light-dark(#fef3c7,#1c1005); padding:28px 20px; gap:22px; }
.group { gap:6px; }
.group h3 { font-weight:700; font-size:11px; text-transform:uppercase; color:light-dark(#b45309,#fbbf24); }
.item { display:flex; align-items:center; justify-content:space-between; gap:6px; text-align:left; padding:10px 14px; border-radius:10px; color:var(--saas-label); font-weight:500; }
.item:hover { background:var(--admin-badge); }
.item[aria-current] { background:#d97706; color:white; font-weight:600; }
.item .count { background:var(--admin-badge); color:var(--admin-label); }
.links { display:flex; gap:12px; flex-wrap:wrap; font-weight:600; font-size:13px; }
.links a,.links button { color:var(--admin-label); }
.content { padding:40px; }
@media (min-width:801px) and (max-width:1100px) {
  .layout { grid-template-columns:215px minmax(0,1fr); }
  .side { padding:24px 12px; }
  .content { padding:24px; }
  .banner { padding-inline:20px; }
}
@media (max-width:800px) {
  .frame { --dash-header:light-dark(#fff7ed,#292524); --admin-badge:light-dark(#fef3c7,#451a03); }
  .banner { background:light-dark(#fde68a,#451a03); }
  .banner span:nth-child(2),.banner strong:first-of-type,.search,.frame .site,.group h3,.side:not(.expanded) .links,
  .side:not(.expanded) .full,.side:not(.expanded) .count { display:none; }
  .banner { font-size:11px; padding:8px 16px; gap:4px; }
  .banner span:first-child { font-size:12px; background:none; color:inherit; font-weight:700; padding:0; }
  .banner span:first-child::before { content:'🔒 '; }
  .banner strong:last-child,.links button { display:block; }
  .layout { grid-template-columns:minmax(0,1fr); }
  .content { padding:16px; }
  .side { display:flex; position:fixed; z-index:20; bottom:0; inset-inline:0; padding:6px 0 calc(6px + env(safe-area-inset-bottom)); gap:0; overflow-x:auto; scrollbar-width:none; background:var(--dash-header); border-top:1px solid var(--dash-divider); }
  .group { display:contents; }
  .side:not(.expanded) .item { flex:0 0 25%; flex-direction:column; text-align:center; justify-content:center; padding:4px; gap:3px; height:56px; font-size:11px; }
  .priority { order:-1; }
  .side:not(.expanded) .short { display:block; }
  .side:not(.expanded) .symbol { font-size:18px; display:block; }
  .side:not(.expanded) .priority[data-section="true"] { background:var(--admin-badge); color:var(--admin-label); font-weight:700; }
  .expanded { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; padding:16px 12px calc(16px + env(safe-area-inset-bottom)); max-height:calc(100dvh - 96px); overflow:auto; box-shadow:0 -8px 32px #0002; }
  .expanded .item { padding:10px 8px; font-size:13px; order:0; min-height:44px; }
  .links { grid-column:1/-1; justify-content:space-around; padding:14px 0; }
}
</style>
