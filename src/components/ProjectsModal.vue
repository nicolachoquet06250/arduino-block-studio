<script setup lang="ts">
import { ref } from 'vue'
import { useProjectsStore } from '@/stores/projects'

const projects = useProjectsStore()
const name = ref('')
const renameId = ref<string | null>(null)
const renameValue = ref('')
const deleteCandidate = ref<string | null>(null)
const inputFile = ref<HTMLInputElement | null>(null)
const message = ref('')

function create() {
  if (projects.createProject(name.value)) {
    name.value = ''
    message.value = 'Nouveau projet créé.'
  }
}
function select(id: string) {
  if (projects.selectProject(id)) message.value = 'Projet ouvert.'
}
function startRename(id: string, current: string) {
  renameId.value = id
  renameValue.value = current
}
function commitRename() {
  if (renameId.value && projects.renameProject(renameId.value, renameValue.value)) {
    renameId.value = null
    message.value = 'Projet renommé.'
  }
}
function remove(id: string) {
  if (deleteCandidate.value !== id) {
    deleteCandidate.value = id
    return
  }
  if (projects.deleteProject(id)) message.value = 'Projet supprimé.'
  deleteCandidate.value = null
}
async function importFile(event: Event) {
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  if (!file) return
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('Fichier trop volumineux (maximum 2 Mo).')
    if (projects.importProject(await file.text())) message.value = 'Projet importé et ouvert.'
  } catch (cause) {
    projects.error = cause instanceof Error ? cause.message : String(cause)
  } finally {
    field.value = ''
  }
}
function exportProject() {
  const data = projects.exportCurrent()
  if (!data) return
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${(projects.activeProject?.name ?? 'projet').replace(/[^a-z0-9_-]/gi, '_')}.abs.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
  message.value = 'Projet exporté au format JSON.'
}
</script>

<template>
  <div v-if="projects.open" id="projects-modal" :class="$style.overlay" @click.self="projects.close">
    <section role="dialog" aria-modal="true" aria-labelledby="projects-title" :class="$style.dialog">
      <div :class="$style.header">
        <h3 id="projects-title" :class="$style.title">
          <i class="fa-solid fa-folder-open" aria-hidden="true" />
          Mes projets
        </h3>
        <button type="button" aria-label="Fermer les projets" :class="$style.close" @click="projects.close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <p :class="$style.hint">Projets sauvegardés dans ce navigateur. Les modifications sont enregistrées automatiquement.</p>
      <p v-if="projects.error" role="alert" :class="$style.warning">{{ projects.error }}</p>
      <p v-if="message" role="status" :class="$style.notice">{{ message }}</p>

      <form :class="$style.create" @submit.prevent="create">
        <label for="project-new-name" :class="$style.label">Nouveau projet</label>
        <div :class="$style.inline">
          <input id="project-new-name" v-model="name" maxlength="80" placeholder="Nom du projet" :class="$style.input" />
          <button type="submit" id="project-create" :class="$style.primary">
            <i class="fa-solid fa-plus" aria-hidden="true" /> Créer
          </button>
        </div>
      </form>

      <div :class="$style.list" aria-label="Projets enregistrés">
        <div v-for="project in projects.projects" :key="project.id"
          :class="[$style.projectRow, project.id === projects.activeProjectId && $style.active]">
          <div :class="$style.projectMeta">
            <input v-if="renameId === project.id" v-model="renameValue" aria-label="Nouveau nom du projet"
              maxlength="80" :class="$style.input" @keydown.enter.prevent="commitRename" @keydown.esc="renameId = null" />
            <strong v-else>{{ project.name }}</strong>
            <span :class="$style.hint">Modifié le {{ new Date(project.updatedAt).toLocaleString('fr-FR') }}</span>
          </div>
          <div :class="$style.rowActions">
            <button v-if="renameId === project.id" type="button" :class="$style.secondary" @click="commitRename">Valider</button>
            <template v-else>
              <span v-if="project.id === projects.activeProjectId" :class="$style.current">Actif</span>
              <button v-else type="button" :class="$style.secondary" @click="select(project.id)">Ouvrir</button>
              <button type="button" aria-label="Renommer le projet" :class="$style.iconButton" @click="startRename(project.id, project.name)">
                <i class="fa-solid fa-pen" aria-hidden="true" />
              </button>
              <button type="button" :disabled="projects.projects.length <= 1" :class="$style.iconButton"
                :aria-label="deleteCandidate === project.id ? 'Confirmer la suppression du projet' : 'Supprimer le projet'"
                :title="deleteCandidate === project.id ? 'Cliquer à nouveau pour confirmer' : 'Supprimer'"
                @click="remove(project.id)">
                <i class="fa-solid" :class="deleteCandidate === project.id ? 'fa-triangle-exclamation' : 'fa-trash-can'" aria-hidden="true" />
              </button>
            </template>
          </div>
        </div>
      </div>

      <div :class="$style.footer">
        <input ref="inputFile" type="file" accept=".json,.abs.json,application/json" aria-label="Importer un fichier projet"
          :class="$style.hiddenInput" @change="importFile" />
        <button type="button" id="project-import" :class="$style.secondary" @click="inputFile?.click()">
          <i class="fa-solid fa-file-import" aria-hidden="true" /> Importer JSON
        </button>
        <button type="button" id="project-export" :class="$style.secondary" @click="exportProject">
          <i class="fa-solid fa-file-export" aria-hidden="true" /> Exporter JSON
        </button>
        <button type="button" :class="$style.primary" @click="projects.close">Fermer</button>
      </div>
    </section>
  </div>
</template>

<style module>
.overlay {
  position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center;
  background-color: rgb(2 6 23 / .8); padding: 16px; backdrop-filter: blur(4px);
}
.dialog {
  width: 100%; max-width: 640px; max-height: calc(100dvh - 32px); overflow-y: auto;
  display: flex; flex-direction: column; gap: 14px; padding: 20px;
  background-color: var(--color-slate-900); border: 1px solid var(--color-slate-800);
  border-radius: var(--radius-xl); box-shadow: 0 25px 50px -12px rgb(0 0 0 / .25);
}
.header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--color-slate-800); }
.title { display: flex; align-items: center; gap: 8px; color: var(--color-slate-100); font-size: var(--text-sm); font-weight: var(--font-weight-bold); }
.title i { color: var(--color-brand-500); }
.close { color: var(--color-slate-400); }
.close:hover { color: var(--color-slate-100); }
.hint, .label { font-size: var(--text-xs); color: var(--color-slate-400); }
.notice { color: var(--color-emerald-400); font-size: var(--text-xs); }
.warning { color: var(--color-amber-400); font-size: var(--text-xs); }
.create { display: flex; flex-direction: column; gap: 6px; }
.inline { display: flex; gap: 8px; }
.input { min-width: 0; flex: 1; border: 1px solid var(--color-slate-700); border-radius: var(--radius-lg); background: var(--color-slate-950); padding: 8px 10px; font-size: var(--text-xs); }
.input:focus { outline: 1px solid var(--color-brand-500); }
.primary, .secondary { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 8px 12px; border-radius: var(--radius-lg); font-size: var(--text-xs); white-space: nowrap; }
.primary { background: var(--color-brand-600); color: var(--color-white); }
.primary:hover { background: var(--color-brand-500); }
.secondary { border: 1px solid var(--color-slate-700); background: var(--color-slate-800); color: var(--color-slate-200); }
.secondary:hover { background: var(--color-slate-700); }
.list { display: flex; flex-direction: column; gap: 7px; max-height: 40vh; overflow-y: auto; }
.projectRow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px; border: 1px solid var(--color-slate-800); background: var(--color-slate-950); border-radius: var(--radius-lg); }
.projectRow.active { border-color: var(--color-brand-500); }
.projectMeta { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.projectMeta strong { overflow: hidden; text-overflow: ellipsis; font-size: var(--text-xs); font-weight: var(--font-weight-semibold); }
.rowActions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
.current { font-size: 10px; color: var(--color-brand-400); }
.iconButton { padding: 7px; color: var(--color-slate-400); font-size: var(--text-xs); }
.iconButton:hover { color: var(--color-slate-100); }
.iconButton:disabled { opacity: .35; cursor: not-allowed; }
.footer { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; border-top: 1px solid var(--color-slate-800); padding-top: 12px; }
.hiddenInput { display: none; }
@media (max-width: 480px) {
  .dialog { padding: 14px; }
  .projectRow { align-items: flex-start; flex-direction: column; }
  .rowActions { width: 100%; justify-content: flex-end; }
  .footer { justify-content: flex-start; }
}
</style>
