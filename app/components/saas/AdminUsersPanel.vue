<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed, ref, watch } from 'vue'
import { filterModerationUsers, moderationRefusal, type ModerationUser } from '#shared/saas/moderation'
import { canAdminWrite, ROLE_LABELS, type AdminRole } from '#shared/saas/permissions'
import { planByCode } from '#shared/saas/plans'
import { voiceInitials } from '#shared/saas/voiceChannel'
import ui from '~/assets/css/dashboard.module.css'

const props = defineProps<{
  users: ModerationUser[]
  session: { user: { id: number }, adminRole: AdminRole }
  query: string
}>()
defineEmits<{ moderate: [email: string] }>()
const search = ref(props.query)
const expanded = ref<number>()
watch(() => props.query, value => { search.value = value })
watch(search, () => { expanded.value = undefined })
const results = computed(() => filterModerationUsers(props.users, search.value, 'tous'))
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' })
const date = (value?: string | null) => value ? dateFormat.format(new Date(value)) : '—'
const statuses: Record<string, string> = { actif: 'Actif', suspendu: 'Suspendu', supprime: 'Supprimé' }
const label = (user: ModerationUser) => statuses[user.status] ?? user.status
const canModerate = (user: ModerationUser) =>
  canAdminWrite(props.session.adminRole, 'suspend') && !moderationRefusal({
    actorId: props.session.user.id, actorRole: props.session.adminRole, target: user,
  })

// Export local des seules colonnes visibles. Empêcher l’interprétation du nom
// ou de l’adresse comme une formule à l’ouverture dans un tableur.
function csvCell(value: string) {
  const text = value.replace(/[\r\n\t]/g, ' ').trim()
  return '"' + (/^[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
}
function exportCsv() {
  const rows = [
    ['Utilisateur', 'Email', 'Plan', 'Statut', 'Inscrit le'],
    ...results.value.map(u => [u.displayName, u.email, planByCode(u.planCode).name, label(u), date(u.createdAt)]),
  ]
  const csv = rows.map(row => row.map(csvCell).join(';')).join('\r\n')
  const link = document.createElement('a')
  link.download = 'utilisateurs.csv'
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Utilisateurs &amp; clients</AdminViewTitle>
      <p :class="ui.subtitle">
        {{ users.length.toLocaleString('fr-FR') }} compte{{ users.length > 1 ? 's' : '' }} · recherche instantanée · les actions sensibles demandent confirmation et sont journalisées
      </p>
    </div>
    <div :class="$style.tools">
      <label :class="ui.field">
        <span>Recherche</span>
        <input v-model="search" type="search" aria-label="Rechercher un utilisateur" placeholder="Rechercher un utilisateur…" />
      </label>
      <button type="button" :class="ui.secondary" aria-label="Exporter en CSV" :disabled="!results.length" @click="exportCsv">
        Exporter <img src="/figma-admin/csv.svg" width="20" height="20" alt="" />
      </button>
    </div>
    <div :class="ui.panel">
      <h3 :class="[ui.title, $style.mobile]">Clients</h3>
      <p v-if="!results.length" role="status" :class="ui.muted">Aucun utilisateur ne correspond à cette recherche.</p>
      <table v-else :class="$style.table" aria-label="Comptes clients">
        <thead>
          <tr>
            <th scope="col">Utilisateur</th><th scope="col">Plan</th><th scope="col">Statut</th>
            <th scope="col">Inscrit le</th><th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody v-for="user in results" :key="user.id">
          <tr>
            <th scope="row" :class="$style.identity">
              <span :class="$style.avatar" aria-hidden="true">{{ voiceInitials(user.displayName) }}</span>
              <strong>{{ user.displayName }}</strong>
              <span :class="$style.email">{{ user.email }}<span :class="$style.mobile"> · {{ planByCode(user.planCode).name }} · inscrit le {{ date(user.createdAt) }}</span></span>
            </th>
            <td :class="$style.desktop"><span :class="ui.badge">{{ planByCode(user.planCode).name }}</span></td>
            <td>
              <span :class="user.status === 'actif' ? ui.success : [ui.badge, $style.inactive]">{{ label(user) }}</span>
            </td>
            <td :class="$style.desktop">{{ date(user.createdAt) }}</td>
            <td :class="$style.actions">
              <button type="button" :class="ui.secondary" :aria-expanded="expanded === user.id"
                @click="expanded = expanded === user.id ? undefined : user.id">{{ expanded === user.id ? 'Fermer la fiche' : 'Fiche client' }}</button>
              <button v-if="canModerate(user)" type="button" :class="ui.secondary" @click="$emit('moderate', user.email)">Modérer…</button>
            </td>
          </tr>
          <tr v-if="expanded === user.id" :class="$style.detail">
            <td colspan="5">
              <dl>
                <div><dt>Identifiant</dt><dd>#{{ user.id }}</dd></div>
                <div><dt>Rôle d’administration</dt><dd>{{ user.adminRole ? ROLE_LABELS[user.adminRole as AdminRole] : 'Aucun' }}</dd></div>
                <div v-if="user.suspendedAt"><dt>Suspension</dt><dd>{{ date(user.suspendedAt) }}</dd></div>
                <div v-if="user.suspendedUntil"><dt>Fin de suspension</dt><dd>{{ date(user.suspendedUntil) }}</dd></div>
                <div v-if="user.suspensionReason"><dt>Motif de suspension</dt><dd>{{ user.suspensionReason }}</dd></div>
              </dl>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style module>
.tools { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 12px; }
.tools label > span { visibility: hidden; }
.tools img { flex: none; }
.mobile { display: none; }
.table { display: block; min-width: 0; font-size: 13px; text-align: left; }
.table thead, .table tbody { display: block; }
.table thead { font-size: 11px; color: var(--saas-muted); padding-bottom: 16px; }
.table tr { display: grid; grid-template-columns: minmax(0, 1fr) 14.5% 18% 110px 29%; align-items: center; gap: 16px; padding-inline: 4px; }
.table th { text-align: left; }
.table tbody { border-top: 1px solid var(--dash-divider); padding-block: 28px; }
.table tbody:last-child { padding-bottom: 12px; }
.identity { display: grid; grid-template-columns: 38px minmax(0, 1fr); align-items: center; column-gap: 12px; }
.avatar { display: grid; place-items: center; width: 38px; height: 38px; grid-row: span 2; border-radius: 50%; background: light-dark(#0f172a, #0b1220); color: white; font-size: 14px; font-weight: 700; }
.identity strong { font-size: 14px; font-weight: 600; }
.email { font-size: 12px; font-weight: 400; color: var(--saas-muted); }
.table .inactive { background: light-dark(#fee2e2, #450a0a); color: light-dark(#b91c1c, #fca5a5); }
.actions { display: flex; flex-wrap: wrap; gap: 6px; }
.actions button { min-height: 28px; padding: 5px 10px; font-size: 11px; line-height: 16px; }
.table tr.detail { display: block; margin-top: 14px; }
.detail td { display: block; }
.detail dl { display: flex; flex-wrap: wrap; gap: 8px 24px; }
.detail dt { color: var(--saas-muted); font-weight: 600; font-size: 12px; }
@media (min-width: 1001px) and (max-width: 1240px) {
  .table tr { grid-template-columns: minmax(0, 1fr) 100px 84px 86px 164px; gap: 8px; }
}
@media (max-width: 1000px) {
  .mobile { display: inline; }
  .desktop, .table thead { display: none; }
  .table tbody { padding-block: 12px; }
  .table tbody:first-of-type { padding-top: 0; border-top: 0; }
  .table tbody:last-child { padding-bottom: 0; }
  .table tr { grid-template-columns: minmax(0, 1fr); padding: 0; gap: 6px; }
  .identity { align-items: start; gap: 6px 10px; }
  .avatar { grid-row: auto; font-size: 12px; background: var(--admin-badge); color: var(--admin-label); }
  .email { grid-column: 1 / -1; font-size: 12.5px; line-height: 18px; }
  .actions { gap: 8px; }
  .actions button { padding: 6px 10px; min-height: 29px; line-height: 17px; border: 0; border-radius: 999px; font-size: 12px; font-weight: 500; background: light-dark(#f1f5f9, #1b2740); color: var(--saas-muted); }
  .actions button:first-child { background: var(--admin-badge); color: var(--admin-label); font-weight: 600; }
}
@media (max-width: 800px) {
  .tools { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .tools label > span { visibility: visible; }
}
</style>
