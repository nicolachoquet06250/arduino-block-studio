<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed, ref, watch } from 'vue'
import ui from '~/assets/css/dashboard.module.css'

interface AdminProject {
  id: number
  name: string
  visibility: string
  classId: number | null
  updatedAt: string | null
  ownerEmail?: string
}

const props = defineProps<{ projects: AdminProject[], query: string }>()
defineEmits<{ clear: [] }>()
const expanded = ref<number>()
watch(() => props.query, () => { expanded.value = undefined })
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' })
const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short', timeZone: 'Europe/Paris' })
function visibility(p: AdminProject) {
  if (p.visibility === 'partage_lecture') return 'Partagé en lecture'
  if (p.visibility === 'prive') return 'Privé'
  return p.visibility || 'Visibilité inconnue'
}
const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '')
const results = computed(() => {
  const needle = normalize(props.query.trim())
  if (!needle) return props.projects
  return props.projects.filter(p => normalize([
    p.id, p.name, p.ownerEmail, visibility(p), p.classId == null ? '' : 'classe ' + p.classId,
  ].join(' ')).includes(needle))
})
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Projets &amp; contenu</AdminViewTitle>
      <p :class="ui.subtitle">
        {{ projects.length.toLocaleString('fr-FR') }} projet{{ projects.length > 1 ? 's' : '' }} cloud · suivi des projets privés, partagés et de classe
      </p>
    </div>
    <div :class="ui.panel">
      <h3 :class="[ui.title, $style.mobile]">Projets</h3>
      <div v-if="query.trim()" :class="ui.row">
        <p :class="ui.muted">Résultats pour « {{ query }} »</p>
        <button type="button" :class="ui.link" @click="$emit('clear')">Effacer la recherche</button>
      </div>
      <p v-if="!results.length" :class="ui.muted" role="status">
        {{ projects.length ? 'Aucun projet ne correspond à cette recherche.' : 'Aucun projet cloud.' }}
      </p>
      <ul v-else :class="$style.list">
        <li v-for="project in results" :key="project.id">
          <div>
            <strong>{{ project.name }}</strong>
            <p :class="ui.muted">
              {{ project.ownerEmail || 'Propriétaire inconnu' }}
              <template v-if="project.updatedAt"> · modifié le {{ date.format(new Date(project.updatedAt)) }}</template>
            </p>
          </div>
          <div :class="[ui.actions, $style.actions]">
            <span v-if="project.classId != null" :class="ui.badge">Classe</span>
            <span v-else-if="project.visibility === 'partage_lecture'" :class="[ui.badge, $style.shared]">Partagé</span>
            <span v-else :class="[ui.badge, $style.private]">{{ visibility(project) }}</span>
            <button type="button" :class="ui.secondary" :aria-expanded="expanded === project.id"
              @click="expanded = expanded === project.id ? undefined : project.id">
              {{ expanded === project.id ? 'Fermer' : 'Voir' }}
            </button>
          </div>
          <p v-if="expanded === project.id" :class="ui.muted">
            Projet n° {{ project.id }} · {{ visibility(project) }}
            <template v-if="project.classId != null"> · classe n° {{ project.classId }}</template>
            <template v-if="project.updatedAt"> · dernière modification à {{ time.format(new Date(project.updatedAt)) }} (Paris)</template>
          </p>
        </li>
      </ul>
    </div>
  </section>
</template>

<style module>
.mobile { display: none; }
.list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 16px; padding-block: 30px; }
.list li + li { border-top: 1px solid var(--dash-divider); }
.list li:first-child { padding-top: 14px; }
.list li:last-child { padding-bottom: 14px; }
.list strong { font-weight: 600; }
.list li > p { grid-column: 1 / -1; }
.list .actions { gap: 16px; }
.actions .shared { background: light-dark(#e0f2fe, #082f49); color: light-dark(#075985, #7dd3fc); }
.actions .private { background: light-dark(#e2e8f0, #1b2740); color: light-dark(#475569, #a8b8cc); }
@media (min-width: 801px) {
  .actions button { padding: 8px 16px; min-height: 38px; }
}
@media (max-width: 800px) {
  .mobile { display: block; }
  .list li { grid-template-columns: minmax(0, 1fr); gap: 6px; padding-block: 12px; }
  .list li:first-child { padding-top: 0; }
  .list li:last-child { padding-bottom: 0; }
  .list p { font-size: 12.5px; line-height: 18px; }
  .list strong { display: block; margin-bottom: 6px; }
  .list .actions { gap: 8px; }
  .actions span, .actions .shared { background: var(--admin-badge); color: var(--admin-label); }
  .actions .private { background: light-dark(#f1f5f9, #1b2740); }
}
</style>
