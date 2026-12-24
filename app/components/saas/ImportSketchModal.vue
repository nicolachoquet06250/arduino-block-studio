<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { reconstructSketchImport, SKETCH_IMPORT_MAX_BYTES } from '~/services/sketchImport'

// Modale d'import .ino / .hex du dashboard (demande Nicolas 2026-12-18) :
// un seul champ fichier stylisé, accept .ino/.hex, un fichier unique,
// routage par extension. Droits Maker / Classe & Pro / propriétaire
// uniquement (Découverte refusé ici et revérifié côté serveur). Toute
// erreur de lecture, d'extension, de décompilation ou de reconstitution
// s'affiche clairement dans la modale, sans projet partiel créé : la
// création cloud n'a lieu qu'après reconstruction complète.
const props = defineProps<{ canImport: boolean, planName?: string }>()
const emit = defineEmits<{
  close: []
  imported: [result: { name: string, blockCount: number, warnings: string[], scope?: string }]
}>()
const file = ref<File | null>(null)
const error = ref('')
const importing = ref(false)
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal?.())
onBeforeUnmount(() => dialog.value?.close?.())

function onFileChange(event: Event) {
  const field = event.target as HTMLInputElement
  error.value = ''
  if (field.files && field.files.length > 1) {
    file.value = null
    error.value = 'Un seul fichier à la fois : choisissez un unique fichier .ino ou .hex. Aucun projet n’a été créé.'
    return
  }
  file.value = field.files?.[0] ?? null
}
function close() {
  if (!importing.value) emit('close')
}
async function submit() {
  error.value = ''
  if (!props.canImport) {
    error.value = `Import .ino/.hex réservé aux plans Maker et Classe & Pro (plan actuel : ${props.planName || 'Découverte'}). Aucun projet n'a été créé.`
    return
  }
  if (!file.value) {
    error.value = 'Choisissez d’abord un fichier .ino ou .hex.'
    return
  }
  const chosen = file.value
  if (chosen.size > SKETCH_IMPORT_MAX_BYTES) {
    error.value = `Fichier trop volumineux : « ${chosen.name} » dépasse 2 Mo. Aucun projet n'a été créé.`
    return
  }
  importing.value = true
  try {
    let source: string
    try {
      source = await chosen.text()
    } catch {
      error.value = `Fichier illisible : impossible de lire « ${chosen.name} ». Vérifiez le fichier puis réessayez. Aucun projet n'a été créé.`
      return
    }
    const reconstruction = reconstructSketchImport(chosen.name, source)
    if (!reconstruction.ok) {
      error.value = reconstruction.error
      return
    }
    const result = await $fetch<any>('/api/me/projects', {
      method: 'POST',
      body: { name: reconstruction.name, content: reconstruction.content, importSketch: true },
    })
    emit('imported', {
      name: reconstruction.name, blockCount: reconstruction.blockCount,
      warnings: reconstruction.warnings, scope: result?.scope,
    })
  } catch (cause: any) {
    error.value = `Import impossible : ${cause?.data?.statusMessage ?? 'le projet n’a pas pu être créé côté serveur.'} Aucun projet partiel n'a été créé.`
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <dialog ref="dialog" :class="$style.overlay" aria-labelledby="import-sketch-title" @cancel.prevent="close" @click.self="close">
    <section :class="$style.dialog">
      <div :class="$style.header">
        <h2 id="import-sketch-title" :class="$style.title">Importer .ino / .hex</h2>
        <button type="button" aria-label="Fermer l’import" :class="$style.close" :disabled="importing" @click="close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
      <p :class="$style.hint">
        Choisissez un sketch Arduino <strong>.ino</strong> ou un firmware <strong>.hex</strong> :
        le code est reconstitué en blocs et un nouveau projet cloud est créé.
        Si la décompilation ou la reconstitution échoue, l’erreur s’affiche ici et aucun projet partiel n’est créé.
      </p>
      <p v-if="!canImport" :class="$style.error" role="alert">
        Import .ino/.hex réservé aux plans Maker et Classe &amp; Pro (plan actuel : {{ planName || 'Découverte' }}).
      </p>
      <form :class="$style.form" @submit.prevent="submit">
        <label :class="$style.fileLabel" for="dashboard-import-sketch-file">Fichier à importer (.ino ou .hex, un seul fichier)</label>
        <input
          id="dashboard-import-sketch-file" type="file" accept=".ino,.hex"
          aria-label="Importer un fichier .ino ou .hex" :class="$style.fileInput"
          :disabled="!canImport || importing" @change="onFileChange"
        >
        <p v-if="file" :class="$style.fileName" role="status">Fichier choisi : {{ file.name }}</p>
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <div :class="$style.actions">
          <button type="button" :class="$style.secondary" :disabled="importing" @click="close">Annuler</button>
          <button type="submit" :class="$style.primary" :disabled="!canImport || importing">
            {{ importing ? 'Reconstitution en cours…' : 'Importer le fichier' }}
          </button>
        </div>
      </form>
    </section>
  </dialog>
</template>

<style module>
.overlay { inset: 0; width: 100%; max-width: none; height: 100%; max-height: none; border: 0; padding: 16px; background: transparent; }
.overlay[open] { display: grid; place-items: center; }
.overlay::backdrop { background: rgb(2 6 23 / .72); backdrop-filter: blur(4px); }
.dialog { width: 100%; max-width: 560px; max-height: calc(100dvh - 32px); overflow-y: auto; display: grid; gap: 14px; padding: 22px; background: var(--saas-card, #111a2e); color: var(--saas-fg, #f1f5f9); border: 1px solid var(--saas-line, #1e293b); border-radius: 16px; box-shadow: 0 25px 50px -12px rgb(0 0 0 / .45); font-family: Inter, system-ui, sans-serif; }
.header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.title { font-size: 20px; font-weight: 800; }
.close { color: var(--saas-muted, #94a3b8); background: transparent; border: 0; cursor: pointer; padding: 8px; min-width: 40px; min-height: 40px; }
.close:hover { color: var(--saas-fg, #f1f5f9); }
.hint { color: var(--saas-muted, #94a3b8); line-height: 1.55; font-size: 14.5px; }
.form { display: grid; gap: 12px; }
.fileLabel { font-weight: 700; color: var(--saas-label, #cbd5e1); font-size: 14.5px; }
/* Champ fichier stylisé dans l'UI (visible, jamais masqué) : zone en
   pointillés + bouton natif recoloré via ::file-selector-button. */
.fileInput { width: 100%; padding: 18px 14px; border: 1.5px dashed var(--saas-input-line, #334155); border-radius: 12px; background: var(--saas-input, #0f172a); color: var(--saas-fg, #f1f5f9); font-size: 14.5px; cursor: pointer; }
.fileInput:hover { border-color: #2dd4bf; }
.fileInput:focus-visible { outline: 2px solid #2dd4bf; outline-offset: 2px; }
.fileInput::file-selector-button { background: #00979d; color: #fff; font-weight: 800; border: 0; border-radius: 9px; padding: 10px 16px; margin-right: 14px; cursor: pointer; font: inherit; }
.fileInput::file-selector-button:hover { background: #00b3ba; }
.fileInput:disabled { opacity: .5; cursor: not-allowed; }
.fileName { color: var(--saas-link, #5eead4); font-size: 14px; overflow-wrap: anywhere; }
.error { color: var(--saas-error, #fca5a5); border-left: 3px solid var(--saas-error, #fca5a5); padding: 4px 0 4px 12px; line-height: 1.55; font-size: 14.5px; overflow-wrap: anywhere; }
.actions { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; margin-top: 4px; }
.primary { background: #00979d; color: #fff; font-weight: 800; border: 0; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.primary:disabled { opacity: .5; cursor: not-allowed; }
.secondary { background: transparent; color: var(--saas-label, #cbd5e1); font-weight: 700; border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.secondary:disabled { opacity: .5; cursor: not-allowed; }
</style>
