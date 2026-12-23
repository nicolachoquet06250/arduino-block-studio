<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed, ref } from 'vue'
import { ROLE_LABELS, type AdminRole } from '#shared/saas/permissions'
import { voiceInitials } from '#shared/saas/voiceChannel'
import ui from '~/assets/css/dashboard.module.css'

interface AuditEntry {
  id: number
  actorUserId: number | null
  actorEmail?: string | null
  actorRole: string
  action: string
  targetType?: string | null
  targetId?: string | null
  createdAt: string
}

const props = defineProps<{
  entries: AuditEntry[]
  users: { id: number, displayName: string, email: string }[]
}>()

const types = ['Tous les types', 'Clients', 'Argent', 'Offre & prix', 'Rôles & accès', 'Contenu'] as const
const selected = ref<typeof types[number]>('Tous les types')
const search = ref('')
function category(action: string) {
  if (/^(user|support)\./.test(action)) return 'Clients'
  if (/^(abby|invoice|stripe|subscription|billing|payment|refund)\./.test(action)) return 'Argent'
  if (/^(plan|promo|settings|flag)\./.test(action)) return 'Offre & prix'
  if (/^(admin|auth)\./.test(action)) return 'Rôles & accès'
  if (/^(class|project|legal)\./.test(action)) return 'Contenu'
  return 'Autre'
}

const actions: Record<string, string> = {
  'user.suspend': 'a suspendu un compte', 'user.reactivate': 'a réactivé un compte',
  'admin.designate': 'a attribué un rôle', 'admin.revoke': 'a révoqué un rôle',
  'admin.cognito_sync_failed': 'a rencontré une erreur de synchronisation Cognito',
  'settings.update': 'a modifié les paramètres', 'plan.price.update': 'a modifié un prix', 'plan.update': 'a modifié un plan',
  'promo.create': 'a créé un code promo', 'promo.cancel': 'a annulé un code promo',
  'promo.activate': 'a activé un code promo', 'promo.deactivate': 'a désactivé un code promo',
  'promo.stripe_create_failed': 'a rencontré une erreur de création de code promo sur Stripe',
  'promo.stripe_sync_failed': 'a rencontré une erreur de synchronisation de code promo sur Stripe',
  'flag.upsert': 'a enregistré une fonctionnalité', 'flag.delete': 'a supprimé une fonctionnalité',
  'flag.enable': 'a activé une fonctionnalité', 'flag.disable': 'a désactivé une fonctionnalité',
  'abby.retry': 'a relancé la facturation Abby', 'abby.invoice.issued': 'a émis une facture', 'abby.credit_note.issued': 'a émis un avoir',
  'legal.draft.save': 'a enregistré un brouillon', 'legal.publish': 'a publié une page légale',
  'legal.restore': 'a restauré une version', 'legal.image.upload': 'a ajouté une image', 'legal.image.delete': 'a supprimé une image',
  'class.create': 'a créé une classe', 'class.delete': 'a supprimé une classe', 'class.rename': 'a renommé une classe',
  'class.session.create': 'a créé une session', 'class.session.activate': 'a activé une session',
  'class.session.deactivate': 'a désactivé une session', 'class.project.view': 'a consulté un projet',
  'class.session.join': 'a rejoint une session', 'class.session.leave': 'a quitté une session',
  'class.voice.join': 'a rejoint le canal vocal', 'class.voice.leave': 'a quitté le canal vocal',
}

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' })
const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '')
const rows = computed(() => {
  const people = new Map(props.users.map(user => [String(user.id), user]))
  return props.entries.map(entry => {
    const actor = people.get(String(entry.actorUserId))
    const target = entry.targetType === 'user' ? people.get(String(entry.targetId)) : undefined
    const name = entry.actorRole === 'systeme' ? 'Système'
      : actor?.displayName || entry.actorEmail || (entry.actorUserId ? 'Compte n° ' + entry.actorUserId : 'Compte inconnu')
    const email = entry.actorEmail ?? actor?.email
    const role = ROLE_LABELS[entry.actorRole as AdminRole] ?? entry.actorRole
    const subject = entry.targetType === 'user' && entry.targetId
      ? [target?.displayName || 'Compte', 'n°', entry.targetId].join(' ')
      : [entry.targetType, entry.targetId].filter(Boolean).join(' ')
    const detail = [name === email ? '' : email, role, subject].filter(Boolean).join(' · ')
    const title = [name, actions[entry.action]].join(' ').trim()
    const type = category(entry.action)
    const timestamp = date.format(new Date(entry.createdAt))
    return { entry, name, title, type, timestamp, detail,
      terms: normalize([title, entry.action, type, detail, timestamp].join(' ')) }
  })
})
const results = computed(() => {
  const needle = normalize(search.value.trim())
  return rows.value.filter(row => (selected.value === 'Tous les types' || selected.value === row.type)
    && row.terms.includes(needle))
})
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Journal d’audit</AdminViewTitle>
      <p :class="ui.subtitle">Qui a fait quoi, quand, dans ce back-office. Ce journal est en lecture seule, y compris pour le propriétaire.</p>
    </div>
    <div :class="$style.tools">
      <label :class="ui.field">
        <span>Filtre</span>
        <input v-model="search" type="search" aria-label="Filtrer le journal d’audit" placeholder="Filtrer par type d’action…" />
      </label>
      <div :class="$style.filters" role="group" aria-label="Type d’action">
        <button v-for="type in types" :key="type" type="button" :aria-pressed="selected === type" @click="selected = type">{{ type }}</button>
      </div>
    </div>
    <div :class="ui.panel">
      <h3 :class="[ui.title, $style.mobile]">Entrées récentes</h3>
      <p v-if="!results.length" role="status" :class="ui.muted">Aucune entrée du journal ne correspond à ce filtre.</p>
      <ul v-else :class="$style.list">
        <li v-for="row in results" :key="row.entry.id">
          <span :class="[$style.avatar, row.entry.actorRole === 'proprietaire' && $style.owner]" aria-hidden="true">{{ voiceInitials(row.name) }}</span>
          <div>
            <p>{{ row.title }}</p>
            <p :class="$style.detail"><span>{{ row.entry.action }}</span> · {{ row.detail }}</p>
          </div>
          <time :datetime="row.entry.createdAt">{{ row.timestamp }}</time>
          <span :class="[ui.badge, $style.type]">{{ row.type }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<style module>
.mobile { display: none; }
.tools { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 12px; }
.tools label > span { visibility: hidden; }
.filters { display: flex; padding-inline: 8px; border: 1px solid var(--dash-border); border-radius: 8px; background: var(--saas-input); }
.filters button { padding: 11px 6px; font-size: 13px; line-height: 20px; }
.filters button[aria-pressed=true], .filters button:hover { color: var(--saas-link); font-weight: 600; }
.list li { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto auto; align-items: center; gap: 14px; padding-block: 28px; }
.list li + li { border-top: 1px solid var(--dash-divider); }
.list li:first-child { padding-top: 12px; }
.list li:last-child { padding-bottom: 12px; }
.avatar { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: light-dark(#0f172a, #0b1220); color: white; font-size: 13px; font-weight: 700; }
.owner { background: #d97706; }
.list .type { grid-column: 3; grid-row: 1; background: light-dark(#f1f5f9, #1b2740); color: light-dark(#475569, #a8b8cc); }
.list time, .detail { color: var(--saas-muted); font-weight: 400; font-size: 12px; }
@media (min-width: 801px) {
  .filters button + button::before { content: '·'; margin-right: 10px; color: var(--saas-muted); }
}
@media (max-width: 1120px) {
  .tools { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .tools label > span { visibility: visible; }
  .filters { flex-wrap: wrap; }
}
@media (max-width: 800px) {
  .mobile { display: block; }
  .filters { gap: 8px; padding: 0; border: 0; background: none; }
  .filters button { padding: 6px 10px; border-radius: 999px; background: light-dark(#f1f5f9, #1b2740); color: var(--saas-muted); font-size: 12px; line-height: 17px; font-weight: 500; }
  .list li { grid-template-columns: 38px minmax(0, 1fr); align-items: start; font-weight: 600; gap: 6px 10px; padding-block: 12px; }
  .list li:first-child { padding-top: 0; }
  .list li:last-child { padding-bottom: 0; }
  .avatar { width: 38px; height: 38px; font-size: 12px; }
  .list time, .list .type { grid-column: 1 / -1; grid-row: auto; }
  .list .type, .filters button[aria-pressed=true], .avatar { background: var(--admin-badge); color: var(--admin-label); }
}
</style>
