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
const error = ref(''); const info = ref('')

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
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Éditeur momentanément indisponible.'
  }
}
onMounted(load)
async function saveDraft(): Promise<boolean> {
  busy.value = true; error.value = ''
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
  } finally { busy.value = false }
}
async function publish() {
  if (!window.confirm(`Publier « ${props.label} » ? La page publique ${props.publicPath} affichera immédiatement cette version.`)) return
  if (dirty.value && !await saveDraft()) return
  busy.value = true; error.value = ''
  try {
    const res = await $fetch<any>(`/api/admin/legal-pages/${props.slug}/publish`, { method: 'POST' })
    applyPage(res.page, false)
    info.value = `Publié : version ${res.page.version} en ligne sur ${props.publicPath}.`
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Publication refusée.'
  } finally { busy.value = false }
}
async function upload(file: File) {
  uploading.value = true; error.value = ''
  try {
    const form = new FormData()
    form.append('file', file)
    form.append('alt', file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '))
    const res = await $fetch<any>('/api/admin/legal-images', { method: 'POST', body: form })
    await loadImages()
    info.value = `Image « ${res.image.filename} » téléversée : placez-la depuis « Images locales ».`
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Téléversement refusé.'
  } finally { uploading.value = false }
}
async function deleteImage(image: LegalEditorImage) {
  if (!window.confirm(`Supprimer définitivement l'image « ${image.filename} » ?`)) return
  error.value = ''
  try {
    await $fetch(`/api/admin/legal-images/${image.id}`, { method: 'DELETE' })
    await loadImages()
    info.value = `Image « ${image.filename} » supprimée.`
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Suppression refusée.'
  }
}
</script>
<template>
  <section :class="$style.panel" :aria-label="`Éditeur ${label}`">
    <div :class="$style.head">
      <div>
        <h2 :class="$style.title">{{ label }}</h2>
        <p :class="$style.muted">
          Page publique <a :href="publicPath" target="_blank" rel="noopener noreferrer">{{ publicPath }} ↗</a>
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
  </section>
</template>
<style module>
.panel { display: grid; gap: 16px; align-content: start; }
.head { display: flex; flex-wrap: wrap; gap: 16px; align-items: start; justify-content: space-between; }
.title { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
.muted { color: var(--saas-muted, #94a3b8); margin-top: 6px; line-height: 1.55; }
.muted a { color: var(--saas-link, #5eead4); }
.actions { display: flex; flex-wrap: wrap; gap: 10px; }
.actions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 18px; min-height: 46px; font-weight: 750; color: var(--saas-fg, #f1f5f9); }
.actions button:disabled { opacity: .45; cursor: not-allowed; }
.primary { background: var(--saas-primary, #00979d) !important; color: #fff !important; border-color: transparent !important; }
.meta { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 14px; }
.meta label { display: grid; gap: 6px; color: var(--saas-label, #cbd5e1); font-weight: 650; font-size: 13.5px; }
.meta input { background: var(--saas-input, #0f172a); border: 1px solid var(--saas-input-line, #334155); border-radius: 8px; padding: 11px 14px; color: var(--saas-fg, #f1f5f9); min-height: 46px; }
.error { color: var(--saas-error, #fca5a5); }
.info { color: var(--saas-link, #5eead4); }
@media (max-width: 760px) { .meta { grid-template-columns: 1fr; } }
</style>
