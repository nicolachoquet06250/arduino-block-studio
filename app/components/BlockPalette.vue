<script setup lang="ts">
import blockColors from '~/assets/css/blockColors.module.css'
import { computed, ref, watch } from 'vue'
import { blockDefinitions, categories, categoryFamilies } from '#shared/data/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { useBlockDnD } from '~/composables/useBlockDnD'
import type { BlockCategory, BlockDefinition, BlockKey, Category, CategoryFamily } from '#shared/types/blocks'

const emit = defineEmits<{ 'block-added': []; 'touch-drag-start': [] }>()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const { startPaletteDrag, startTouchPaletteDrag, consumeTouchClick } = useBlockDnD()
const browsing = ref(!ui.category && !ui.paletteSearch)
const editingFavorites = ref(false)
const results = ref<HTMLElement>()

// Compact previews use the same defaults as the new workspace instance.
function paletteLabel(key: BlockKey, definition: BlockDefinition) {
  function value(name: string) {
    const field = definition.fields?.find(item => item.name === name)
    return field?.default ?? field?.options?.[0] ?? ''
  }
  switch (key) {
    case 'pin_mode': return `${definition.title} — ${value('pin')} · ${value('mode')}`
    case 'digital_write': return `Écrire — broche ${value('pin')} · ${value('state')}`
    case 'delay': return `Attendre — ${value('ms')} ms`
    case 'if': return 'Si — entrée gauche / opérateur / entrée droite'
    default: return definition.title
  }
}

// Search terms complement both the compact preview and full title.
const aliases: Partial<Record<BlockKey, string[]>> = {
  analog_write: ['pwm', 'gradation', 'sortie analogique'],
  analog_read: ['adc', 'potentiometre'],
  digital_write: ['led', 'sortie numerique'],
  digital_read: ['entree numerique'],
  pin_mode: ['led', 'gpio', 'broche', 'entree sortie'],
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
    key, key.replace(/_/g, ' '), definition.title, paletteLabel(key, definition),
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

const shortcuts = [
  { key: 'favorites', label: 'Favoris' },
  { key: 'conditions', label: 'Logique' },
  { key: 'pins', label: 'E/S' },
] as const
const selection = computed(() => {
  if (editingFavorites.value) return 'Choisir les favoris'
  if (terms.value.length) return visibleBlocks.value.length + (visibleBlocks.value.length === 1 ? ' bloc trouvé' : ' blocs trouvés')
  if (ui.category === 'favorites') return 'Favoris'
  return ui.category ? categoryByKey.get(ui.category)?.label : paletteEntries.length + ' blocs'
})
function chooseCategory(category: Category) {
  ui.category = category
  ui.paletteSearch = ''
  editingFavorites.value = false
  browsing.value = false
}
function toggleBrowser() {
  browsing.value = editingFavorites.value || !browsing.value
  editingFavorites.value = false
}
watch(() => [ui.category, ui.paletteSearch], () => {
  browsing.value = !ui.category && !terms.value.length
  if (results.value) results.value.scrollTop = 0
})
</script>

<template>
  <aside :class="$style.palettePanel" aria-label="Palette de blocs">
    <div :class="$style.paletteHeader">
      <h2>Catégories de blocs</h2>
      <button type="button" :aria-label="editingFavorites ? 'Terminer la gestion des favoris' : 'Gérer les favoris'"
        :title="editingFavorites ? 'Terminer' : 'Gérer les favoris'"
        :class="$style.favoritesManage" :aria-expanded="editingFavorites" @click="editingFavorites = !editingFavorites">
        <i :class="editingFavorites ? 'fa-solid fa-check' : 'fa-solid fa-pen-to-square'" aria-hidden="true" />
      </button>
    </div>
    <div :class="$style.searchField" role="search">
      <span aria-hidden="true">⌕</span>
      <input v-model="ui.paletteSearch" type="search" aria-label="Rechercher un bloc"
        placeholder="Rechercher un bloc, PWM, I²C…" autocomplete="off" />
      <button v-if="ui.paletteSearch" type="button" aria-label="Effacer la recherche"
        :class="$style.searchClear" @click="ui.paletteSearch = ''">
        <i class="fa-solid fa-xmark" aria-hidden="true" />
      </button>
    </div>
    <div :class="$style.summary">
      <span aria-live="polite">{{ selection }}</span>
      <button type="button" :aria-expanded="browsing && !editingFavorites"
        aria-controls="palette-categories" @click="toggleBrowser">
        {{ browsing && !editingFavorites ? 'Replier' : 'Toutes les catégories' }}
        <i :class="browsing && !editingFavorites ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'" aria-hidden="true" />
      </button>
    </div>
    <nav aria-label="Catégories" :class="$style.categoryNavigation">
      <div :class="$style.shortcuts">
        <button v-for="shortcut in shortcuts" :key="shortcut.key" type="button"
          :aria-pressed="ui.category === shortcut.key" @click="chooseCategory(shortcut.key)">
          {{ shortcut.label }}
        </button>
      </div>
      <div v-show="browsing && !editingFavorites" id="palette-categories" :class="$style.families">
        <section v-for="family in categoryFamilies" :key="family.key">
          <button type="button" :class="$style.familyButton"
            :aria-expanded="ui.expandedFamilies.includes(family.key)"
            @click="ui.toggleFamily(family.key)">
            <i class="fa-solid" :class="['fa-' + family.icon, $style[family.color]]" aria-hidden="true" />
            <span>{{ family.label }}</span>
            <i class="fa-solid" :class="ui.expandedFamilies.includes(family.key) ? 'fa-chevron-down' : 'fa-chevron-right'"
              aria-hidden="true" />
          </button>
          <div v-if="ui.expandedFamilies.includes(family.key)" :class="$style.familyCategories">
            <button v-for="cat in categories.filter(item => item.family === family.key)" :key="cat.key"
              type="button" :class="$style.categoryButton"
              :aria-pressed="ui.category === cat.key" @click="chooseCategory(cat.key)">
              <i class="fa-solid" :class="'fa-' + cat.icon" aria-hidden="true" /><span>{{ cat.label }}</span>
            </button>
          </div>
        </section>
      </div>
    </nav>
    <div v-if="editingFavorites" :class="$style.favoritesList">
      <button v-for="[key, definition] in searchedBlocks" :key="key" type="button"
        :class="$style.favoriteOption" :aria-pressed="ui.favorites.includes(key)"
        :aria-label="(ui.favorites.includes(key) ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + definition.title"
        @click="ui.toggleFavorite(key)">
        <span>{{ definition.title }}</span>
        <i :class="ui.favorites.includes(key) ? 'fa-solid fa-star' : 'fa-regular fa-star'" aria-hidden="true" />
      </button>
      <p v-if="!searchedBlocks.length" role="status">Aucun bloc ne correspond à cette recherche.</p>
    </div>
    <div v-show="!editingFavorites" id="palette-container" ref="results" :class="$style.paletteContainer">
      <button v-for="[key, def] in visibleBlocks" :key="key" type="button" draggable="true"
        :data-palette-key="key" :data-color="def.color" :title="def.title"
        :class="[$style.paletteBlock, blockColors[def.color]]" @dragstart="startPaletteDrag($event, key)"
        @pointerdown="startTouchPaletteDrag($event, key, () => emit('touch-drag-start'))"
        @click="if (!consumeTouchClick()) { workspace.addBlock(key, {}, workspace.activeFunctionId); emit('block-added') }">
        <span :class="$style.blockLabel">{{ paletteLabel(key, def) }}</span>
      </button>
      <p v-if="visibleBlocks.length === 0" role="status">
        <template v-if="terms.length">Aucun bloc ne correspond à cette recherche.</template>
        <template v-else-if="ui.category === 'favorites'">Ajoutez des blocs avec « Gérer les favoris ».</template>
        <template v-else-if="ui.category === null">Sélectionnez une catégorie</template>
        <template v-else>Aucun bloc dans cette catégorie.</template>
      </p>
      <p v-else>Recherchez un bloc par mots-clés. Cliquez pour l’ajouter ou faites-le glisser dans le programme.</p>
    </div>
  </aside>
</template>

<style module>
.palettePanel {
  --panel-line: light-dark(#cbd5e1, #334155);
  --panel-muted: light-dark(#475569, #9fb0c3);
  --accent: var(--color-brand-400);
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border: 1px solid light-dark(#e2e8f0, #263449);
  border-radius: 16px;
  width: var(--desktop-palette-width, 340px);
  flex-shrink: 0;
  min-height: 0;
  background: light-dark(#fff, #111a2e);
  color: light-dark(#0f172a, #e8eef7);
  font: 400 12px/1.45 'Inter Variable', Inter, sans-serif;
}
.palettePanel button:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.paletteHeader, .summary {
  display: flex;
  flex: none;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
.paletteHeader h2 { font-size: 15px; font-weight: 700; }
.favoritesManage, .searchClear {
  flex: none;
  color: var(--panel-muted);
  font-size: 14px;
  padding: 6px;
  margin-block: -6px;
  border-radius: 6px;
}
.favoritesManage[aria-expanded="true"], .favoritesManage:hover, .searchClear:hover { color: var(--accent); }
.searchField {
  flex: none;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 13px 14px;
  border: 1px solid var(--panel-line);
  border-radius: 10px;
  color: var(--panel-muted);
  background: light-dark(#f6f8fb, #0f172a);
  font-size: 16px;
  font-weight: 600;
}
.searchField:focus-within { border-color: var(--accent); }
.searchField input {
  min-width: 0;
  flex: 1;
  outline: none;
  background: transparent;
  color: light-dark(#0f172a, #e8eef7);
  font-size: 13.5px;
  font-weight: 400;
}
.searchField input::placeholder { color: var(--panel-muted); opacity: 1; }
.searchField input::-webkit-search-cancel-button { display: none; }
.summary { font-size: 11.5px; color: var(--panel-muted); }
.summary button { flex: none; color: var(--accent); padding-block: 5px; margin-block: -5px; }
.summary i { margin-inline-start: 4px; font-size: 10px; }
.categoryNavigation {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 44px;
}
.shortcuts { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; }
.shortcuts button {
  min-height: 44px;
  border: 1px solid var(--panel-line);
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
}
.shortcuts button:hover { border-color: var(--accent); }
.shortcuts button[aria-pressed="true"] { border-color: var(--accent); background: var(--accent); color: light-dark(#fff, #042f2e); }
.families, .paletteContainer, .favoritesList {
  min-width: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.families { min-height: 0; }
.familyButton, .categoryButton, .favoriteOption {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 36px;
  text-align: left;
  border-radius: 8px;
  padding: 8px 10px;
}
.families span, .favoriteOption span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.familyButton { font-weight: 600; font-size: 13px; }
.familyCategories { padding-left: 18px; }
.familyButton:hover, .categoryButton:hover, .favoriteOption:hover { background: light-dark(#eef4f6, #1b2740); }
.categoryButton[aria-pressed="true"], .favoriteOption[aria-pressed="true"] { color: var(--accent); background: light-dark(#d8f4f0, #134e4a); }
.paletteContainer {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.paletteContainer, .favoritesList { flex: 1 1 0; min-height: 44px; }
.paletteContainer p, .favoritesList p { color: var(--panel-muted); }
.paletteBlock {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
  width: 100%;
  padding: 12px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 600;
  text-align: left;
  cursor: grab;
  user-select: none;
  touch-action: auto;
}
.palettePanel .paletteBlock { background-color: light-dark(#d8f4f0, #134e4a); }
.paletteBlock:hover, .paletteBlock:focus-visible { border-left-width: 4px; padding-left: 8px; }
.paletteBlock:active { cursor: grabbing; }
.blockLabel {
  display: flex;
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.iconStructure { color: #f59e0b; }
.iconIo { color: var(--accent); }
.iconMatrix { color: #f472b6; }
.iconControl { color: #fb923c; }
.iconOperations { color: #22d3ee; }
.iconSerial { color: #60a5fa; }
@media (max-width: 1024px) {
  .palettePanel[aria-label] { padding-top: 56px; }
}
@media (max-height: 640px) {
  .palettePanel { gap: 8px; padding-bottom: 10px; }
  .searchField { padding-block: 8px; }
}
@media (max-height: 510px) {
  .palettePanel[aria-label] { overflow-y: auto; }
  .categoryNavigation { flex: none; }
  .paletteContainer, .favoritesList { flex: none; }
}
</style>
