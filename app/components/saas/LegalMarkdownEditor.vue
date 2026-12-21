<script setup lang="ts">
// Éditeur markdown WYSIWYG des pages légales (SPEC-84, propriétaire seul).
// Vue par défaut : édition textuelle markdown + aperçu en direct de la
// version interprétée, côte à côte, même rendu sanitisé que la page
// client (renderLegalMarkdown). Mode visuel : contenteditable formaté
// dans le thème, resynchronisé vers le markdown à chaque saisie.
// Aucune carte imbriquée : barre d'outils et zones plates séparées par
// des bordures, fond de page.
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { htmlToLegalMarkdown, renderLegalMarkdown } from '~/services/legalMarkdown'

export interface LegalEditorImage {
  id: number, filename: string, mimeType: string, sizeBytes: number
  altText: string, url: string, usage?: { published: string[], draft: string[] }
}
const props = defineProps<{ modelValue: string, images: LegalEditorImage[], uploading?: boolean, label: string, readOnly?: boolean }>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  upload: [file: File]
  'delete-image': [image: LegalEditorImage]
}>()

type Mode = 'split' | 'visuel' | 'apercu'
const mode = ref<Mode>('split')
const textarea = ref<HTMLTextAreaElement | null>(null)
const visual = ref<HTMLDivElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const panel = ref<'' | 'lien' | 'image-url' | 'galerie'>('')
const linkForm = ref({ url: 'https://', text: '' })
const imageForm = ref({ url: '', alt: '', width: '', placement: 'centre' })
const lastEmitted = ref(props.modelValue)
const previewHtml = computed(() => renderLegalMarkdown(props.modelValue))
const wordCount = computed(() => props.modelValue.trim() ? props.modelValue.trim().split(/\s+/).length : 0)

function emitMarkdown(value: string) {
  lastEmitted.value = value
  emit('update:modelValue', value)
}
watch(() => props.modelValue, (value) => {
  if (value === lastEmitted.value) return
  lastEmitted.value = value
  if (visual.value && mode.value === 'visuel') visual.value.innerHTML = renderLegalMarkdown(value)
})
async function setMode(next: Mode) {
  mode.value = next
  await nextTick()
  if (next === 'visuel' && visual.value) {
    visual.value.innerHTML = renderLegalMarkdown(props.modelValue)
    visual.value.focus()
  }
  if (next === 'split') textarea.value?.focus()
}
onMounted(() => { if (visual.value) visual.value.innerHTML = renderLegalMarkdown(props.modelValue) })

function onVisualInput() {
  if (visual.value) emitMarkdown(htmlToLegalMarkdown(visual.value))
}
// --- Opérations markdown (vue split) ---
function mdSelection() {
  const el = textarea.value
  const value = props.modelValue
  if (!el) return { value, start: value.length, end: value.length, selected: '' }
  return { value, start: el.selectionStart, end: el.selectionEnd, selected: value.slice(el.selectionStart, el.selectionEnd) }
}
async function mdReplace(next: string, selectFrom?: number, selectTo?: number) {
  emitMarkdown(next)
  await nextTick()
  const el = textarea.value
  if (el) {
    el.focus()
    if (selectFrom !== undefined) el.setSelectionRange(selectFrom, selectTo ?? selectFrom)
  }
}
function mdWrap(before: string, after: string, placeholder: string) {
  const { value, start, end, selected } = mdSelection()
  const text = selected || placeholder
  mdReplace(value.slice(0, start) + before + text + after + value.slice(end),
    start + before.length, start + before.length + text.length)
}
function mdLinePrefix(prefix: string) {
  const { value, start, end } = mdSelection()
  const lineStart = value.lastIndexOf('\n', start - 1) + 1
  const block = value.slice(lineStart, end)
  const next = block.split('\n').map(l => prefix + l.replace(/^#{1,6}\s+|^>\s+|^[-*]\s+|^\d+\.\s+/, '')).join('\n')
  mdReplace(value.slice(0, lineStart) + next + value.slice(end), lineStart, lineStart + next.length)
}
function mdInsertBlock(block: string) {
  const { value, start, end } = mdSelection()
  const before = value.slice(0, start)
  const sepBefore = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : ''
  const after = value.slice(end)
  const sepAfter = after && !after.startsWith('\n') ? '\n\n' : ''
  const inserted = sepBefore + block + sepAfter
  mdReplace(before + inserted + after, start + inserted.length)
}
function mdAlign(align: string) {
  const { value, start, end, selected } = mdSelection()
  const text = selected || 'Texte aligné'
  if (align === 'gauche') { mdReplace(value.slice(0, start) + text + value.slice(end)); return }
  mdReplace(value.slice(0, start) + `::: ${align}\n${text}\n:::` + value.slice(end))
}
// --- Opérations visuelles (contenteditable) ---
function visualCmd(command: string, value?: string) {
  visual.value?.focus()
  document.execCommand('styleWithCSS', false, 'false')
  document.execCommand(command, false, value)
  onVisualInput()
}
function visualInsertHtml(html: string) { visualCmd('insertHTML', html) }
const TABLE_MD = '| Colonne 1 | Colonne 2 | Colonne 3 |\n| --- | :---: | ---: |\n| Cellule | Cellule | Cellule |\n| Cellule | Cellule | Cellule |'
const TABLE_HTML = '<table><thead><tr><th>Colonne 1</th><th align="center">Colonne 2</th><th align="right">Colonne 3</th></tr></thead><tbody><tr><td>Cellule</td><td align="center">Cellule</td><td align="right">Cellule</td></tr></tbody></table><p></p>'

function apply(action: string) {
  if (mode.value === 'visuel') {
    const map: Record<string, () => void> = {
      gras: () => visualCmd('bold'), italique: () => visualCmd('italic'),
      barre: () => visualCmd('strikeThrough'), souligne: () => visualCmd('underline'),
      surligne: () => visualCmd('hiliteColor', 'rgba(0,151,157,.38)'),
      code: () => visualInsertHtml(`<code>${window.getSelection()?.toString() || 'code'}</code>`),
      puces: () => visualCmd('insertUnorderedList'), numerotee: () => visualCmd('insertOrderedList'),
      taches: () => visualInsertHtml('<ul><li><input type="checkbox" disabled> Tâche à faire</li><li><input type="checkbox" checked disabled> Tâche faite</li></ul><p></p>'),
      citation: () => visualCmd('formatBlock', 'blockquote'),
      'bloc-code': () => visualInsertHtml('<pre><code>code</code></pre><p></p>'),
      tableau: () => visualInsertHtml(TABLE_HTML),
      separateur: () => visualCmd('insertHorizontalRule'),
      'align-gauche': () => visualCmd('justifyLeft'), 'align-centre': () => visualCmd('justifyCenter'),
      'align-droite': () => visualCmd('justifyRight'), 'align-justifie': () => visualCmd('justifyFull'),
      annuler: () => visualCmd('undo'), retablir: () => visualCmd('redo'),
      'effacer-format': () => visualCmd('removeFormat'),
      paragraphe: () => visualCmd('formatBlock', 'p'),
    }
    if (action.startsWith('titre-')) visualCmd('formatBlock', `h${action.slice(6)}`)
    else map[action]?.()
    return
  }
  const map: Record<string, () => void> = {
    gras: () => mdWrap('**', '**', 'texte en gras'), italique: () => mdWrap('*', '*', 'texte en italique'),
    barre: () => mdWrap('~~', '~~', 'texte barré'), souligne: () => mdWrap('++', '++', 'texte souligné'),
    surligne: () => mdWrap('==', '==', 'texte surligné'), code: () => mdWrap('`', '`', 'code'),
    puces: () => mdLinePrefix('- '), numerotee: () => mdLinePrefix('1. '),
    taches: () => mdInsertBlock('- [ ] Tâche à faire\n- [x] Tâche faite'),
    citation: () => mdLinePrefix('> '),
    'bloc-code': () => mdInsertBlock('```\ncode\n```'),
    tableau: () => mdInsertBlock(TABLE_MD),
    separateur: () => mdInsertBlock('---'),
    'align-gauche': () => mdAlign('gauche'), 'align-centre': () => mdAlign('centre'),
    'align-droite': () => mdAlign('droite'), 'align-justifie': () => mdAlign('justifie'),
    paragraphe: () => mdLinePrefix(''),
    annuler: () => { textarea.value?.focus(); document.execCommand('undo') },
    retablir: () => { textarea.value?.focus(); document.execCommand('redo') },
    'effacer-format': () => {
      const { value, start, end, selected } = mdSelection()
      mdReplace(value.slice(0, start) + selected.replace(/(\*\*|~~|\+\+|==|`|\*)/g, '') + value.slice(end))
    },
  }
  if (action.startsWith('titre-')) mdLinePrefix(`${'#'.repeat(Number(action.slice(6)))} `)
  else map[action]?.()
}
function insertLink() {
  const url = linkForm.value.url.trim()
  if (!url) return
  if (mode.value === 'visuel') {
    if (window.getSelection()?.toString()) visualCmd('createLink', url)
    else visualInsertHtml(`<a href="${url.replace(/"/g, '&quot;')}">${linkForm.value.text || url}</a>`)
  } else mdWrap('[', `](${url})`, linkForm.value.text || 'texte du lien')
  panel.value = ''
}
function imageMarkdown(url: string, alt: string, width: string, placement: string) {
  const directives = [width ? `largeur:${width}%` : '', placement ? `placement:${placement}` : ''].filter(Boolean).join(' ')
  return `![${alt.replace(/[\[\]]/g, '')}](${url}${directives ? ` "${directives}"` : ''})`
}
function insertImage(url: string, alt: string, width = '', placement = 'centre') {
  if (mode.value === 'visuel') {
    const cls = placement ? ` class="legal-img legal-img--${placement}"` : ' class="legal-img"'
    const style = width ? ` style="width:${width}%"` : ''
    visualInsertHtml(`<img${cls}${style} src="${url.replace(/"/g, '&quot;')}" alt="${alt.replace(/"/g, '&quot;')}"><p></p>`)
  } else mdInsertBlock(imageMarkdown(url, alt, width, placement))
  panel.value = ''
}
function insertExternalImage() {
  if (!imageForm.value.url.trim()) return
  insertImage(imageForm.value.url.trim(), imageForm.value.alt, imageForm.value.width, imageForm.value.placement)
}
function onFileChosen(event: Event) {
  const input = event.target as HTMLInputElement
  for (const file of [...(input.files ?? [])]) emit('upload', file)
  input.value = ''
}
function onDrop(event: DragEvent) {
  const files = [...(event.dataTransfer?.files ?? [])].filter(f => f.type.startsWith('image/'))
  if (files.length) { event.preventDefault(); files.forEach(f => emit('upload', f)) }
}
function onPaste(event: ClipboardEvent) {
  const files = [...(event.clipboardData?.files ?? [])].filter(f => f.type.startsWith('image/'))
  if (files.length) { event.preventDefault(); files.forEach(f => emit('upload', f)) }
}
const formatSize = (bytes: number) => bytes < 1024 ? `${bytes} o` : bytes < 1024 * 1024
  ? `${(bytes / 1024).toFixed(0)} Kio` : `${(bytes / 1024 / 1024).toFixed(1)} Mio`

const tools: [string, string, string][] = [
  ['gras', 'G', 'Gras'], ['italique', 'I', 'Italique'], ['barre', 'S', 'Barré'],
  ['souligne', 'U', 'Souligné'], ['surligne', 'Surl.', 'Surligné'], ['code', '</>', 'Code en ligne'],
  ['puces', '• Liste', 'Liste à puces'], ['numerotee', '1. Liste', 'Liste numérotée'],
  ['taches', '☑ Tâches', 'Liste de tâches'], ['citation', '❝ Citation', 'Citation'],
  ['bloc-code', '{ } Code', 'Bloc de code'], ['tableau', '▦ Tableau', 'Tableau'],
  ['separateur', '— Séparateur', 'Séparateur horizontal'],
  ['align-gauche', '⇤', 'Aligner à gauche'], ['align-centre', '⇔', 'Centrer'],
  ['align-droite', '⇥', 'Aligner à droite'], ['align-justifie', '☰', 'Justifier'],
  ['effacer-format', 'Effacer format', 'Effacer la mise en forme'],
  ['annuler', '↩', 'Annuler'], ['retablir', '↪', 'Rétablir'],
]
</script>
<template>
  <div :class="$style.editor" :aria-label="`Éditeur markdown ${label}`">
    <div :class="$style.modes" role="tablist" aria-label="Mode d'édition">
      <button type="button" role="tab" :aria-selected="mode === 'split'" :data-active="mode === 'split'" @click="setMode('split')">Markdown + aperçu</button>
      <button type="button" role="tab" :aria-selected="mode === 'visuel'" :data-active="mode === 'visuel'" @click="setMode('visuel')">Visuel (WYSIWYG)</button>
      <button type="button" role="tab" :aria-selected="mode === 'apercu'" :data-active="mode === 'apercu'" @click="setMode('apercu')">Aperçu plein écran</button>
      <button v-if="readOnly" type="button" @click="panel = panel === 'galerie' ? '' : 'galerie'">🖼 Images locales ({{ images.length }})</button>
      <span :class="$style.count">{{ wordCount }} mots · {{ modelValue.length }} caractères</span>
    </div>
    <div v-if="!readOnly" :class="$style.toolbar" role="toolbar" aria-label="Mise en page">
      <label :class="$style.toolLabel">Style
        <select aria-label="Style de paragraphe" @change="apply(($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''">
          <option value="" disabled selected>Paragraphe / titres…</option>
          <option value="paragraphe">Paragraphe</option>
          <option v-for="n in 6" :key="n" :value="`titre-${n}`">Titre {{ n }}</option>
        </select>
      </label>
      <button v-for="[action, text, title] in tools" :key="action" type="button" :title="title" :aria-label="title" @mousedown.prevent @click="apply(action)">{{ text }}</button>
      <button type="button" title="Insérer un lien" aria-label="Insérer un lien" @click="panel = panel === 'lien' ? '' : 'lien'">🔗 Lien</button>
      <button type="button" title="Téléverser une image locale" aria-label="Téléverser une image" :disabled="uploading" @click="fileInput?.click()">{{ uploading ? 'Envoi…' : '⬆ Image' }}</button>
      <button type="button" title="Placer une image locale déjà téléversée" aria-label="Images locales" @click="panel = panel === 'galerie' ? '' : 'galerie'">🖼 Images locales ({{ images.length }})</button>
      <button type="button" title="Insérer une image par URL" aria-label="Image par URL" @click="panel = panel === 'image-url' ? '' : 'image-url'">Image URL</button>
      <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple hidden aria-label="Choisir une image à téléverser" @change="onFileChosen">
    </div>

    <form v-if="panel === 'lien'" :class="$style.panel" @submit.prevent="insertLink">
      <label>URL du lien<input v-model="linkForm.url" type="url" required placeholder="https://… ou /page"></label>
      <label>Texte (si aucune sélection)<input v-model="linkForm.text" type="text"></label>
      <button :class="$style.primary">Insérer le lien</button>
    </form>
    <form v-else-if="panel === 'image-url'" :class="$style.panel" @submit.prevent="insertExternalImage">
      <label>URL de l'image<input v-model="imageForm.url" type="url" required placeholder="https://…/image.png"></label>
      <label>Texte alternatif<input v-model="imageForm.alt" type="text"></label>
      <label>Largeur
        <select v-model="imageForm.width"><option value="">Automatique</option><option value="25">25 %</option><option value="50">50 %</option><option value="75">75 %</option><option value="100">100 %</option></select>
      </label>
      <label>Placement
        <select v-model="imageForm.placement">
          <option value="gauche">Gauche</option><option value="centre">Centré</option><option value="droite">Droite</option>
          <option value="pleine-largeur">Pleine largeur</option><option value="flottant-gauche">Flottant gauche</option><option value="flottant-droite">Flottant droite</option>
        </select>
      </label>
      <button :class="$style.primary">Insérer l'image</button>
    </form>
    <div v-else-if="panel === 'galerie'" :class="$style.gallery">
      <p v-if="!images.length" :class="$style.muted">Aucune image locale pour le moment : téléversez-en une avec « ⬆ Image », par glisser-déposer ou collage dans l'éditeur (PNG, JPEG, GIF, WebP, 5 Mio max).</p>
      <figure v-for="image in images" :key="image.id" :class="$style.thumb">
        <img :src="image.url" :alt="image.altText || image.filename">
        <figcaption>{{ image.filename }} · {{ formatSize(image.sizeBytes) }}<template v-if="image.usage?.published.length"> · publiée ({{ image.usage.published.join(', ') }})</template><template v-else-if="image.usage?.draft.length"> · brouillon ({{ image.usage.draft.join(', ') }})</template></figcaption>
        <span :class="$style.thumbActions">
          <button v-if="!readOnly" type="button" @click="insertImage(image.url, image.altText || image.filename)">Placer</button>
          <button v-if="!readOnly" type="button" @click="insertImage(image.url, image.altText || image.filename, '50', 'flottant-droite')">Flottant droite 50 %</button>
          <button v-if="!readOnly" type="button" :class="$style.danger" @click="emit('delete-image', image)">Supprimer</button>
        </span>
      </figure>
    </div>

    <div v-if="mode === 'split'" :class="$style.split">
      <section :class="$style.pane" aria-label="Édition textuelle markdown">
        <h3 :class="$style.paneTitle">Markdown</h3>
        <textarea ref="textarea" :value="modelValue" :class="$style.markdown" spellcheck="true" :readonly="readOnly"
          :aria-label="`Contenu markdown ${label}`" placeholder="Écrivez en markdown…"
          @input="emitMarkdown(($event.target as HTMLTextAreaElement).value)"
          @drop="onDrop" @paste="onPaste" />
      </section>
      <section :class="$style.pane" aria-label="Aperçu de la version interprétée">
        <h3 :class="$style.paneTitle">Aperçu interprété (thème du site)</h3>
        <!-- Rendu sanitisé identique à la page client (renderLegalMarkdown). -->
        <article class="legal-article" :class="$style.preview" v-html="previewHtml" />
      </section>
    </div>
    <div v-else-if="mode === 'visuel'" ref="visual" :class="$style.visual" :contenteditable="!readOnly"
      role="textbox" aria-multiline="true" :aria-label="`Édition visuelle ${label}`"
      @input="onVisualInput" @drop="onDrop" @paste="onPaste" />
    <article v-else class="legal-article" :class="$style.previewFull" aria-label="Aperçu plein écran" v-html="previewHtml" />
    <p v-if="readOnly" :class="$style.hint">Lecture seule (Super admin Readonly) : consultation du brouillon et de l’aperçu, aucune modification, publication ou téléversement possible.</p>
    <p v-else :class="$style.hint">Alignement : boutons ⇤ ⇔ ⇥ ☰ ou bloc <code>::: centre … :::</code> · Souligné <code>++texte++</code> · Surligné <code>==texte==</code> · Image locale : glisser-déposer, collage ou « ⬆ Image » · Le HTML brut est échappé, jamais interprété.</p>
  </div>
</template>
<style module>
.editor { display: grid; gap: 0; border-top: 1px solid var(--saas-line, var(--abs-line)); }
.modes { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 12px 0; }
.modes button { padding: 9px 14px; border-radius: 999px; border: 1px solid var(--saas-input-line, #334155); color: var(--saas-label, var(--abs-line)); font-weight: 650; min-height: 42px; }
.modes button[data-active="true"] { background: rgba(0,151,157,.18); color: var(--saas-link, var(--abs-accent-soft)); border-color: var(--saas-primary, var(--abs-brand)); }
.count { margin-inline-start: auto; color: var(--saas-muted, var(--abs-muted)); font-size: 13px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 10px 0; border-top: 1px solid var(--saas-line, var(--abs-line)); border-bottom: 1px solid var(--saas-line, var(--abs-line)); }
.toolbar button, .toolbar select { min-height: 38px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--saas-input-line, #334155); background: var(--saas-input, var(--abs-surface)); color: var(--saas-fg, var(--abs-text)); font-weight: 600; font-size: 13.5px; }
.toolbar button:hover:not(:disabled) { border-color: var(--saas-primary, var(--abs-brand)); color: var(--saas-link, var(--abs-accent-soft)); }
.toolLabel { display: inline-flex; gap: 6px; align-items: center; color: var(--saas-muted, var(--abs-muted)); font-size: 13px; font-weight: 650; }
.panel { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; padding: 14px 0; border-bottom: 1px solid var(--saas-line, var(--abs-line)); }
.panel label { display: grid; gap: 6px; color: var(--saas-label, var(--abs-line)); font-weight: 600; font-size: 13.5px; }
.panel input, .panel select { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 8px; padding: 10px 12px; color: var(--saas-fg, var(--abs-text)); min-height: 44px; min-width: 220px; }
.primary { background: var(--saas-primary, var(--abs-brand)); color: var(--abs-on-accent); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 16px; padding: 16px 0; border-bottom: 1px solid var(--saas-line, var(--abs-line)); }
.thumb { display: grid; gap: 8px; align-content: start; }
.thumb img { width: 100%; height: 120px; object-fit: contain; background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-line, var(--abs-line)); border-radius: 10px; }
.thumb figcaption { color: var(--saas-muted, var(--abs-muted)); font-size: 12.5px; overflow-wrap: anywhere; }
.thumbActions { display: flex; flex-wrap: wrap; gap: 8px; }
.thumbActions button { color: var(--saas-link, var(--abs-accent-soft)); text-decoration: underline; font-weight: 650; font-size: 13px; min-height: 36px; }
.danger { color: var(--saas-error, #fca5a5) !important; }
.muted { color: var(--saas-muted, var(--abs-muted)); }
.split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.pane { display: grid; grid-template-rows: auto minmax(420px, 62vh); min-width: 0; }
.pane + .pane { border-left: 1px solid var(--saas-line, var(--abs-line)); }
.paneTitle { font-size: 12px; text-transform: uppercase; letter-spacing: .09em; color: var(--saas-muted, var(--abs-muted)); padding: 12px 16px 8px; }
.markdown { width: 100%; height: 100%; resize: vertical; background: var(--saas-input, var(--abs-surface)); color: var(--saas-fg, var(--abs-text)); border: 0; padding: 16px; font-family: 'Fira Code', ui-monospace, monospace; font-size: 14px; line-height: 1.6; }
.markdown:focus-visible, .visual:focus-visible { outline: 2px solid var(--saas-primary, var(--abs-brand)); outline-offset: -2px; }
.preview { padding: 16px 20px 28px; overflow-y: auto; align-content: start; user-select: text; }
.previewFull { padding: 20px 4px 32px; max-width: 820px; user-select: text; }
.visual { min-height: 460px; padding: 20px; user-select: text; }
.visual :global(h1) { font-size: 1.7rem; margin: 10px 0; }
.visual :global(h2) { font-size: 1.25rem; margin: 16px 0 8px; }
.visual :global(p), .visual :global(li) { color: var(--saas-muted, var(--abs-muted)); line-height: 1.65; }
.visual :global(a) { color: var(--saas-link, var(--abs-accent-soft)); }
.visual :global(ul), .visual :global(ol) { padding-left: 22px; }
.visual :global(blockquote) { border-left: 3px solid var(--saas-primary, var(--abs-brand)); padding-left: 16px; font-style: italic; }
.visual :global(table) { border-collapse: collapse; }
.visual :global(th), .visual :global(td) { border: 1px solid var(--saas-input-line, #334155); padding: 8px 12px; }
.visual :global(img) { max-width: 100%; height: auto; border-radius: 10px; }
.hint { color: var(--saas-muted, var(--abs-muted)); font-size: 13px; padding: 12px 0 4px; border-top: 1px solid var(--saas-line, var(--abs-line)); }
@media (max-width: 900px) {
  .split { grid-template-columns: 1fr; }
  .pane + .pane { border-left: 0; border-top: 1px solid var(--saas-line, var(--abs-line)); }
  .pane { grid-template-rows: auto minmax(300px, 50vh); }
}
</style>
