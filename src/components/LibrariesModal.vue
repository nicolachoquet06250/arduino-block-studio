<script setup lang="ts">
import { computed, ref } from 'vue'
import { useProjectsStore } from '@/stores/projects'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'
import { arduinoLibraries } from '@/services/arduinoLibraries'
import { generateArduinoCode } from '@/services/arduinoCode'

const projects = useProjectsStore()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const search = ref('')
const automaticSource = computed(() => generateArduinoCode(workspace.blocks))
const shown = computed(() => arduinoLibraries.filter(lib =>
  (lib.name + ' ' + lib.category + ' ' + lib.description).toLocaleLowerCase('fr')
    .includes(search.value.toLocaleLowerCase('fr').trim())))
function automatic(header: string): boolean {
  return automaticSource.value.includes('#include <' + header + '>')
}
function selected(id: typeof arduinoLibraries[number]['id']): boolean {
  return projects.selectedLibraries.includes(id)
}
</script>

<template>
  <div v-if="ui.librariesOpen" id="libraries-modal" :class="$style.overlay" @click.self="ui.librariesOpen = false">
    <section role="dialog" aria-modal="true" aria-labelledby="libraries-title" :class="$style.dialog">
      <header :class="$style.heading">
        <div>
          <h3 id="libraries-title"><i class="fa-solid fa-book" aria-hidden="true" /> Bibliothèques Arduino</h3>
          <p :class="$style.subheading">Projet : {{ projects.activeProject?.name || 'Non enregistré' }} · Arduino Uno R3</p>
        </div>
        <button type="button" aria-label="Fermer les bibliothèques" :class="$style.close" @click="ui.librariesOpen = false">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>
      <p :class="$style.help">Active les en-têtes déjà disponibles dans le compilateur AVR embarqué. Les bibliothèques requises par tes blocs sont automatiquement incluses.</p>
      <div :class="$style.summary">
        <strong>{{ projects.selectedLibraries.length }}</strong> sélection{{ projects.selectedLibraries.length > 1 ? 's' : '' }} manuelle{{ projects.selectedLibraries.length > 1 ? 's' : '' }}
        <span>· Arduino.h inclus par défaut</span>
      </div>
      <input id="library-search" v-model="search" type="search" :class="$style.search" aria-label="Rechercher une bibliothèque"
        placeholder="Rechercher par bibliothèque ou usage…" />
      <div :class="$style.catalog">
        <article v-for="lib in shown" :key="lib.id" :data-library-id="lib.id" :class="$style.item">
          <div :class="$style.icon"><i class="fa-solid fa-puzzle-piece" aria-hidden="true" /></div>
          <div :class="$style.description">
            <div :class="$style.nameLine">
              <strong>{{ lib.name }}</strong>
              <small v-if="automatic(lib.header)" :class="$style.auto">Requise par les blocs</small>
              <small v-else-if="selected(lib.id)" :class="$style.selected">Activée</small>
            </div>
            <p>{{ lib.description }}</p>
            <small :class="$style.meta">{{ lib.category }} · #include &lt;{{ lib.header }}&gt;</small>
          </div>
          <button type="button" :data-library-toggle="lib.id" :disabled="automatic(lib.header) || !projects.activeProject"
            :aria-pressed="selected(lib.id) || automatic(lib.header)"
            :class="[$style.toggle, selected(lib.id) || automatic(lib.header) ? $style.enabled : '']"
            @click="projects.toggleLibrary(lib.id)">
            {{ automatic(lib.header) ? 'Automatique' : selected(lib.id) ? 'Désactiver' : 'Activer' }}
          </button>
        </article>
        <p v-if="!shown.length" :class="$style.help">Aucune bibliothèque compatible avec cette recherche.</p>
      </div>
      <p :class="$style.warning"><i class="fa-solid fa-circle-info" aria-hidden="true" /> Les bibliothèques externes téléchargées sur internet ne peuvent pas être installées avec ce gestionnaire. Leur prise en charge nécessite d'étendre la chaîne AVR WebAssembly.</p>
      <footer :class="$style.footer">
        <button type="button" :class="$style.primary" @click="ui.librariesOpen = false">Fermer</button>
      </footer>
    </section>
  </div>
</template>

<style module>
.overlay { position:fixed; inset:0; z-index:70; display:flex; align-items:center; justify-content:center; padding:14px; background:rgb(2 6 23 / .8); backdrop-filter:blur(4px); }
.dialog { width:100%; max-width:690px; max-height:calc(100dvh - 28px); display:flex; flex-direction:column; gap:14px; padding:20px; border:1px solid var(--color-slate-800); border-radius:var(--radius-xl); background:var(--color-slate-900); color:var(--color-slate-200); box-shadow:0 24px 60px rgb(0 0 0 / .35); }
.heading,.nameLine { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.heading h3 { display:flex; gap:10px; align-items:center; font-weight:var(--font-weight-semibold); font-size:var(--text-sm); }
.heading h3 i { color:var(--color-brand-500); }
.subheading,.help,.meta { font-size:var(--text-xs); color:var(--color-slate-400); }
.subheading { margin-top:6px; }
.close { color:var(--color-slate-400); padding:6px; }
.summary { display:flex; gap:7px; align-items:center; font-size:var(--text-xs); color:var(--color-slate-400); }
.summary strong { color:var(--color-brand-400); }
.search { width:100%; padding:10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); color:var(--color-slate-100); background:var(--color-slate-950); }
.catalog { display:flex; flex-direction:column; gap:8px; min-height:0; overflow-y:auto; }
.item { display:flex; align-items:center; gap:12px; padding:12px; border:1px solid var(--color-slate-800); border-radius:var(--radius-md); background:var(--color-slate-950); }
.icon { display:flex; align-items:center; justify-content:center; height:34px; width:34px; flex-shrink:0; border-radius:var(--radius-md); background:var(--color-slate-800); color:var(--color-brand-400); }
.description { min-width:0; flex:1; }
.nameLine { justify-content:flex-start; flex-wrap:wrap; }
.nameLine strong { font-size:var(--text-sm); color:var(--color-slate-100); }
.nameLine small { font-size:10px; }
.description p { margin-block:4px; font-size:var(--text-xs); color:var(--color-slate-300); }
.auto { color:var(--color-amber-400); }
.selected { color:var(--color-emerald-400); }
.toggle { padding:7px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); color:var(--color-slate-100); font-size:var(--text-xs); background:var(--color-slate-800); flex-shrink:0; }
.toggle:hover:not(:disabled) { border-color:var(--color-brand-500); }
.toggle:disabled { opacity:.6; cursor:not-allowed; }
.enabled { color:var(--color-brand-400); }
.warning { display:flex; gap:8px; align-items:flex-start; color:var(--color-amber-400); font-size:11px; }
.footer { display:flex; justify-content:flex-end; border-top:1px solid var(--color-slate-800); padding-top:12px; }
.primary { padding:8px 14px; border-radius:var(--radius-md); background:var(--color-brand-600); color:var(--color-white); font-size:var(--text-xs); }
@media (max-width:520px) { .dialog { padding:12px; } .item { flex-wrap:wrap; } .toggle { margin-left:auto; } }
</style>
