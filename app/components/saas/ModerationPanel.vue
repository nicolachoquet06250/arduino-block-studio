<script setup lang="ts">
// Support & modération avancée (demande Nicolas 2026-12-19, SPEC-76) :
// recherche/filtre de comptes, suspension motivée à durée bornée ou sans
// date de fin, réactivation motivée, historique des actions issu de
// l'audit. Section plate, aucune carte imbriquée, aucun compteur
// décoratif : seuls les comptes et actions réels sont affichés, avec le
// nombre de résultats du filtre courant. Confirmation explicite (motif
// obligatoire + case de confirmation) avant toute action ; le serveur
// revérifie droits, cible et motif.
import { computed, ref } from 'vue'
import {
  MODERATION_DURATIONS,
  filterModerationUsers,
  moderationRefusal,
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
  actorRole: string
  readOnly?: boolean
}>()
const emit = defineEmits<{
  suspend: [payload: { userId: number, reason: string, durationDays: number | null }]
  reactivate: [payload: { userId: number, reason: string }]
}>()

const query = ref('')
const filter = ref<ModerationFilter>('tous')
const historyQuery = ref('')
const results = computed(() => filterModerationUsers(props.users, query.value, filter.value))
const suspendedCount = computed(() => props.users.filter(u => u.status === 'suspendu').length)
const filteredHistory = computed(() => {
  const needle = historyQuery.value.trim().toLowerCase()
  if (!needle) return props.history
  return props.history.filter(entry =>
    `${entry.action} ${entry.actorEmail ?? ''} ${entry.targetEmail ?? ''} ${entry.reason ?? ''}`
      .toLowerCase().includes(needle))
})

// Formulaire d'action ouvert pour un compte à la fois.
const openUserId = ref<number | null>(null)
const reason = ref('')
const durationDays = ref<number | null>(7)
const confirmed = ref(false)
const refusalFor = (user: ModerationUser) => moderationRefusal({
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
const canSubmit = computed(() => reason.value.trim().length >= 3 && confirmed.value)
function submit(user: ModerationUser) {
  if (!canSubmit.value) return
  if (user.status === 'suspendu')
    emit('reactivate', { userId: user.id, reason: reason.value.trim() })
  else
    emit('suspend', { userId: user.id, reason: reason.value.trim(), durationDays: durationDays.value })
  openUserId.value = null
}
const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
const durationLabel = (days?: number | null) =>
  days === null || days === undefined ? 'sans date de fin' : `${days} jour${days > 1 ? 's' : ''}`
</script>
<template>
  <div :class="$style.panel" data-moderation-panel>
    <p :class="$style.intro">
      Modération des comptes : recherchez un compte, suspendez-le avec un
      motif et une durée (réactivation automatique à l’échéance, ou
      manuelle sans date de fin), réactivez-le avec un motif. Chaque
      action est journalisée dans l’audit et visible dans l’historique
      ci-dessous. Le propriétaire ne peut pas être suspendu ; modérer un
      administrateur est réservé au propriétaire (refus serveur).
    </p>
    <div :class="$style.toolbar">
      <input v-model="query" :class="$style.search" type="search"
        placeholder="Rechercher un compte (nom, email, plan…)"
        aria-label="Rechercher un compte à modérer" data-moderation-search />
      <label :class="$style.filterLabel">État
        <select v-model="filter" aria-label="Filtrer les comptes par état" data-moderation-filter>
          <option value="tous">Tous les comptes</option>
          <option value="actifs">Actifs</option>
          <option value="suspendus">Suspendus ({{ suspendedCount }})</option>
          <option value="administrateurs">Administrateurs</option>
        </select>
      </label>
    </div>
    <p :class="$style.count" data-moderation-count>
      {{ results.length }} compte{{ results.length > 1 ? 's' : '' }} affiché{{ results.length > 1 ? 's' : '' }}
      sur {{ users.length }}.
    </p>
    <ul :class="$style.list">
      <li v-for="user in results" :key="user.id" :class="$style.row"
        :data-moderation-user="user.email">
        <div :class="$style.rowHead">
          <strong>{{ user.displayName || user.email }}</strong>
          <span :class="$style.meta">
            {{ user.email }} · {{ user.planCode ?? 'decouverte' }} ·
            <span :class="user.status === 'suspendu' ? $style.suspended : $style.active">
              {{ user.status === 'suspendu' ? 'suspendu' : user.status }}
            </span>
            <template v-if="user.adminRole"> · {{ user.adminRole }}</template>
          </span>
          <button v-if="!readOnly && !refusalFor(user)" type="button" :class="$style.action"
            :data-moderation-toggle="user.email" @click="toggleForm(user)">
            {{ openUserId === user.id ? 'Fermer'
              : user.status === 'suspendu' ? 'Réactiver…' : 'Suspendre…' }}
          </button>
          <span v-else :class="$style.meta" :data-moderation-refusal="user.email">
            {{ refusalFor(user) }}
          </span>
        </div>
        <p v-if="user.status === 'suspendu'" :class="$style.meta">
          Suspendu le {{ formatDate(user.suspendedAt) }}
          <template v-if="user.suspendedUntil">
            jusqu’au {{ formatDate(user.suspendedUntil) }} (réactivation automatique)
          </template>
          <template v-else>sans date de fin (réactivation manuelle)</template>
          <template v-if="user.suspensionReason"> — motif : {{ user.suspensionReason }}</template>
        </p>
        <form v-if="openUserId === user.id" :class="$style.form"
          :data-moderation-form="user.email" @submit.prevent="submit(user)">
          <label :class="$style.field">
            Motif {{ user.status === 'suspendu' ? 'de réactivation' : 'de suspension' }} (obligatoire, journalisé)
            <textarea v-model="reason" rows="2" maxlength="500" required
              :aria-label="`Motif pour ${user.email}`" data-moderation-reason
              placeholder="Ex. contenu partagé contraire aux règles, signalements répétés…" />
          </label>
          <label v-if="user.status !== 'suspendu'" :class="$style.field">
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
              ? ` pour ${durationLabel(durationDays)}` : '' }}. L’action sera journalisée.
          </label>
          <button type="submit" :class="$style.danger" :disabled="!canSubmit"
            data-moderation-submit>
            {{ user.status === 'suspendu' ? 'Confirmer la réactivation' : 'Confirmer la suspension' }}
          </button>
        </form>
      </li>
    </ul>
    <p v-if="!results.length" :class="$style.meta">Aucun compte ne correspond à ce filtre.</p>

    <h3 :class="$style.historyTitle">Historique des actions de modération</h3>
    <input v-model="historyQuery" :class="$style.search" type="search"
      placeholder="Filtrer l’historique (compte, acteur, motif…)"
      aria-label="Filtrer l’historique de modération" data-moderation-history-search />
    <ul :class="$style.list" data-moderation-history>
      <li v-for="entry in filteredHistory" :key="entry.id" :class="$style.row">
        <div :class="$style.rowHead">
          <strong>{{ entry.action === 'user.suspend' ? 'Suspension' : 'Réactivation' }}</strong>
          <span :class="$style.meta">
            {{ entry.targetEmail ?? entry.targetId }} · par {{ entry.actorEmail ?? '—' }}
            ({{ entry.actorRole }}) · {{ formatDate(entry.createdAt) }}
            <template v-if="entry.action === 'user.suspend'">
              · durée : {{ durationLabel(entry.durationDays) }}
            </template>
          </span>
        </div>
        <p v-if="entry.reason" :class="$style.meta">Motif : {{ entry.reason }}</p>
      </li>
    </ul>
    <p v-if="!filteredHistory.length" :class="$style.meta">
      Aucune action de modération journalisée pour le moment.
    </p>
  </div>
</template>
<style module>
.panel { display: grid; gap: 16px; align-content: start; }
.intro { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; max-width: 78ch; }
.toolbar { display: flex; gap: 12px; flex-wrap: wrap; align-items: end; }
.search { flex: 1 1 280px; background: #020617; border: 1px solid #334155; border-radius: 8px; padding: 11px 14px; color: var(--abs-text); min-height: 46px; }
.filterLabel { display: grid; gap: 6px; color: var(--saas-label, var(--abs-line)); font-weight: 600; }
.filterLabel select, .field select, .field textarea { background: var(--abs-surface); border: 1px solid #334155; border-radius: 8px; padding: 10px 12px; color: var(--abs-text); min-height: 44px; }
.count { color: var(--saas-muted, var(--abs-muted)); }
.list { display: grid; list-style: none; padding: 0; margin: 0; }
.row { display: grid; gap: 8px; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 14px 4px; }
.rowHead { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.rowHead strong { color: var(--saas-fg, var(--abs-text)); }
.meta { color: var(--saas-muted, var(--abs-muted)); line-height: 1.55; }
.active { color: var(--abs-accent-soft); font-weight: 700; }
.suspended { color: #fca5a5; font-weight: 700; }
.action { margin-inline-start: auto; color: var(--abs-amber-soft); text-decoration: underline; min-height: 40px; }
.form { display: grid; gap: 12px; padding: 6px 0 4px; max-width: 72ch; }
.field { display: grid; gap: 6px; color: var(--saas-label, var(--abs-line)); font-weight: 600; }
.confirm { display: flex; gap: 10px; align-items: start; color: var(--saas-label, var(--abs-line)); line-height: 1.55; }
.confirm input { margin-top: 4px; width: 18px; height: 18px; flex: none; }
.danger { justify-self: start; background: var(--abs-danger); color: var(--abs-on-accent); font-weight: 800; border: 0; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.danger:disabled { background: var(--abs-surface-2); color: var(--abs-muted); cursor: not-allowed; }
.historyTitle { font-size: 19px; font-weight: 800; color: var(--saas-fg, var(--abs-text)); margin-top: 10px; }
</style>
