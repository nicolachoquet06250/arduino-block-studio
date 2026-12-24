<script setup lang="ts">
import { ref } from 'vue'
import { useProjectsStore } from '~/stores/projects'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { parseIno, type InoImportResult } from '~/services/inoImport'
import { parseHex, type HexImportResult } from '~/services/hexImport'

const projects = useProjectsStore()
const access = useEditorAccessStore()
const name = ref('')
const renameId = ref<string | null>(null)
const renameValue = ref('')
const deleteCandidate = ref<string | null>(null)
const inputFile = ref<HTMLInputElement | null>(null)
const sketchFile = ref<HTMLInputElement | null>(null)
const message = ref('')

type ImportPreview =
  | { kind: 'ino'; fileName: string; source: string; report: InoImportResult }
  | { kind: 'hex'; fileName: string; source: string; result: HexImportResult }
const importPreview = ref<ImportPreview | null>(null)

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
/**
 * Import `.ino` / `.hex` (SPEC-66 / SPEC-67) : un seul champ fichier
 * acceptant les deux extensions (demande Nicolas 2026-12-18), le
 * comportement suit l'extension du fichier choisi (.ino → import sketch,
 * .hex → import firmware), uniquement à la création de projet, avec
 * prévisualisation.
 */
async function importSketchFile(event: Event) {
  // Import .ino/.hex : Maker et Classe & Pro (grille tarifaire), jamais
  // en démo ni en Découverte. Garde ici en plus des boutons désactivés.
  if (!access.rights.importSketch) {
    projects.error = access.demo
      ? 'Mode démo : connectez-vous ou créez un compte pour importer un fichier .ino/.hex (plans Maker et Classe & Pro).'
      : `L'import .ino/.hex est réservé aux plans Maker et Classe & Pro (plan actuel : ${access.rights.label}).`
    ;(event.target as HTMLInputElement).value = ''
    return
  }
  const field = event.target as HTMLInputElement
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0] ?? ''
  if (extension !== '.ino' && extension !== '.hex') {
    projects.error = extension
      ? `Extension non supportée : « ${extension} ». Choisissez un fichier .ino ou .hex.`
      : 'Extension non supportée : le fichier doit porter l’extension .ino ou .hex.'
    importPreview.value = null
    return
  }
  const kind = extension === '.ino' ? 'ino' : 'hex'
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('Fichier trop volumineux (maximum 2 Mo).')
    const source = await file.text()
    if (kind === 'ino') {
      const report = parseIno(source)
      if (report.error) {
        projects.error = report.error
        importPreview.value = null
        return
      }
      importPreview.value = { kind, fileName: file.name, source, report }
    } else {
      const result = parseHex(source)
      importPreview.value = { kind, fileName: file.name, source, result }
    }
    projects.error = ''
  } catch (cause) {
    projects.error = cause instanceof Error ? cause.message : String(cause)
    importPreview.value = null
  }
}
function confirmImport() {
  const preview = importPreview.value
  if (!preview) return
  const created = preview.kind === 'ino'
    ? projects.createProjectFromIno(preview.source, preview.fileName)
    : projects.createProjectFromHex(preview.source, preview.fileName)
  if (created) {
    message.value = preview.kind === 'ino'
      ? `Projet importé depuis ${preview.fileName} et ouvert.`
      : `Projet importé depuis ${preview.fileName} et ouvert.`
    importPreview.value = null
  }
}
function cancelImport() {
  importPreview.value = null
}
async function openCloud(id: number) {
  if (await projects.openCloudProject(id)) message.value = 'Projet cloud ouvert.'
}
async function importLocals() {
  const result = await projects.importLocalProjects()
  if (result) message.value = `${result.imported} projet(s) importé(s) dans le cloud.`
}
async function pushLocal(id: string) {
  if (await projects.pushLocalToCloud(id)) message.value = 'Projet envoyé dans le cloud.'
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
          {{ access.demo ? 'Projets temporaires' : 'Mes projets' }}
        </h3>
        <button type="button" aria-label="Fermer les projets" :class="$style.close" @click="projects.close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>

      <p v-if="access.demo" :class="$style.hint">Ces essais disparaissent quand vous quittez ou rechargez l’éditeur.</p>
      <p v-else :class="$style.hint">Projets sauvegardés dans ce navigateur. Les modifications sont enregistrées automatiquement.</p>

      <!-- Éditeur cloud (SPEC-79) -->
      <div :class="$style.cloudBox" aria-label="Projets cloud">
        <div :class="$style.cloudHead">
          <strong><i class="fa-solid fa-cloud" aria-hidden="true" /> Cloud</strong>
          <span :class="$style.hint" role="status">{{ projects.cloudLabel }}<template v-if="projects.cloudUser"> · {{ projects.cloudUser.displayName }} · plan {{ projects.cloudPlanName }}<template v-if="projects.cloudMax !== null"> · {{ projects.cloudProjects.filter(c => !c.classId).length }}/{{ projects.cloudMax }} projets personnels</template></template></span>
          <button v-if="projects.cloudState === 'erreur' || projects.cloudState === 'hors-ligne'" type="button" :class="$style.secondary" @click="projects.retryCloudSync()">Réessayer</button>
        </div>
        <p v-if="projects.classSession?.status === 'active'" role="status">Session à plusieurs active ({{ projects.classSession.className }}) : tout nouveau projet sera enregistré dans cette classe et visible par votre enseignant.</p>
        <p v-if="projects.cloudError" role="alert" :class="$style.warning">{{ projects.cloudError }} <NuxtLink to="/abonnements">Voir les plans</NuxtLink></p>
        <template v-if="projects.cloudUser">
          <div v-if="projects.importProposal && projects.unmappedLocalProjects.length" :class="$style.importProposal" role="region" aria-label="Importer vos projets locaux">
            <p>{{ projects.unmappedLocalProjects.length }} projet(s) de ce navigateur ne sont pas encore dans votre cloud. Les importer sans rien supprimer localement ?</p>
            <div :class="$style.previewActions">
              <button type="button" id="cloud-import-confirm" :class="$style.primary" @click="importLocals">Importer dans le cloud</button>
              <button type="button" id="cloud-import-dismiss" :class="$style.secondary" @click="projects.dismissImportProposal()">Plus tard</button>
            </div>
          </div>
          <div v-if="projects.cloudProjects.length" :class="$style.list" aria-label="Projets cloud du compte">
            <div v-for="cloud in projects.cloudProjects" :key="cloud.id"
              :class="[$style.projectRow, cloud.id === projects.activeCloudId && $style.active]">
              <div :class="$style.projectMeta">
                <strong>{{ cloud.name }}</strong>
                <span :class="$style.hint"><template v-if="cloud.classId">Classe : {{ cloud.className }}</template><template v-else>Cloud</template><template v-if="cloud.updatedAt"> · modifié le {{ new Date(cloud.updatedAt).toLocaleString('fr-FR') }}</template></span>
              </div>
              <div :class="$style.rowActions">
                <span v-if="cloud.id === projects.activeCloudId" :class="$style.current">Actif</span>
                <button v-else type="button" :class="$style.secondary" @click="openCloud(cloud.id)">Ouvrir</button>
              </div>
            </div>
          </div>
          <p v-else :class="$style.hint">Aucun projet cloud pour le moment : créez-en un ou envoyez un projet local ci-dessous.</p>
        </template>
        <p v-else :class="$style.hint">Créez un compte pour sauvegarder et exporter vos prochains projets. <NuxtLink to="/connexion">Se connecter</NuxtLink> · <NuxtLink to="/inscription">Créer un compte</NuxtLink></p>
      </div>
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

      <div :class="$style.importZone" aria-label="Importer un fichier à la création du projet">
        <input ref="sketchFile" type="file" accept=".ino,.hex" aria-label="Importer un fichier .ino ou .hex"
          :class="$style.hiddenInput" @change="importSketchFile" />
        <button type="button" id="project-import-sketch" :class="$style.secondary" :disabled="!access.rights.importSketch" @click="sketchFile?.click()">
          <i class="fa-solid fa-file-import" aria-hidden="true" /> Importer .ino/.hex
        </button>
        <span :class="$style.hint">L’import crée un projet neuf pré-rempli : il n’est proposé qu’ici, à la création.</span>
        <span v-if="!access.rights.importSketch" :class="$style.hint" role="status">{{ access.demo ? 'Mode démo : import .ino/.hex désactivé — connectez-vous ou créez un compte (Maker et Classe & Pro).' : `Import .ino/.hex réservé aux plans Maker et Classe & Pro (plan actuel : ${access.rights.label}).` }}</span>
      </div>

      <div v-if="importPreview" id="import-preview" :class="$style.preview" role="region" aria-label="Aperçu de l’import">
        <h4 :class="$style.previewTitle">Aperçu de l’import — {{ importPreview.fileName }}</h4>
        <template v-if="importPreview.kind === 'ino'">
          <p :class="$style.notice">{{ importPreview.report.translatedCount }} blocs reconstruits.</p>
          <ul v-if="importPreview.report.warnings.length" :class="$style.reportList" aria-label="Avertissements d’import">
            <li v-for="(warning, index) in importPreview.report.warnings" :key="index" :class="$style.warning">
              Ligne {{ warning.line }} — {{ warning.message }}
            </li>
          </ul>
          <ul v-if="importPreview.report.untranslated.length" :class="$style.reportList" aria-label="Lignes non traduisibles">
            <li v-for="(entry, index) in importPreview.report.untranslated" :key="index" :class="$style.warning">
              Ligne {{ entry.line }} — {{ entry.source }} ({{ entry.reason }})
            </li>
          </ul>
          <p v-if="!importPreview.report.untranslated.length && !importPreview.report.warnings.length" :class="$style.notice">
            Toutes les lignes ont été traduites.
          </p>
        </template>
        <template v-else-if="importPreview.result.ok">
          <p :class="$style.notice">Projet « {{ importPreview.result.projectName }} » — {{ importPreview.result.blockCount }} blocs décodés depuis le firmware.</p>
        </template>
        <template v-else>
          <p role="alert" :class="$style.warning">{{ importPreview.result.error }}</p>
        </template>
        <div :class="$style.previewActions">
          <button v-if="importPreview.kind === 'ino' || importPreview.result.ok" type="button" id="import-confirm"
            :class="$style.primary" @click="confirmImport">
            Créer le projet
          </button>
          <button type="button" id="import-cancel" :class="$style.secondary" @click="cancelImport">Annuler</button>
        </div>
      </div>

      <div :class="$style.list" :aria-label="access.demo ? 'Projets temporaires' : 'Projets enregistrés'">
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
              <span v-if="projects.cloudMap[project.id]" :class="$style.current" title="Synchronisé dans le cloud"><i class="fa-solid fa-cloud" aria-hidden="true" /> Cloud</span>
              <button v-else-if="projects.cloudUser" type="button" :class="$style.secondary" @click="pushLocal(project.id)">Envoyer au cloud</button>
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
        <button type="button" v-if="!access.demo" id="project-export" :class="$style.secondary" @click="exportProject">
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
.secondary:disabled { opacity: .45; cursor: not-allowed; }
.footer { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; border-top: 1px solid var(--color-slate-800); padding-top: 12px; }
.hiddenInput { display: none; }
.importZone { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.preview { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--color-slate-700); border-radius: var(--radius-lg); background: var(--color-slate-950); }
.previewTitle { font-size: var(--text-xs); font-weight: var(--font-weight-semibold); color: var(--color-slate-100); }
.reportList { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-xs); list-style: none; }
.cloudBox { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--color-slate-700); border-radius: var(--radius-lg); background: var(--color-slate-950); }
.cloudHead { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: var(--text-xs); color: var(--color-slate-100); }
.cloudHead .hint { flex: 1; }
.cloudBox a { color: var(--color-brand-400); text-decoration: underline; }
.importProposal { display: flex; flex-direction: column; gap: 8px; font-size: var(--text-xs); color: var(--color-slate-200); }
.previewActions { display: flex; gap: 8px; flex-wrap: wrap; }
@media (max-width: 480px) {
  .dialog { padding: 14px; }
  .projectRow { align-items: flex-start; flex-direction: column; }
  .rowActions { width: 100%; justify-content: flex-end; }
  .footer { justify-content: flex-start; }
}
</style>
