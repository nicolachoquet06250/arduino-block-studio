<script setup lang="ts">
import blockColors from '~/assets/css/blockColors.module.css'
import { computed, ref, watch } from 'vue'
import { blockDefinitions, categories, categoryFamilies } from '#shared/data/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { useBlockDnD } from '~/composables/useBlockDnD'
import type { BlockCategory, BlockDefinition, BlockKey, Category, CategoryFamily } from '#shared/types/blocks'

defineProps<{ expandedSearch?: boolean }>()
const emit = defineEmits<{ 'block-added': []; 'touch-drag-start': []; 'search-input': [] }>()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const { startPaletteDrag, startTouchPaletteDrag, consumeTouchClick } = useBlockDnD()
const editingFavorites = ref(false)
const searchInput = ref<HTMLInputElement | null>(null)
const addError = ref('')
watch([() => ui.paletteSearch, () => ui.category, () => workspace.activeFunctionId], () => { addError.value = '' })

function clearSearch() {
  ui.paletteSearch = ''
  searchInput.value?.focus()
}

function addPaletteBlock(key: BlockKey) {
  if (consumeTouchClick()) return
  if (workspace.addBlock(key, {}, workspace.activeFunctionId)) {
    addError.value = ''
    emit('block-added')
    return
  }
  if (key === 'function_return' || key === 'param') addError.value = 'Ouvrez une fonction pour y ajouter ce bloc.'
  else if (key === 'function_call') addError.value = 'Créez une fonction avant de l’appeler.'
  else addError.value = 'Impossible d’ajouter ce bloc ici. Faites-le glisser vers un emplacement compatible.'
}

const shortcuts: { key: Category; title: string }[] = [
  { key: 'favorites', title: 'Favoris' },
  { key: 'logic', title: 'Logique' },
  { key: 'pins', title: 'E/S' },
]
function chooseCategory(category: Category) {
  ui.paletteSearch = ''
  ui.category = category
}
function preview(definition: BlockDefinition): string {
  const fields = definition.fields
  if (!fields?.length || fields.length > 2) return ''
  return fields.map(field => {
    const value = field.default ?? field.options?.[0]
    return value == null || Array.isArray(value) || typeof value === 'object'
      ? '' : String(value) + (field.unit ? ' ' + field.unit : '')
  }).filter(Boolean).join(' · ')
}


// Search terms complement the visible labels, without changing block definitions or colors.
const aliases: Partial<Record<BlockKey, string[]>> = {
  analog_write: ['pwm', 'gradation', 'sortie analogique'],
  analog_read: ['adc', 'potentiometre'],
  digital_write: ['led', 'sortie numerique'],
  digital_read: ['entree numerique'],
  pin_mode: ['gpio', 'broche', 'entree sortie'],
  i2c_bus: ['i2c', 'wire', 'twi'],
  lcd_i2c: ['i2c', 'ecran', 'afficheur'],
  spi_bus: ['spi', 'bus'],
  serial_begin: ['uart', 'port serie'],
  serial_print: ['uart', 'console'],
  serial_read: ['uart', 'console'],
  servo_write: ['moteur', 'servomoteur'],
  dc_motor: ['moteur', 'courant continu'],
  stepper_motor: ['moteur pas a pas'],
  buzzer: ['son', 'piezo'],
  neopixel_strip: ['rgb', 'led', 'bandeau'],
  matrix_draw: ['matrice', 'led', '8x8'],
  matrix_custom: ['matrice', 'led', '8x8'],
  ultrasonic_distance: ['capteur', 'sonar', 'distance'],
  button_debounce: ['bouton poussoir', 'anti rebond'],
  rotary_encoder: ['encodeur', 'bouton rotatif'],
  external_interrupt: ['interruption'],
  delay: ['attente', 'pause', 'temporisation'],
  time_millis: ['millisecondes', 'temps'],
  time_micros: ['microsecondes', 'temps'],
  op_map: ['map', 'conversion', 'plage'],
  function_call: ['appeler', 'fonction'],
  function_return: ['retourner', 'return'],
}
const normalize = (value: string) => value.toLocaleLowerCase('fr')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/²/g, '2')
const paletteEntries = (Object.entries(blockDefinitions) as [BlockKey, BlockDefinition][])
  .filter(([key]) => key !== 'function_def')
const categoryByKey = new Map<BlockCategory, (typeof categories)[number]>(
  categories.map(category => [category.key, category] as const),
)
const familyByKey = new Map<CategoryFamily, (typeof categoryFamilies)[number]>(
  categoryFamilies.map(family => [family.key, family] as const),
)
const terms = computed(() => normalize(ui.paletteSearch).trim().split(/\s+/).filter(Boolean))
const searchedBlocks = computed(() => paletteEntries.filter(([key, definition]) => {
  if (!terms.value.length) return true
  const category = categoryByKey.get(definition.category)
  const family = category && familyByKey.get(category.family)
  const haystack = normalize([
    key, key.replace(/_/g, ' '), definition.title,
    category?.label ?? '', family?.label ?? '', ...(aliases[key] ?? []),
  ].join(' '))
  return terms.value.every(term => haystack.includes(term))
}))
const visibleBlocks = computed(() => {
  // A typed query searches all blocks, regardless of the selected category.
  if (terms.value.length) return searchedBlocks.value
  return paletteEntries.filter(([key, definition]) =>
    (ui.category === 'favorites' && ui.favorites.includes(key))
    || definition.category === ui.category)
})
</script>

<template>
  <aside :class="[$style.palettePanel, expandedSearch && $style.searchPanel]">
    <div :class="$style.paletteHeader">
      <h2>Catégories de blocs</h2>
      <button type="button" :class="$style.favoritesManage" aria-label="Gérer les favoris"
        :aria-expanded="editingFavorites" @click="editingFavorites = !editingFavorites">
        <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
      </button>
    </div>
    <div role="search">
      <div :class="$style.searchField">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input ref="searchInput" v-model="ui.paletteSearch" type="search" @input="emit('search-input')" aria-label="Rechercher un bloc"
          placeholder="Rechercher un bloc, PWM, I²C…" autocomplete="off"
          :class="$style.searchInput" />
        <button v-if="ui.paletteSearch" type="button" aria-label="Effacer la recherche"
          :class="$style.searchClear" @click="clearSearch">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
    </div>
    <p v-if="expandedSearch" :class="$style.hint">Rechercher un bloc, PWM, I²C…</p>
    <div :class="$style.paletteContent">
      <nav aria-label="Catégories" :class="$style.categoryNavigation">
        <div :class="$style.shortcuts">
          <button v-for="shortcut in shortcuts" :key="shortcut.key" type="button"
            :aria-pressed="ui.category === shortcut.key" @click="chooseCategory(shortcut.key)">
            {{ shortcut.title }}
          </button>
        </div>
        <div v-if="editingFavorites" :class="$style.favoritesEditor">
          <div :class="$style.favoritesHelp">Choisir les blocs favoris</div>
          <div :class="$style.favoritesList">
            <button v-for="[key, definition] in searchedBlocks" :key="key" type="button"
              :class="$style.favoriteOption" :aria-pressed="ui.favorites.includes(key)"
              :aria-label="(ui.favorites.includes(key) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + definition.title"
              @click="ui.toggleFavorite(key)">
              <span>{{ definition.title }}</span>
              <i :class="ui.favorites.includes(key) ? 'fa-solid fa-star' : 'fa-regular fa-star'"
                aria-hidden="true" />
            </button>
          </div>
        </div>
        <div v-for="family in terms.length ? [] : categoryFamilies" :key="family.key">
          <button type="button" :class="$style.familyButton"
            :aria-expanded="ui.expandedFamilies.includes(family.key)"
            @click="ui.toggleFamily(family.key)">
            <i class="fa-solid" :class="[`fa-${family.icon}`, $style[family.color]]" aria-hidden="true" />
            <span :class="$style.familyLabel">{{ family.label }}</span>
            <i class="fa-solid" :class="ui.expandedFamilies.includes(family.key) ? 'fa-chevron-down' : 'fa-chevron-right'"
              aria-hidden="true" />
          </button>
          <div v-if="ui.expandedFamilies.includes(family.key)" :class="$style.familyCategories">
            <button v-for="cat in categories.filter(item => item.family === family.key)" :key="cat.key"
              type="button"
              :class="$style.categoryButton"
              :aria-pressed="ui.category === cat.key" @click="ui.category = cat.key">
              <i class="fa-solid" :class="`fa-${cat.icon}`" aria-hidden="true" /><span :class="$style.categoryLabel">{{ cat.label }}</span>
            </button>
          </div>
        </div>
      </nav>
      <div id="palette-container" :class="$style.paletteContainer">
        <button v-for="[key, def] in visibleBlocks" :key="key" type="button" draggable="true"
          :data-palette-key="key" :data-color="def.color"
          :class="[$style.paletteBlock, blockColors[def.color]]" @dragstart="startPaletteDrag($event, key)"
          @pointerdown="startTouchPaletteDrag($event, key, () => emit('touch-drag-start'))"
          @click="addPaletteBlock(key)">
          <span :class="$style.blockLabel">{{ def.title }}<span v-if="preview(def)"> — {{ preview(def) }}</span></span>
          <i class="fa-solid fa-plus" aria-hidden="true" />
        </button>
        <p v-if="visibleBlocks.length === 0" :class="$style.emptyState" role="status">
          {{ terms.length ? 'Aucun bloc ne correspond à cette recherche.' : ui.category === null ? 'Sélectionnez une catégorie' : 'Aucun bloc dans cette catégorie.' }}
        </p>
      </div>
    </div>
    <p v-if="addError" role="alert" :class="$style.hint">{{ addError }}</p>
    <p v-else-if="expandedSearch" :class="$style.hint">Recherche par mots-clés dans la palette. Cliquez sur un bloc pour l’ajouter ou faites-le glisser dans le programme.</p>
  </aside>
</template>

<style module>
.palettePanel {
  z-index: 10;
  display: flex;
  flex: none;
  flex-direction: column;
  width: var(--desktop-palette-width, 340px);
  gap: 12px;
  padding: 18px;
  background: var(--abs-surface);
  color: var(--abs-text);
  border-right: 1px solid var(--abs-line);
}
.paletteHeader, .searchField, .familyButton, .categoryButton, .favoriteOption {
  display: flex;
  align-items: center;
  gap: 8px;
}
.paletteHeader { justify-content: space-between; padding-right: 6px; }
.paletteHeader h2 { font-size: 15px; font-weight: 700; }
.favoritesManage, .searchClear {
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  color: var(--abs-muted);
}
.searchField {
  min-height: 48px;
  padding: 0 12px;
  border: 1px solid var(--abs-line);
  border-radius: 10px;
  color: var(--abs-muted);
  background: var(--abs-bg);
  font-size: 13.5px;
}
.searchField:focus-within { border-color: var(--abs-accent); outline: 1px solid var(--abs-accent); }
.searchInput {
  min-width: 0;
  flex: 1;
  outline: none;
  background: transparent;
  color: var(--abs-text);
}
.searchInput::-webkit-search-cancel-button { display: none; }
.paletteContent {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 12px;
  min-height: 0;
}
.categoryNavigation {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 60%;
  overflow-y: auto;
  scrollbar-width: thin;
}
.shortcuts { display: flex; gap: 8px; }
.shortcuts button {
  flex: 1;
  min-width: 0;
  min-height: 42px;
  border: 1px solid var(--abs-line);
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
}
.categoryButton, .familyButton, .favoriteOption {
  width: 100%;
  min-height: 34px;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  text-align: left;
}
.familyButton { font-weight: 600; }
.categoryButton, .favoriteOption { color: var(--abs-muted); }
.familyCategories { display: grid; gap: 2px; padding-left: 12px; }
.familyLabel, .categoryLabel, .favoriteOption > span {
  flex: 1;
  min-width: 0;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.palettePanel button:focus-visible { outline-offset: -2px; }
.palettePanel button:hover, .favoritesManage[aria-expanded="true"] { background: var(--abs-surface-2); color: var(--abs-text); }
.shortcuts button[aria-pressed="true"], .categoryButton[aria-pressed="true"] {
  background: #2dd4bf;
  color: #042f2e;
  border-color: transparent;
}
.favoritesHelp { padding: 6px; color: var(--abs-muted); font-size: 11px; }
.favoritesList { max-height: 176px; overflow-y: auto; }
.favoriteOption[aria-pressed="true"] { color: var(--abs-accent-soft); }
.emptyState { padding: 12px; color: var(--abs-muted); text-align: center; font-size: 12px; }
.paletteContainer {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 12px;
  min-height: 0;
  overflow-y: auto;
}
.paletteBlock {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 42px;
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--block-color) 20%, var(--abs-surface));
  color: var(--abs-text);
  font-size: 12.5px;
  line-height: 1.45;
  font-weight: 600;
  text-align: left;
  cursor: grab;
  user-select: none;
}
.palettePanel .paletteBlock:hover { background: color-mix(in srgb, var(--block-color) 35%, var(--abs-surface)); }
.blockLabel { min-width: 0; overflow-wrap: anywhere; }
.paletteBlock i { flex: none; font-size: 11px; }
.iconStructure { color: var(--abs-amber-soft); }
.iconIo, .iconOperations { color: var(--abs-accent-soft); }
.iconMatrix { color: #db2777; }
.iconSerial { color: #3b82f6; }
@media (max-height: 720px) {
  .palettePanel, .paletteContent { gap: 8px; }
  .palettePanel { padding-inline: 12px; padding-bottom: 10px; }
  .searchField { min-height: 38px; }
  .categoryNavigation { max-height: 45%; }
  .shortcuts button { min-height: 34px; font-size: 12px; }
}
@media (max-height: 480px) {
  .paletteHeader h2 { font-size: 13px; }
  .palettePanel { overflow-y: auto; }
  .paletteContent { min-height: 140px; }
}
.searchPanel {
  width: 100%;
  min-width: 0;
  padding: 18px;
  height: 487px;
  gap: 12px;
  border: 1px solid #263449;
  border-radius: 16px;
}
.searchPanel .paletteHeader { height: 22px; padding: 0; }
.searchPanel .paletteHeader h2 { font-size: 16px; line-height: 22px; letter-spacing: normal; }
.searchPanel .searchField { min-height: 51px; font-size: 14px; padding-inline: 14px; }
.searchPanel .hint { font-size: 12px; line-height: 17px; color: var(--abs-muted); }
.searchPanel .paletteContent { gap: 12px; min-height: 0; margin-right: -2px; }
.searchPanel .shortcuts button { min-height: 44px; font-size: 14px; }
.searchPanel .categoryNavigation { flex-shrink: 0; max-height: 60%; }
.searchPanel .paletteBlock { font-size: 13px; line-height: 18px; background: #134e4a; }
.searchPanel .paletteBlock:hover { background: #115e59; }
.searchPanel .paletteBlock i { display: none; }
.searchPanel .paletteContainer { scrollbar-width: thin; }
@media (max-width: 370px) {
  .searchPanel { height: 515px; padding-inline: 12px; }
  .searchPanel .shortcuts button { font-size: 12px; }
}
</style>
