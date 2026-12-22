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
  initialQuery?: string
  planLabel?: (code: string) => string
  roleNames?: Record<string, string>
  actorId: number
  actorRole: string
  readOnly?: boolean
}>()
const emit = defineEmits<{
  suspend: [payload: { userId: number, reason: string, durationDays: number | null }]
  reactivate: [payload: { userId: number, reason: string }]
}>()

const query = ref(props.initialQuery ?? '')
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
    <div :class="$style.searches">
      <label>Rechercher un compte
        <span :class="$style.searchBox">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input v-model="query" type="search" placeholder="Rechercher un compte (nom, email, plan…)"
            aria-label="Rechercher un compte à modérer" data-moderation-search />
        </span>
      </label>
      <label>Filtrer l’historique de modération
        <span :class="$style.searchBox">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
          <input v-model="historyQuery" type="search" placeholder="Filtrer l’historique (compte, acteur, motif…)"
            aria-label="Filtrer l’historique de modération" data-moderation-history-search />
        </span>
      </label>
      <p :class="$style.meta">Recherche par mots-clés, limitée à la modération. Chaque action est journalisée.</p>
    </div>
    <section :class="$style.card">
      <div :class="$style.toolbar">
        <h3>Comptes</h3>
        <label :class="$style.filterLabel">État
          <select v-model="filter" aria-label="Filtrer les comptes par état" data-moderation-filter>
            <option value="tous">Tous les comptes</option>
            <option value="actifs">Actifs</option>
            <option value="suspendus">Suspendus ({{ suspendedCount }})</option>
            <option value="administrateurs">Administrateurs</option>
          </select>
        </label>
      </div>
      <p :class="$style.meta" role="status" data-moderation-count>
        {{ results.length }} compte{{ results.length > 1 ? 's' : '' }} affiché{{ results.length > 1 ? 's' : '' }}
        sur {{ users.length }}.
      </p>
      <ul :class="$style.list">
        <li v-for="user in results" :key="user.id" :class="$style.row"
          :data-moderation-user="user.email">
          <div :class="$style.rowHead">
            <strong>{{ user.displayName || user.email }}</strong>
            <span :class="$style.meta">
              {{ user.email }} · {{ planLabel?.(user.planCode ?? 'decouverte') ?? user.planCode ?? 'Découverte' }} ·
              <span :class="user.status === 'suspendu' ? $style.suspended : $style.active">
                {{ user.status === 'suspendu' ? 'suspendu' : user.status }}
              </span>
              <template v-if="user.adminRole"> · {{ roleNames?.[user.adminRole] ?? user.adminRole }}</template>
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
    </section>
    <section :class="$style.card">
      <h3>Historique des actions de modération</h3>
      <p v-if="historyQuery" :class="$style.meta" role="status">{{ filteredHistory.length }} résultat{{ filteredHistory.length > 1 ? 's' : '' }} sur {{ history.length }}.</p>
      <ul :class="$style.list" data-moderation-history>
        <li v-for="entry in filteredHistory" :key="entry.id" :class="$style.row">
          <div :class="$style.rowHead">
            <strong>{{ entry.action === 'user.suspend' ? 'Suspension' : 'Réactivation' }}</strong>
            <span :class="$style.meta">
              {{ entry.targetEmail ?? entry.targetId }} · par {{ entry.actorEmail ?? '—' }}
              <template v-if="entry.actorRole">({{ roleNames?.[entry.actorRole] ?? entry.actorRole }})</template> · {{ formatDate(entry.createdAt) }}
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
    </section>
  </div>
</template>
<style module>
.panel, .searches, .card, .form, .field, .searches label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--admin-gap);
  align-content: start;
}
.searches, .searches label { gap: 10px; }
.searches label { font-weight: 700; line-height: 20px; }
.card {
  padding: var(--admin-padding);
  border-radius: 16px;
  border: 1px solid var(--abs-line);
  background: var(--abs-surface);
  gap: 12px;
}
.card h3 { font-size: 17px; font-weight: 700; }
.toolbar, .rowHead, .filterLabel { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.toolbar { justify-content: space-between; }
.panel input[type="search"], .filterLabel select, .field select, .field textarea {
  min-width: 0;
  max-width: 100%;
  width: 100%;
  background: var(--abs-surface);
  border: 1px solid var(--admin-input-line);
  border-radius: 10px;
  padding: 13px 14px;
  color: var(--abs-text);
  font-size: 14px;
  font-weight: 400;
  min-height: 46px;
}
.searchBox { position: relative; }
.searchBox i { position: absolute; top: 50%; left: 14px; transform: translateY(-50%); color: var(--abs-muted); font-size: 13px; }
.panel input[type="search"] { text-overflow: ellipsis; padding-left: 34px; min-height: 51px; }
.filterLabel select { width: auto; min-height: 44px; padding-block: 10px; }
.filterLabel, .field { font-weight: 600; }
.list { display: grid; grid-template-columns: minmax(0, 1fr); list-style: none; padding: 0; margin: 0; }
.row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 22px 0; }
.row + .row { border-top: 1px solid var(--abs-line); }
.row:first-child { padding-top: 0; }
.row:last-child { padding-bottom: 0; }
.rowHead strong { font-weight: 600; }
.meta { color: var(--abs-muted); font-size: 13px; }
.active, .suspended { padding: 4px 9px; font-size: 11px; font-weight: 600; border-radius: 999px; }
.active { color: var(--admin-positive); background: var(--abs-success-bg); }
.suspended { color: light-dark(#b91c1c, var(--abs-danger)); background: var(--abs-danger-bg); }
.action, .danger { padding: 11px 16px; border-radius: var(--admin-radius); border: 1px solid var(--admin-input-line); min-height: 44px; font-weight: 600; }
.action { margin-inline-start: auto; }
.action:hover { background: var(--abs-surface-2); }
.form { gap: 12px; padding: 6px 0 4px; max-width: 72ch; }
.field { gap: 6px; }
.confirm { display: flex; gap: 10px; align-items: start; }
.confirm input { margin-top: 2px; width: 18px; height: 18px; flex: none; }
.danger { justify-self: start; background: var(--admin-primary); color: var(--abs-on-accent); border-color: transparent; }
.danger:disabled { background: var(--abs-surface-2); color: var(--abs-muted); cursor: not-allowed; }
@media (max-width: 760px) {
  .row { padding-block: 12px; }
  .rowHead { flex-direction: column; align-items: start; gap: 8px; }
  .action { margin: 0; }
  .card h3 { font-size: 16px; }
  .panel input[type="search"] { min-height: 51px; border-radius: 12px; font-size: 13px; }
}
</style>
