<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ClassSessionParticipation, CloudProjectRow } from '~/services/cloudProjects'
import ui from '~/assets/css/dashboard.module.css'

const props = defineProps<{
  projects: CloudProjectRow[]
  classSession?: ClassSessionParticipation | null
  planName?: string
  canShare?: boolean
  busy?: boolean
  openNew?: boolean
}>()
const emit = defineEmits<{
  create: [sourceId?: number]
  remove: [id: number]
  share: [id: number, shared: boolean]
  import: []
  dismiss: []
}>()
const name = defineModel<string>({ required: true })
const query = ref('')
const nameInput = ref<HTMLInputElement | null>(null)
const createButton = ref<HTMLButtonElement | null>(null)
const showingForm = ref(!props.projects.length || props.classSession?.status === 'active')
const sourceId = ref<number>()
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const filtered = computed(() => {
  const search = normalize(query.value.trim())
  return search ? props.projects.filter(p => normalize([p.name, p.description, p.className].join(' ')).includes(search)) : props.projects
})
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' })
const shared = (p: CloudProjectRow) => p.visibility === 'partage_lecture'

async function showForm(source?: CloudProjectRow) {
  if (sourceId.value !== source?.id) name.value = source ? `Copie de ${source.name}`.slice(0, 160) : ''
  sourceId.value = source?.id
  showingForm.value = true
  await nextTick()
  nameInput.value?.focus()
  nameInput.value?.select()
}
function closeForm() {
  sourceId.value = undefined
  showingForm.value = false
  name.value = ''
  if (props.openNew) emit('dismiss')
  createButton.value?.focus()
}
// L'ancre n'est connue qu'après le rendu serveur.
onMounted(() => { if (props.openNew) void showForm() })
onBeforeUnmount(() => { if (sourceId.value) name.value = '' })
watch(() => props.openNew, open => { if (open) void showForm() })
watch(() => props.projects.length, (count, previous) => {
  if (count > previous) {
    query.value = ''
    if (showingForm.value) closeForm()
  }
})
</script>

<template>
  <section :class="ui.stack">
    <div>
      <h2 :class="ui.pageTitle">Mes projets</h2>
      <p :class="ui.subtitle">
        {{ projects.length }} {{ projects.length > 1 ? 'projets cloud synchronisés' : 'projet cloud synchronisé' }}
        · Sauvegarde automatique dans l’éditeur<span v-if="planName"> ({{ planName }})</span>
      </p>
    </div>
    <p v-if="classSession?.status === 'active'" :class="ui.info" role="status">
      Session à plusieurs active ({{ classSession.className }}) · Votre enseignant verra chaque projet créé ou dupliqué ici ou dans l’éditeur.
      Ces projets ne comptent pas dans votre quota personnel.
    </p>
    <div :class="$style.tools">
      <label :class="[ui.field, $style.search]">
        <span>Recherche</span>
        <input v-model="query" type="search" aria-label="Rechercher dans mes projets" placeholder="Rechercher dans mes projets…" />
      </label>
      <button ref="createButton" type="button" :class="ui.primary" :disabled="busy"
        aria-controls="nouveau-projet" :aria-expanded="showingForm" @click="showForm()">+ Nouveau projet</button>
      <button type="button" :class="ui.secondary" aria-label="Importer .ino / .hex" :disabled="busy" @click="emit('import')">
        Importer
        <img src="/figma-dashboard/ino.svg" alt="" width="20" height="20" />
        <img src="/figma-dashboard/hex.svg" alt="" width="20" height="20" />
      </button>
    </div>
    <form v-show="showingForm" id="nouveau-projet" :class="[ui.actions, $style.creation]"
      @submit.prevent="emit('create', sourceId)" @keydown.esc.prevent="closeForm">
      <label :class="ui.field">
        {{ sourceId ? 'Nom de la copie' : 'Nom du nouveau projet' }}
        <input ref="nameInput" v-model="name" required maxlength="160" placeholder="Nom du nouveau projet" :disabled="busy" />
      </label>
      <button :class="ui.primary" :disabled="busy || !name.trim()">{{ sourceId ? 'Créer la copie' : 'Créer' }}</button>
      <button type="button" :class="ui.secondary" :disabled="busy" @click="closeForm">Annuler</button>
    </form>
    <p v-if="!projects.length" :class="ui.muted">Aucun projet cloud pour le moment.</p>
    <p v-else-if="!filtered.length" :class="ui.muted" role="status">Aucun de vos projets ne correspond à cette recherche.</p>
    <div v-else :class="$style.collection">
      <p :class="[ui.title, $style.mobileTitle]">{{ query.trim() ? 'Résultats de la recherche' : 'Tous mes projets' }}</p>
      <ul :class="$style.grid" aria-label="Liste des projets">
        <li v-for="project in filtered" :key="project.id" :class="$style.project">
          <DashboardProjectPreview :blocks="project.blocks" :class="$style.preview" />
          <h3 :class="$style.name">{{ project.name }}</h3>
          <p :class="$style.meta">
            <span v-if="project.updatedAt">Modifié le {{ date.format(new Date(project.updatedAt)) }}</span>
            <span v-if="project.classId">Classe : {{ project.className }}</span>
            <span v-if="project.description">{{ project.description }}</span>
          </p>
          <span :class="[ui.badge, $style.status, shared(project) && $style.shared]">
            {{ shared(project) ? 'Partagé' : project.classId ? 'Classe' : 'Cloud' }}
          </span>
          <div :class="$style.actions">
            <NuxtLink :class="ui.primary" :to="`/editor/?projet=${project.id}`">Ouvrir</NuxtLink>
            <button type="button" :class="ui.secondary" :disabled="busy" @click="showForm(project)">Dupliquer</button>
            <button v-if="canShare || shared(project)" type="button" :class="ui.secondary" :disabled="busy"
              @click="emit('share', project.id, !shared(project))">{{ shared(project) ? 'Arrêter le partage' : 'Partager' }}</button>
            <button type="button" :class="$style.remove" :disabled="busy" @click="emit('remove', project.id)">Supprimer</button>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style module>
.tools { display: grid; align-items: center; grid-template-columns: minmax(0, 1fr) auto auto; gap: 12px; }
.tools button { display: inline-flex; gap: 8px; }
.search span { visibility: hidden; }
form.creation { align-items: end; }
.creation label { flex: 1 1 220px; }
.mobileTitle { display: none; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 20px; align-items: start; list-style: none; }
.project {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px 10px;
  padding: 24px;
  border: 1px solid var(--saas-line);
  border-radius: 16px;
  background: var(--saas-card);
  overflow-wrap: anywhere;
}
.project > * { grid-column: 1 / -1; }
.project .name { grid-column: 1; font-size: 16px; font-weight: 700; }
.project .status { grid-column: 2; grid-row: 1; justify-self: start; }
.project .preview ~ .status { grid-row: 2; }
.project .shared { color: light-dark(#075985, #7dd3fc); background: light-dark(#e0f2fe, #082f49); }
.meta { color: var(--saas-muted); font-size: 12px; }
.meta:empty { display: none; }
.meta span + span::before { content: ' · '; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.actions > * { padding: 8px 16px; min-height: 36px; font-size: 14px; }
.actions .remove { margin-inline-start: auto; padding-inline: 0; color: var(--saas-muted); font-size: 12px; font-weight: 500; }
.actions .remove:hover { color: var(--saas-error); text-decoration: underline; }
@media (min-width: 801px) and (max-width: 1140px) {
  .grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .tools { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .search { grid-column: 1 / -1; }
  .search span { visibility: visible; }
}
@media (max-width: 800px) {
  .tools { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px; align-items: start; }
  .tools button { padding-inline: 8px; }
  .search { grid-column: 1 / -1; }
  .search span { visibility: visible; }
  .creation label { flex-basis: 100%; }
  .collection { padding: 16px; border: 1px solid var(--saas-line); border-radius: 16px; background: var(--saas-card); }
  .mobileTitle { display: block; margin-bottom: 12px; }
  .grid, .project { grid-template-columns: minmax(0, 1fr); }
  .project { padding: 0; gap: 6px; border: 0; border-radius: 0; background: transparent; }
  .project + .project { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--saas-line); }
  .project .preview { display: none; }
  .project .name { font-size: 14px; font-weight: 600; }
  .meta { font-size: 12.5px; line-height: 18px; }
  .project .status, .project .preview ~ .status { grid-column: 1; grid-row: auto; }
  .project .shared { color: var(--saas-link); background: var(--dash-soft); }
  .actions > * { min-height: 29px; padding: 6px 10px; font-size: 12px; line-height: 17px; border: 0; border-radius: 999px; }
  .actions a { background: var(--dash-soft); color: var(--saas-link); }
  .actions button:not(.remove) { background: var(--dash-sidebar); color: var(--saas-muted); font-weight: 500; }
}
</style>
