<script setup lang="ts">
// Une page d'éditeur par page légale (SPEC-84) : titre/sous-titre +
// éditeur markdown WYSIWYG (markdown + aperçu côte à côte), sauvegarde
// du brouillon et publication explicite. Propriétaire uniquement : le
// serveur refuse les autres rôles (capacité legal_pages), l'onglet n'est
// même pas proposé aux autres administrateurs.
import { onMounted, ref } from 'vue'
import type { LegalEditorImage } from './LegalMarkdownEditor.vue'

const props = defineProps<{ slug: string, label: string, publicPath: string, readOnly?: boolean }>()
const title = ref(''); const subtitle = ref(''); const markdown = ref('')
const images = ref<LegalEditorImage[]>([])
const version = ref(0); const publishedAt = ref<string | null>(null)
const dirty = ref(false); const unpublished = ref(false)
const busy = ref(false); const uploading = ref(false)
// Loader plein écran (SPEC-88) : libellé de l'action légale en cours,
// overlay partagé avec le reste de l'administration.
const pendingLabel = ref('')
const error = ref(''); const info = ref('')
const history = ref<any[]>([]); const acceptances = ref<any[]>([])
const viewedVersion = ref<any>(null)

function applyPage(page: any, hasUnpublishedChanges: boolean) {
  title.value = page.draftTitle; subtitle.value = page.draftSubtitle
  markdown.value = page.draftMarkdown; version.value = page.version
  publishedAt.value = page.publishedAt; unpublished.value = hasUnpublishedChanges
  dirty.value = false
}
async function loadImages() {
  images.value = (await $fetch<any>('/api/admin/legal-images')).images ?? []
}
async function load() {
  error.value = ''
  try {
    const res = await $fetch<any>(`/api/admin/legal-pages/${props.slug}`)
    applyPage(res.page, res.hasUnpublishedChanges)
    await loadImages()
    history.value = (await $fetch<any>(`/api/admin/legal-pages/${props.slug}/history`)).versions ?? []
    if (props.slug === 'cgv')
      acceptances.value = (await $fetch<any>('/api/admin/legal-acceptances')).acceptances ?? []
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Éditeur momentanément indisponible.'
  }
}
onMounted(load)
async function saveDraft(): Promise<boolean> {
  busy.value = true; pendingLabel.value = `Enregistrement du brouillon « ${props.label} » en cours…`; error.value = ''
  try {
    const res = await $fetch<any>(`/api/admin/legal-pages/${props.slug}`, {
      method: 'PUT', body: { title: title.value, subtitle: subtitle.value, markdown: markdown.value },
    })
    applyPage(res.page, true)
    info.value = 'Brouillon enregistré. La page publique ne change qu’à la publication.'
    return true
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Enregistrement refusé.'
    return false
  } finally { busy.value = false; pendingLabel.value = '' }
}
async function publish() {
  if (!window.confirm(`Publier « ${props.label} » ? La page publique ${props.publicPath} affichera immédiatement cette version.`)) return
  if (dirty.value && !await saveDraft()) return
  busy.value = true; pendingLabel.value = `Publication de « ${props.label} » en cours…`; error.value = ''
  try {
    const res = await $fetch<any>(`/api/admin/legal-pages/${props.slug}/publish`, { method: 'POST' })
    applyPage(res.page, false)
    info.value = `Publié : version ${res.page.version} en ligne sur ${props.publicPath}.`
    history.value = (await $fetch<any>(`/api/admin/legal-pages/${props.slug}/history`)).versions ?? []
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Publication refusée.'
  } finally { busy.value = false; pendingLabel.value = '' }
}
async function viewVersion(v: any) {
  try {
    viewedVersion.value = (await $fetch<any>(`/api/admin/legal-pages/${props.slug}/history/${v.version}`)).version
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Version introuvable.' }
}
async function restore(v: any) {
  if (!window.confirm(`Restaurer la version ${v.version} en brouillon ? La version publiée actuelle reste en ligne jusqu’à une republication explicite.`)) return
  busy.value = true; pendingLabel.value = `Restauration de la version ${v.version} en brouillon en cours…`; error.value = ''
  try {
    const res = await $fetch<any>(`/api/admin/legal-pages/${props.slug}/restore`, { method: 'POST', body: { version: v.version } })
    applyPage(res.page, true)
    info.value = `Version ${v.version} restaurée en brouillon : relisez l’aperçu puis publiez pour la remettre en vigueur.`
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Restauration refusée.' }
  finally { busy.value = false; pendingLabel.value = '' }
}
async function upload(file: File) {
  uploading.value = true; pendingLabel.value = 'Téléversement de l’image en cours…'; error.value = ''
  try {
    const form = new FormData()
    form.append('file', file)
    form.append('alt', file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '))
    const res = await $fetch<any>('/api/admin/legal-images', { method: 'POST', body: form })
    await loadImages()
    info.value = `Image « ${res.image.filename} » téléversée : placez-la depuis « Images locales ».`
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Téléversement refusé.'
  } finally { uploading.value = false; pendingLabel.value = '' }
}
async function deleteImage(image: LegalEditorImage) {
  if (!window.confirm(`Supprimer définitivement l'image « ${image.filename} » ?`)) return
  pendingLabel.value = 'Suppression de l’image en cours…'; error.value = ''
  try {
    await $fetch(`/api/admin/legal-images/${image.id}`, { method: 'DELETE' })
    await loadImages()
    info.value = `Image « ${image.filename} » supprimée.`
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Suppression refusée.'
  } finally { pendingLabel.value = '' }
}
</script>
<template>
  <section :class="$style.panel" :aria-label="`Éditeur ${label}`" :aria-busy="!!pendingLabel" :inert="!!pendingLabel || undefined">
    <div :class="$style.head">
      <div>
        <h2 :class="$style.title">{{ label }}</h2>
        <p :class="$style.muted">
          Page publique <NuxtLink :to="publicPath" target="_blank" rel="noopener noreferrer">{{ publicPath }} ↗</NuxtLink>
          · version publiée {{ version || '—' }}<template v-if="publishedAt"> le {{ new Date(publishedAt).toLocaleString('fr-FR') }}</template>
          · <strong v-if="dirty">modifications non enregistrées</strong>
          <strong v-else-if="unpublished">brouillon non publié</strong>
          <span v-else>brouillon = version publiée</span>
        </p>
      </div>
      <div v-if="!readOnly" :class="$style.actions">
        <button type="button" :disabled="busy || !dirty" @click="saveDraft">Enregistrer le brouillon</button>
        <button type="button" :class="$style.primary" :disabled="busy" @click="publish">Publier</button>
      </div>
    </div>
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info" role="status">{{ info }}</p>
    <div :class="$style.meta">
      <label>Titre de la page<input v-model="title" type="text" maxlength="160" :readonly="readOnly" @input="dirty = true"></label>
      <label>Sous-titre<input v-model="subtitle" type="text" maxlength="300" :readonly="readOnly" @input="dirty = true"></label>
    </div>
    <LegalMarkdownEditor v-model="markdown" :images="images" :uploading="uploading" :label="label" :read-only="readOnly"
      @update:model-value="dirty = true" @upload="upload" @delete-image="deleteImage" />
    <section :class="$style.history" aria-label="Historique des versions publiées">
      <h3>Historique des versions publiées</h3>
      <p :class="$style.muted">Chaque publication est conservée telle quelle, jamais écrasée. Restaurer recharge une ancienne version en brouillon, à republier explicitement.</p>
      <ul :class="$style.historyList">
        <li v-for="v in history" :key="v.version">
          <strong>Version {{ v.version }}</strong>
          <span>{{ v.publishedAt ? new Date(v.publishedAt).toLocaleString('fr-FR') : '—' }} · {{ v.chars }} caractères{{ v.version === version ? ' · en vigueur' : '' }}</span>
          <button type="button" @click="viewVersion(v)">Voir</button>
          <button v-if="!readOnly && v.version !== version" type="button" :disabled="busy" @click="restore(v)">Restaurer en brouillon</button>
        </li>
      </ul>
      <div v-if="viewedVersion" :class="$style.viewed">
        <h4>Version {{ viewedVersion.version }} — {{ viewedVersion.title }}</h4>
        <pre>{{ viewedVersion.markdown }}</pre>
        <button type="button" @click="viewedVersion = null">Fermer</button>
      </div>
    </section>
    <section v-if="slug === 'cgv'" :class="$style.history" aria-label="Acceptations des CGV">
      <h3>Acceptations des CGV enregistrées</h3>
      <p v-if="!acceptances.length" :class="$style.muted">Aucune acceptation enregistrée pour le moment : chaque souscription ou changement de plan enregistrera l’utilisateur, la version acceptée, l’horodatage et la session Checkout.</p>
      <ul v-else :class="$style.historyList">
        <li v-for="a in acceptances" :key="a.id">
          <strong>{{ a.email ?? `utilisateur #${a.userId}` }}</strong>
          <span>CGV version {{ a.legalVersion }} · {{ new Date(a.acceptedAt).toLocaleString('fr-FR') }} · {{ a.planCode }} {{ a.billingPeriod }}<template v-if="a.checkoutSessionId"> · session {{ a.checkoutSessionId }}</template></span>
        </li>
      </ul>
    </section>
  </section>
  <AdminActionLoader :label="pendingLabel" />
</template>
<style module>
.panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; }
.head { display: flex; flex-wrap: wrap; gap: 16px; align-items: start; justify-content: space-between; }
.title { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
.muted { color: var(--saas-muted, var(--abs-muted)); margin-top: 6px; line-height: 1.55; }
.muted a { color: var(--saas-link, var(--abs-accent-soft)); }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
.actions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 18px; min-height: 46px; font-weight: 750; color: var(--saas-fg, var(--abs-text)); }
.actions button:disabled { opacity: .45; cursor: not-allowed; }
.primary { background: var(--saas-primary, var(--abs-brand)) !important; color: var(--abs-on-accent) !important; border-color: transparent !important; }
.meta { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 14px; }
.meta label { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); gap: 6px; color: var(--saas-label, var(--abs-line)); font-weight: 650; font-size: 13.5px; }
.meta input { min-width: 0; width: 100%; background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 8px; padding: 11px 14px; color: var(--saas-fg, var(--abs-text)); min-height: 46px; }
.error { color: var(--saas-error, #fca5a5); }
.info { color: var(--saas-link, var(--abs-accent-soft)); }
.history { display: grid; gap: 10px; border-top: 1px solid var(--saas-line, var(--abs-line)); padding-top: 18px; }
.historyList { display: grid; list-style: none; }
.historyList li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 11px 4px; }
.historyList span { color: var(--saas-muted, var(--abs-muted)); overflow-wrap: anywhere; }
.historyList button, .viewed button { color: var(--saas-link, var(--abs-accent-soft)); text-decoration: underline; font-weight: 650; min-height: 36px; }
.viewed { display: grid; gap: 10px; }
.viewed pre { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-line, var(--abs-line)); border-radius: 10px; padding: 14px 16px; overflow: auto; max-height: 420px; white-space: pre-wrap; font-size: 13px; }
@media (max-width: 760px) { .meta { grid-template-columns: 1fr; } }
</style>
