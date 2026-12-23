<script setup lang="ts">
// Gestion enseignant des classes et codes de session (SPEC-81).
import { reactive, ref } from 'vue'
import { CLASS_SESSION_DURATIONS_HOURS, classSessionDurationHours } from '#shared/saas/classSession'
import { dashboardTabPath } from '#shared/saas/dashboardTabs'
import { voiceInitials } from '#shared/saas/voiceChannel'
import ui from '~/assets/css/dashboard.module.css'

interface Participant {
  id: number
  displayName: string
  joinedAt?: string
  leftAt?: string | null
  projectCount: number
}
interface TeacherClass {
  id: number
  name: string
  projectCount?: number
  participants?: Participant[]
  session?: { id: number, status: string, expiresAt: string, codeLast4: string } | null
}
const props = defineProps<{ classes: TeacherClass[], generatedCodes?: Record<number, string> }>()
const emit = defineEmits<{
  create: [name: string]
  rename: [classId: number, name: string]
  remove: [classId: number]
  generate: [classId: number, durationHours: number]
  toggle: [classId: number, sessionId: number, activate: boolean, durationHours: number]
  openVoice: [classId: number, sessionId: number]
}>()
const newClass = ref('')
const durations = reactive<Record<number, number>>({})
const renames = reactive<Record<number, string>>({})
const duration = (id: number) => classSessionDurationHours(durations[id])
const copied = ref<number | null>(null)
const copyError = ref<number | null>(null)
async function copyCode(cl: TeacherClass) {
  const code = props.generatedCodes?.[cl.id]
  if (!code || !cl.session) return
  copied.value = null; copyError.value = null
  try { await navigator.clipboard.writeText(code); copied.value = cl.session.id }
  catch { copyError.value = cl.session.id }
}
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' })
const statusLabel = (session: TeacherClass['session']) => !session ? 'Aucune session'
  : session.status === 'active' ? `Session active jusqu’au ${date.format(new Date(session.expiresAt))} (Paris)`
  : session.status === 'expired' ? 'Session expirée' : 'Session désactivée'
const presentCount = (participants: Participant[]) => participants.filter(p => !p.leftAt).length
const projectsLabel = (count = 0) => `${count} projet${count > 1 ? 's' : ''}`
</script>

<template>
  <div :class="ui.stack">
    <article v-for="cl in classes" :key="cl.id" :class="ui.panel">
      <div>
        <h3 :class="ui.title">{{ cl.name }}</h3>
        <p :class="ui.muted" role="status">
          {{ statusLabel(cl.session) }}<span v-if="cl.session"> · Code se terminant par {{ cl.session.codeLast4 }}</span>
          · <NuxtLink :class="ui.link" :to="dashboardTabPath('classProjects', '#classe-' + cl.id)">{{ projectsLabel(cl.projectCount) }} de classe</NuxtLink>
        </p>
      </div>
      <div v-if="generatedCodes?.[cl.id]" :class="$style.codeBox">
        <span>Code à fournir à vos élèves</span>
        <div :class="ui.actions">
          <strong :class="$style.code">{{ generatedCodes[cl.id] }}</strong>
          <button type="button" :class="ui.primary" @click="copyCode(cl)">
            {{ copied === cl.session?.id ? 'Copié' : 'Copier le code' }}
          </button>
        </div>
        <p v-if="copyError === cl.session?.id" role="alert" :class="ui.error">Sélectionnez le code pour le copier manuellement.</p>
        <p :class="ui.muted">Notez le code, il ne sera plus affiché après rechargement. En cas de perte, régénérez un code.</p>
      </div>
      <div v-if="cl.session" :class="$style.participants">
        <div :class="ui.row">
          <h4>Participants de la session</h4>
          <span v-if="cl.session.status === 'active' && cl.participants?.length" :class="ui.muted">
            {{ presentCount(cl.participants) }} / {{ cl.participants.length }} en session
          </span>
        </div>
        <div v-if="cl.session.status === 'active' && cl.participants?.length" :class="$style.track" aria-hidden="true">
          <div :style="{ width: presentCount(cl.participants) / cl.participants.length * 100 + '%' }" />
        </div>
        <ul v-if="cl.participants?.length" :class="[ui.list, $style.people]">
          <li v-for="p in cl.participants" :key="p.id">
            <span :class="$style.avatar" aria-hidden="true">{{ voiceInitials(p.displayName) }}</span>
            <strong>{{ p.displayName }}</strong>
            <p :class="ui.muted">{{ projectsLabel(p.projectCount) }}<span v-if="p.joinedAt"> · Session rejointe le {{ date.format(new Date(p.joinedAt)) }} (Paris)</span></p>
            <span v-if="p.leftAt" :class="ui.badge">A quitté la session</span>
            <span v-else-if="cl.session.status === 'active'" :class="ui.success">Dans la session</span>
            <span v-else :class="ui.badge">Session terminée</span>
          </li>
        </ul>
        <p v-else :class="ui.muted">Aucun élève n’a encore rejoint cette session.</p>
      </div>
      <div :class="[ui.actions, $style.session]">
        <label :class="ui.field">Durée
          <select :aria-label="`Durée de session pour ${cl.name}`"
            @change="durations[cl.id] = Number(($event.target as HTMLSelectElement).value)">
            <option v-for="hours in CLASS_SESSION_DURATIONS_HOURS" :key="hours" :value="hours" :selected="hours === duration(cl.id)">{{ hours }} heures</option>
          </select>
        </label>
        <button type="button" :class="ui.primary" @click="emit('generate', cl.id, duration(cl.id))">
          {{ cl.session ? 'Régénérer un code' : 'Générer un code de session' }}
        </button>
        <button v-if="cl.session" type="button" :class="ui.secondary"
          @click="emit('toggle', cl.id, cl.session.id, cl.session.status !== 'active', duration(cl.id))">
          {{ cl.session.status === 'active' ? 'Désactiver la session' : 'Activer la session' }}
        </button>
        <button v-if="cl.session?.status === 'active'" type="button" :class="ui.secondary"
          @click="emit('openVoice', cl.id, cl.session.id)">Ouvrir le canal vocal (optionnel)</button>
      </div>
      <p v-if="cl.session?.status === 'active'" :class="ui.muted">
        Le canal vocal est <strong>strictement optionnel</strong>. Il s’ouvre dans une fenêtre séparée et demande le micro uniquement à la jonction.
        Aucun enregistrement. Désactiver la session ou régénérer le code ferme le canal pour tout le monde.
      </p>
      <details :class="$style.manage">
        <summary :class="ui.link">Gérer la classe</summary>
        <form :class="[ui.actions, $style.edit]" @submit.prevent="emit('rename', cl.id, renames[cl.id] ?? cl.name)">
          <label :class="ui.field">Nouveau nom
            <input v-model="renames[cl.id]" :placeholder="cl.name" :aria-label="`Renommer ${cl.name}`" required minlength="2" maxlength="120" />
          </label>
          <button type="submit" :class="ui.secondary">Renommer</button>
          <button type="button" :class="[ui.secondary, $style.danger]" @click="emit('remove', cl.id)">Supprimer la classe</button>
        </form>
        <p :class="ui.muted">La suppression désactive la session. Les projets des élèves restent sur leurs comptes.</p>
      </details>
    </article>
    <section :class="ui.panel">
      <div>
        <h3 :class="ui.title">Nouvelle classe</h3>
        <p v-if="!classes.length" :class="ui.muted">Créez une classe, puis générez un code de session à fournir à vos élèves.</p>
      </div>
      <form :class="[ui.actions, $style.edit]" @submit.prevent="emit('create', newClass); newClass = ''">
        <label :class="ui.field">Nom de la classe
          <input v-model="newClass" placeholder="Nom de la classe" minlength="2" maxlength="120" required />
        </label>
        <button :class="ui.primary">Créer la classe</button>
      </form>
    </section>
  </div>
</template>

<style module>
.codeBox, .participants { display: grid; gap: 8px; }
.code { color: var(--saas-link); font-size: clamp(18px, 4vw, 24px); letter-spacing: .1em; user-select: all; }
.participants h4 { font-size: 13px; font-weight: 600; }
.track { border-radius: 999px; background: var(--dash-divider); }
.track > div { height: 8px; border-radius: inherit; background: #14b8a6; }
ul.people > li { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; gap: 2px 14px; padding: 28px 0; }
.people > li:first-child { padding-top: 20px; }
.people > li:last-child { padding-bottom: 12px; }
.people strong { font-weight: 600; }
.avatar { grid-row: span 2; border-radius: 999px; background: #14b8a6; color: white; text-align: center; font-weight: 700; }
.people p { grid-column: 2; }
.people li > span:last-child { grid-column: 3; grid-row: 1 / 3; }
form.edit, div.session { align-items: end; }
.edit label { flex: 1 1 220px; }
.manage { padding-top: 16px; border-top: 1px solid var(--dash-divider); }
.manage summary { cursor: pointer; }
.manage .edit { margin-block: 12px; }
.manage .danger { color: var(--saas-error); }
@media (max-width: 800px) {
  .participants { gap: 6px; }
  .track > div { background: var(--dash-accent); }
  .people { margin-top: 6px; border-top: 1px solid var(--dash-divider); }
  ul.people > li, .people > li:first-child { grid-template-columns: 38px minmax(0, 1fr); gap: 6px 10px; padding: 12px 0; }
  .people > li:last-child { padding-bottom: 0; }
  .people p, .people li > span:last-child { grid-column: 1 / -1; grid-row: auto; }
  .avatar { grid-row: auto; font-size: 12px; background: var(--dash-soft); color: var(--saas-link); }
  .session > * { flex: 1 1 140px; }
  .edit label { flex-basis: 100%; }
  .edit button { flex-grow: 1; }
}
</style>
