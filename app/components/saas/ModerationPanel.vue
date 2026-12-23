<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
// Support & modération avancée (demande Nicolas 2026-12-19, SPEC-76) :
// recherche/filtre de comptes, suspension motivée à durée bornée ou sans
// date de fin, réactivation motivée, historique des actions issu de
// l'audit. Section plate, aucune carte imbriquée, aucun compteur
// décoratif : seuls les comptes et actions réels sont affichés, avec le
// nombre de résultats du filtre courant. Confirmation explicite (motif
// obligatoire + case de confirmation) avant toute action ; le serveur
// revérifie droits, cible et motif.
import { computed, ref, watch } from 'vue'
import { planByCode } from '#shared/saas/plans'
import { canAdminWrite, ROLE_LABELS, type AdminRole } from '#shared/saas/permissions'
import ui from '~/assets/css/dashboard.module.css'
import {
  MODERATION_DURATIONS,
  MODERATION_REASON_MAX,
  filterModerationUsers,
  moderationRefusal,
  validateModerationInput,
  type ModerationFilter,
  type ModerationUser,
} from '#shared/saas/moderation'

export interface ModerationHistoryEntry {
  id: number
  action: string
  createdAt: string
  actorEmail?: string | null
  actorRole?: string
  targetId?: string
  targetEmail?: string | null
  reason?: string | null
  durationDays?: number | null
  suspendedUntil?: string | null
}

const props = defineProps<{
  users: ModerationUser[]
  history: ModerationHistoryEntry[]
  actorId: number
  actorRole: AdminRole
  readOnly?: boolean
  initialQuery?: string
}>()
const emit = defineEmits<{
  suspend: [payload: { userId: number, reason: string, durationDays: number | null }]
  reactivate: [payload: { userId: number, reason: string }]
}>()

const query = ref(props.initialQuery ?? '')
const filter = ref<ModerationFilter>('tous')
const historyQuery = ref('')
watch(() => props.initialQuery, value => {
  query.value = value ?? ''
  filter.value = 'tous'
})
const results = computed(() => filterModerationUsers(props.users, query.value, filter.value))
const suspendedCount = computed(() => props.users.filter(u => u.status === 'suspendu').length)
const filteredHistory = computed(() => {
  const needle = historyQuery.value.trim().toLowerCase()
  if (!needle) return props.history
  return props.history.filter(entry =>
    `${entry.action} ${entry.actorEmail ?? ''} ${entry.targetEmail ?? ''} ${entry.reason ?? ''}`
      .toLowerCase().includes(needle))
})

const accountsSection = ref<HTMLElement>()
const historySection = ref<HTMLElement>()
const preview = ref<'accounts' | 'history'>()
function leaveSearch(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) preview.value = undefined
}
function showResults(section?: HTMLElement) {
  preview.value = undefined
  section?.focus({ preventScroll: true })
  section?.scrollIntoView?.({ block: 'start' })
}
const roleName = (role: string) => ROLE_LABELS[role as AdminRole] ?? role

// Formulaire d'action ouvert pour un compte à la fois.
const openUserId = ref<number | null>(null)
const reason = ref('')
const durationDays = ref<number | null>(7)
const confirmed = ref(false)
watch([query, filter], () => { openUserId.value = null })
const canModerate = computed(() => !props.readOnly && canAdminWrite(props.actorRole, 'suspend'))
const refusalFor = (user: ModerationUser) => user.status === 'supprime' ? 'Compte supprimé.' : moderationRefusal({
  actorId: props.actorId, actorRole: props.actorRole,
  target: { id: user.id, adminRole: user.adminRole, isOwner: user.isOwner },
})
function toggleForm(user: ModerationUser) {
  if (openUserId.value === user.id) { openUserId.value = null; return }
  openUserId.value = user.id
  reason.value = ''
  durationDays.value = 7
  confirmed.value = false
}
const canSubmit = computed(() => canModerate.value && confirmed.value && !validateModerationInput({
  reason: reason.value, durationDays: durationDays.value,
}, true))
function submit(user: ModerationUser) {
  if (!canSubmit.value || openUserId.value !== user.id || refusalFor(user)) return
  if (user.status === 'suspendu')
    emit('reactivate', { userId: user.id, reason: reason.value.trim() })
  else
    emit('suspend', { userId: user.id, reason: reason.value.trim(), durationDays: durationDays.value })
  openUserId.value = null
}
const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short' }) : '—'
const durationLabel = (days?: number | null) =>
  days === null || days === undefined ? 'sans date de fin' : `${days} jour${days > 1 ? 's' : ''}`
</script>

<template>
  <section :class="ui.stack" data-moderation-panel>
    <div>
      <AdminViewTitle>Support &amp; modération</AdminViewTitle>
      <p :class="ui.subtitle">
        {{ suspendedCount }} compte{{ suspendedCount > 1 ? 's' : '' }} suspendu{{ suspendedCount > 1 ? 's' : '' }}
        · chaque action de modération est journalisée
      </p>
    </div>

    <div :class="$style.tools" role="search" aria-label="Modération" @focusout="leaveSearch" @keydown.esc="preview = undefined">
      <label :class="$style.search">
        Rechercher un compte
        <span aria-hidden="true">⌕</span>
        <input v-model="query" type="search" data-moderation-search
          placeholder="Rechercher un compte (nom, email, plan…)" aria-label="Rechercher un compte à modérer"
          @focus="preview = 'accounts'" @input="preview = 'accounts'" @keydown.enter.prevent="showResults(accountsSection)" />
      </label>
      <label :class="$style.search">
        Filtrer l’historique de modération
        <span aria-hidden="true">⌕</span>
        <input v-model="historyQuery" type="search" data-moderation-history-search
          placeholder="Filtrer l’historique (compte, acteur, motif…)" aria-label="Filtrer l’historique de modération"
          @focus="preview = 'history'" @input="preview = 'history'" @keydown.enter.prevent="showResults(historySection)" />
      </label>
      <p :class="ui.muted">La recherche par mots-clés se limite aux comptes et à l’historique de modération.</p>
      <div v-if="(preview === 'accounts' && query.trim()) || (preview === 'history' && historyQuery.trim())"
        :class="[ui.panel, $style.preview]" role="status">
        <template v-if="preview === 'accounts'">
          <span :class="ui.badge">{{ results.length }} compte{{ results.length > 1 ? 's' : '' }}</span>
          <strong :class="ui.title">Rechercher un compte</strong>
          <p>{{ results[0]?.email ?? 'Aucun compte ne correspond à ce filtre.' }}</p>
        </template>
        <template v-else>
          <span :class="ui.badge">{{ filteredHistory.length }} action{{ filteredHistory.length > 1 ? 's' : '' }}</span>
          <strong :class="ui.title">Filtrer l’historique de modération</strong>
          <p v-if="filteredHistory[0]">{{ filteredHistory[0].targetEmail ?? filteredHistory[0].targetId }} · {{ formatDate(filteredHistory[0].createdAt) }}</p>
          <p v-else>Aucune action ne correspond à ce filtre.</p>
        </template>
        <button type="button" :class="ui.link" @click="showResults(preview === 'accounts' ? accountsSection : historySection)">
          Voir les résultats (Entrée)
        </button>
      </div>
    </div>

    <section ref="accountsSection" tabindex="-1" :class="[ui.panel, $style.panel]">
      <div :class="ui.row">
        <div>
          <h3 :class="ui.title">Comptes</h3>
          <p :class="ui.muted" data-moderation-count>
            {{ results.length }} compte{{ results.length > 1 ? 's' : '' }} affiché{{ results.length > 1 ? 's' : '' }}
            sur {{ users.length }}.
          </p>
        </div>
        <label :class="[ui.field, $style.filter]">État
          <select v-model="filter" aria-label="Filtrer les comptes par état" data-moderation-filter>
            <option value="tous">Tous les comptes</option>
            <option value="actifs">Actifs</option>
            <option value="suspendus">Suspendus ({{ suspendedCount }})</option>
            <option value="administrateurs">Administrateurs</option>
          </select>
        </label>
      </div>
      <p v-if="!results.length" :class="ui.muted">Aucun compte ne correspond à ce filtre.</p>
      <ul v-else :class="$style.list">
        <li v-for="user in results" :key="user.id" :data-moderation-user="user.email">
          <div :class="$style.row">
            <div :class="$style.details">
              <strong>{{ user.displayName || user.email }}</strong>
              <p :class="ui.muted">
                <template v-if="user.displayName && user.displayName !== user.email">{{ user.email }} · </template>
                {{ planByCode(user.planCode).name }}
                <template v-if="user.adminRole"> · {{ roleName(user.adminRole) }}</template>
              </p>
              <p v-if="refusalFor(user)" :class="ui.muted" :data-moderation-refusal="user.email">{{ refusalFor(user) }}</p>
            </div>
            <div :class="[ui.actions, $style.actions]">
              <span :class="user.status === 'actif' ? ui.success : [ui.badge, $style.suspended]">
                {{ user.status === 'supprime' ? 'supprimé' : user.status }}
              </span>
              <button v-if="canModerate && !refusalFor(user)" type="button" :aria-expanded="openUserId === user.id"
                :class="[ui.secondary, { [$style.suspend]: user.status !== 'suspendu' && openUserId !== user.id }]"
                :data-moderation-toggle="user.email" @click="toggleForm(user)">
                {{ openUserId === user.id ? 'Fermer' : user.status === 'suspendu' ? 'Réactiver…' : 'Suspendre…' }}
              </button>
            </div>
          </div>
          <p v-if="user.status === 'suspendu'" :class="ui.muted">
            Suspendu le {{ formatDate(user.suspendedAt) }}
            <template v-if="user.suspendedUntil">
              jusqu’au {{ formatDate(user.suspendedUntil) }} (réactivation automatique)
            </template>
            <template v-else>sans date de fin (réactivation manuelle)</template>
            <template v-if="user.suspensionReason"> — {{ user.suspensionReason }}</template>
          </p>
          <form v-if="canModerate && !refusalFor(user) && openUserId === user.id" :class="$style.form"
            :data-moderation-form="user.email" @submit.prevent="submit(user)">
            <label :class="ui.field">
              Motif {{ user.status === 'suspendu' ? 'de réactivation' : 'de suspension' }} (obligatoire, journalisé)
              <textarea v-model="reason" rows="2" minlength="3" :maxlength="MODERATION_REASON_MAX" required
                :aria-label="`Motif pour ${user.email}`" data-moderation-reason
                placeholder="Ex. contenu partagé contraire aux règles, signalements répétés…" />
            </label>
            <label v-if="user.status !== 'suspendu'" :class="ui.field">
              Durée de suspension
              <select v-model="durationDays" aria-label="Durée de suspension" data-moderation-duration>
                <option v-for="duration in MODERATION_DURATIONS" :key="String(duration.days)"
                  :value="duration.days">{{ duration.label }}</option>
              </select>
            </label>
            <label :class="$style.confirm">
              <input v-model="confirmed" type="checkbox" data-moderation-confirm />
              Je confirme {{ user.status === 'suspendu' ? 'la réactivation' : 'la suspension' }}
              de {{ user.email }}{{ user.status !== 'suspendu'
                ? ` ${durationDays === null ? '' : 'pour '}${durationLabel(durationDays)}` : '' }}. L’action sera journalisée.
            </label>
            <button type="submit" :class="[ui.primary, { [$style.danger]: user.status !== 'suspendu' }]" :disabled="!canSubmit"
              data-moderation-submit>
              {{ user.status === 'suspendu' ? 'Confirmer la réactivation' : 'Confirmer la suspension' }}
            </button>
          </form>
        </li>
      </ul>
    </section>

    <section ref="historySection" tabindex="-1" :class="[ui.panel, $style.panel]">
      <h3 :class="ui.title">Historique des actions de modération</h3>
      <ul :class="$style.list" data-moderation-history>
        <li v-for="entry in filteredHistory" :key="entry.id">
          <div :class="$style.details">
            <strong>{{ entry.action === 'user.suspend' ? 'Suspension' : 'Réactivation' }} — {{ entry.targetEmail ?? entry.targetId }}</strong>
            <p :class="ui.muted">
              Par {{ entry.actorEmail ?? '—' }}<template v-if="entry.actorRole"> ({{ roleName(entry.actorRole) }})</template>
              · {{ formatDate(entry.createdAt) }}
              <template v-if="entry.action === 'user.suspend'"> · {{ durationLabel(entry.durationDays) }}</template>
            </p>
            <p v-if="entry.reason" :class="ui.muted">Motif de modération — {{ entry.reason }}</p>
          </div>
        </li>
      </ul>
      <p v-if="!filteredHistory.length" :class="ui.muted">
        {{ history.length ? 'Aucune action ne correspond à ce filtre.' : 'Aucune action de modération journalisée pour le moment.' }}
      </p>
    </section>
  </section>
</template>

<style module>
.tools, .search { display: grid; position: relative; gap: 10px; line-height: 1.45; }
.tools > p { font-size: 12px; }
.search { font-size: 14px; font-weight: 700; }
.search span { position: absolute; bottom: 14px; left: 15px; color: var(--saas-muted); font-weight: 600; font-size: 16px; pointer-events: none; }
.search input[type="search"] { padding: 13px 14px 13px 33px; border-radius: 10px; font-size: 13.5px; line-height: 23px; }
div.preview {
  position: absolute; top: calc(100% + 6px); z-index: 1;
  width: min(100%, 560px); gap: 12px; padding: 24px; font-size: 13.5px;
  box-shadow: 0 8px 24px rgb(15 23 42 / 10%);
}
.preview p { color: var(--saas-muted); }
.preview button { justify-self: start; text-align: left; }
section.panel { padding-left: 72px; scroll-margin-top: 16px; }
label.filter { grid-template-columns: auto minmax(0,1fr); align-items: center; gap: 10px; }
.filter select { min-width: 178px; }
.list { display: grid; list-style: none; }
.list li { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding-block: 14px; }
.list li + li { border-top: 1px solid var(--dash-divider); padding-top: 30px; margin-top: 16px; }
.row { display: flex; align-items: center; gap: 16px; }
.details { display: grid; gap: 2px; min-width: 0; flex: 1; }
.details strong { font-weight: 600; }
div.actions { gap: 16px; }
.actions span { text-transform: capitalize; }
.actions button { padding: 8px 16px; min-height: 38px; }
.actions button.suspend { color: light-dark(#dc2626,#fca5a5); border-color: light-dark(#fecaca,#7f1d1d); }
span.suspended { background: light-dark(#fee2e2,#450a0a); color: light-dark(#991b1b,#fca5a5); }
.form { display: grid; grid-template-columns: minmax(0,1fr); gap: 12px; padding: 6px 0 4px; max-width: 72ch; }
.confirm { display: flex; gap: 10px; align-items: start; color: var(--saas-label); line-height: 1.55; }
.confirm input { margin-top: 4px; width: 18px; height: 18px; flex: none; }
.form button { justify-self: start; }
.form button.danger { background: #b91c1c; color: #fff; }
.form button.danger:hover:not(:disabled) { background: #991b1b; }
@media (max-width: 1100px) {
  section.panel { padding-left: 28px; }
}
@media (max-width: 800px) {
  section.panel { padding-left: 16px; scroll-margin-top: 108px; }
  .list li { padding-block: 0; }
  .list li + li { margin-top: 12px; padding-top: 12px; }
  .row { align-items: start; flex-direction: column; gap: 6px; }
  .details { gap: 6px; }
  .list p { font-size: 12.5px; line-height: 18px; }
  div.actions { gap: 8px; }
  .actions button { padding: 13px 16px; min-height: 46px; }
  label.filter { width: 100%; }
}
</style>
