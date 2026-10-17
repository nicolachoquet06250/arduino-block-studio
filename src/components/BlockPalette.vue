<script setup lang="ts">
import blockColors from '@/styles/blockColors.module.css'
import { computed, ref } from 'vue'
import { blockDefinitions, categories, categoryFamilies } from '@/data/blocks'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'
import { useBlockDnD } from '@/composables/useBlockDnD'
import type { BlockCategory, BlockDefinition, BlockKey, CategoryFamily } from '@/types/blocks'

const emit = defineEmits<{ 'block-added': []; 'touch-drag-start': [] }>()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const { startPaletteDrag, startTouchPaletteDrag, consumeTouchClick } = useBlockDnD()
const editingFavorites = ref(false)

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
    ui.category === 'all'
    || (ui.category === 'favorites' && ui.favorites.includes(key))
    || definition.category === ui.category)
})
</script>

<template>
  <aside :class="$style.palettePanel">
    <div :class="$style.paletteHeader">
      <span>Catégories de blocs</span><i class="fa-solid fa-cubes" :class="$style.i4" />
    </div>
    <div :class="$style.searchWrapper" role="search">
      <label :class="$style.searchField">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input v-model="ui.paletteSearch" type="search" aria-label="Rechercher un bloc"
          placeholder="Rechercher un bloc, PWM, I²C…" autocomplete="off"
          :class="$style.searchInput" />
        <button v-if="ui.paletteSearch" type="button" aria-label="Effacer la recherche"
          :class="$style.searchClear" @click="ui.paletteSearch = ''">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </label>
    </div>
    <div :class="$style.paletteContent">
      <nav aria-label="Catégories" :class="$style.categoryNavigation">
        <button type="button" :class="[$style.categoryButton, ui.category === 'all' ? $style.state1 : $style.state2]"
          :aria-pressed="ui.category === 'all'" @click="ui.category = 'all'">
          <i class="fa-solid fa-layer-group" :class="$style.iconAll" aria-hidden="true" /><span :class="$style.categoryLabel">Tous les blocs</span>
        </button>
        <div :class="$style.favoritesRow">
          <button type="button" :class="[$style.categoryButton, $style.favoriteCategory, ui.category === 'favorites' ? $style.state1 : $style.state2]"
            :aria-pressed="ui.category === 'favorites'" @click="ui.category = 'favorites'">
            <i class="fa-solid fa-star" :class="$style.iconStructure" aria-hidden="true" /><span :class="$style.categoryLabel">Favoris</span>
          </button>
          <button type="button" :class="$style.favoritesManage" aria-label="Gérer les favoris"
            :aria-expanded="editingFavorites" @click="editingFavorites = !editingFavorites">
            <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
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
        <div v-for="family in categoryFamilies" :key="family.key" :class="$style.familySection">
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
              :class="[$style.categoryButton, ui.category === cat.key ? $style.state1 : $style.state2]"
              :aria-pressed="ui.category === cat.key" @click="ui.category = cat.key">
              <i class="fa-solid" :class="`fa-${cat.icon}`" aria-hidden="true" /><span :class="$style.categoryLabel">{{ cat.label }}</span>
            </button>
          </div>
        </div>
      </nav>
      <div id="palette-container"  :class="$style.paletteContainer">
        <button v-for="[key, def] in visibleBlocks" :key="key" type="button" draggable="true"
          :data-palette-key="key" :data-color="def.color"
          
          :class="[$style.paletteBlock, blockColors[def.color]]" @dragstart="startPaletteDrag($event, key)"
          @pointerdown="startTouchPaletteDrag($event, key, () => emit('touch-drag-start'))"
          @click="if (!consumeTouchClick()) { workspace.addBlock(key, {}, workspace.activeFunctionId); emit('block-added') }">
          <span  :class="$style.blockLabel"><i class="fa-solid fa-puzzle-piece"  :class="$style.i2" /><span  :class="$style.blockTitle">{{ def.title }}</span></span>
          <i class="fa-solid fa-plus"  :class="$style.i1" />
        </button>
        <p v-if="visibleBlocks.length === 0" :class="$style.emptyState" role="status">
          {{ terms.length ? 'Aucun bloc ne correspond à cette recherche.' : 'Aucun bloc dans cette catégorie.' }}
        </p>
      </div>
    </div>
  </aside>
</template>

<style module>
.palettePanel {
z-index: 10;
display: flex;
width: calc(var(--spacing) * 112);
flex-shrink: 0;
flex-direction: column;
border-right-style: var(--ui-border-style);
border-right-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);

}

.paletteHeader {
display: flex;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
padding: calc(var(--spacing) * 3);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
--ui-tracking: var(--tracking-wider);
letter-spacing: var(--tracking-wider);
color: var(--color-slate-400);
text-transform: uppercase;

}


.searchWrapper {
  flex-shrink: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--color-slate-800);
  background-color: var(--color-slate-900);
}
.searchField {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--color-slate-700);
  border-radius: var(--radius-lg);
  color: var(--color-slate-400);
  background-color: var(--color-slate-950);
  font-size: var(--text-xs);
}
.searchField:focus-within { border-color: var(--color-brand-500); }
.searchInput {
  min-width: 0;
  width: 100%;
  flex: 1;
  outline: none;
  background: transparent;
  color: var(--color-slate-200);
  font: inherit;
}
.searchInput::placeholder { color: var(--color-slate-500); }
.searchClear {
  flex-shrink: 0;
  color: var(--color-slate-400);
  cursor: pointer;
}
.familySection { display: flex; flex-direction: column; gap: 3px; }
.familyButton {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px;
  border: 0;
  color: var(--color-slate-200);
  text-align: left;
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}
.familyButton:hover, .favoritesManage:hover { background-color: var(--color-slate-800); }
.familyLabel { flex: 1; min-width: 0; white-space: normal; overflow-wrap: anywhere; line-height: 1.35; }
.familyCategories { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding-left: 12px; }
.favoritesRow { display: flex; align-items: stretch; gap: 2px; min-width: 0; }
.favoriteCategory { flex: 1; min-width: 0; }
.favoritesManage {
  padding: 0 10px;
  color: var(--color-slate-400);
  cursor: pointer;
  font-size: 11px;
}
.favoritesEditor { padding: 5px 4px 8px; }
.favoritesHelp { padding: 5px 6px; color: var(--color-slate-400); font-size: 10px; }
.favoritesList { display: flex; flex-direction: column; max-height: 176px; overflow-y: auto; }
.favoriteOption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 6px;
  color: var(--color-slate-300);
  text-align: left;
  font-size: 10px;
}
.favoriteOption > span { flex: 1; min-width: 0; white-space: normal; overflow-wrap: anywhere; }
.favoriteOption > i { flex-shrink: 0; }
.favoriteOption:hover { background-color: var(--color-slate-800); }
.favoriteOption[aria-pressed="true"] { color: var(--color-brand-400); }
.emptyState {
  padding: 16px 4px;
  color: var(--color-slate-400);
  text-align: center;
  font-size: var(--text-xs);
}

.i4 {
color: var(--color-brand-500);

}

.paletteContent {
display: flex;
flex: 1;
min-height: 0;
min-width: 0;
overflow: hidden;
}

.categoryNavigation {
display: flex;
width: 224px;
min-width: 0;
flex-shrink: 0;
flex-direction: column;
gap: 4px;
overflow-y: auto;
overflow-x: hidden;
border-right-style: var(--ui-border-style);
border-right-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
padding-block: calc(var(--spacing) * 2);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
}

.categoryButton {
display: flex;
width: 100%;
min-width: 0;
flex-direction: row;
align-items: center;
justify-content: flex-start;
gap: 8px;
border-left-style: var(--ui-border-style);
border-left-width: 2px;
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 2);
font-size: 11px;
text-align: left;
cursor: pointer;
}

.categoryLabel {
flex: 1;
min-width: 0;
white-space: normal;
overflow-wrap: anywhere;
line-height: 1.35;
}
.categoryButton > i,
.familyButton > i,
.favoritesManage > i {
flex-shrink: 0;
}

.i3 {
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));

}

.paletteContainer {
display: flex;
flex: 1;
min-width: 0;
min-height: 0;
flex-direction: column;
gap: 8px;
overflow-y: auto;
padding: calc(var(--spacing) * 3);
}

.paletteBlock {
gap: 8px;
display: flex;
flex-shrink: 0;
width: 100%;
align-items: center;
justify-content: space-between;
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-left-style: var(--ui-border-style);
border-left-width: 4px;
border-color: var(--color-slate-800);
padding: calc(var(--spacing) * 2.5);
text-align: left;
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-shadow: 0 4px 6px -1px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 2px 4px -2px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
-webkit-user-select: none;
user-select: none;
&:hover {
    @media (hover: hover) {
      border-color: var(--color-brand-500);
    }
  }
cursor:grab; transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease;
}

.blockLabel {
gap: 8px;
display: flex;
align-items: center;

}

.i2 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-400);

}

.blockTitle {
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-200);

}

.i1 {
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-500);
&:hover {
    @media (hover: hover) {
      color: var(--color-brand-400);
    }
  }

}

.state1 {
border-color: var(--color-brand-500);
background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 80%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-800) 80%, transparent);
  }
color: var(--color-brand-400);

}

.state2 {
border-color: transparent;
color: var(--color-slate-400);
&:hover {
    @media (hover: hover) {
      background-color: color-mix(in srgb, oklch(27.9% 0.041 260.031) 80%, transparent);
      @supports (color: color-mix(in lab, red, red)) {
        background-color: color-mix(in oklab, var(--color-slate-800) 80%, transparent);
      }
    }
  }

}

.iconAll { color:#2dd4bf; }
.iconStructure { color:#f59e0b; }
.iconIo { color:#2dd4bf; }
.iconMatrix { color:#f472b6; }
.iconControl { color:#fb923c; }
.iconOperations { color:#22d3ee; }
.iconSerial { color:#60a5fa; }
@media (pointer: coarse) { .paletteBlock { touch-action:auto; } }
@media (min-width: 1025px) { .paletteHeader { padding-right: 36px; } }

@media (max-width: 560px) {
  .paletteContent { flex-direction: column; }
  .categoryNavigation {
    width: 100%;
    max-height: 42%;
    border-right-width: 0;
    border-bottom: 1px solid var(--color-slate-800);
  }
}
</style>
