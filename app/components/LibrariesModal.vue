<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useProjectsStore } from '~/stores/projects'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { arduinoLibraries } from '~/services/arduinoLibraries'
import { generateArduinoCode } from '~/services/arduinoCode'

const projects = useProjectsStore()
const workspace = useWorkspaceStore()
const ui = useUiStore()
const search = ref('')
const dialog = ref<HTMLDialogElement>()
watch(dialog, element => element?.showModal?.())
const normalize = (text: string) => text.toLocaleLowerCase('fr').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const automaticSource = computed(() => generateArduinoCode(workspace.blocks))
const shown = computed(() => arduinoLibraries.filter(lib =>
  normalize([lib.name, lib.header, lib.category, lib.description].join(' '))
    .includes(normalize(search.value.trim()))))
function automatic(header: string): boolean {
  return automaticSource.value.includes('#include <' + header + '>')
}
function selected(id: typeof arduinoLibraries[number]['id']): boolean {
  return projects.selectedLibraries.includes(id)
}
</script>

<template>
  <dialog v-if="ui.librariesOpen" id="libraries-modal" ref="dialog" role="dialog" aria-modal="true"
    aria-labelledby="libraries-title" :class="$style.dialog"
    @cancel="ui.librariesOpen = false" @click.self="ui.librariesOpen = false">
    <section :class="$style.content">
      <header :class="$style.heading">
        <div>
          <h3 id="libraries-title">Bibliothèques Arduino</h3>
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
      <label :class="$style.search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input id="library-search" v-model="search" type="search" aria-label="Rechercher une bibliothèque"
          placeholder="Rechercher par bibliothèque ou usage…" autofocus />
      </label>
      <div :class="$style.catalog">
        <article v-for="lib in shown" :key="lib.id" :data-library-id="lib.id" :class="$style.item">
          <div :class="$style.description">
            <div :class="$style.nameLine">
              <strong>{{ lib.name }}</strong>
              <small v-if="automatic(lib.header)" :class="$style.auto">Requise par les blocs</small>
              <small v-else-if="selected(lib.id)" :class="$style.selected">Activée</small>
            </div>
            <p>{{ lib.description.replace(/\.$/, '') }} · #include &lt;{{ lib.header }}&gt;</p>
          </div>
          <button type="button" :data-library-toggle="lib.id" :disabled="automatic(lib.header) || !projects.activeProject"
            :aria-pressed="selected(lib.id) || automatic(lib.header)" :aria-label="(automatic(lib.header) ? 'Automatique' : selected(lib.id) ? 'Désactiver' : 'Activer') + ' ' + lib.name"
            :class="[$style.toggle, selected(lib.id) || automatic(lib.header) ? $style.enabled : '']"
            @click="projects.toggleLibrary(lib.id)">
            {{ automatic(lib.header) ? 'Automatique' : selected(lib.id) ? 'Désactiver' : 'Activer' }}
          </button>
        </article>
        <p v-if="!shown.length" role="status" :class="$style.help">Aucune bibliothèque compatible avec cette recherche.</p>
      </div>
      <p :class="$style.warning"><i class="fa-solid fa-circle-info" aria-hidden="true" /> Les bibliothèques externes téléchargées sur internet ne peuvent pas être installées avec ce gestionnaire. Leur prise en charge nécessite d'étendre la chaîne AVR WebAssembly.</p>
      <footer :class="$style.footer">
        <button type="button" :class="$style.primary" @click="ui.librariesOpen = false">Fermer</button>
      </footer>
    </section>
  </dialog>
</template>

<style module>
.dialog {
  width: min(940px, calc(100vw - 32px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 0;
  background: var(--abs-surface);
  color: var(--abs-text);
  border: 1px solid var(--abs-line);
  border-radius: 16px;
}
.dialog::backdrop { background: rgb(2 6 23 / 60%); }
.content { display: flex; flex-direction: column; gap: 12px; padding: 20px; }
.heading, .nameLine, .summary, .item, .search, .footer { display: flex; align-items: center; gap: 8px; }
.heading, .item { justify-content: space-between; }
.heading h3 { font-size: 16px; font-weight: 700; }
.subheading, .help, .description p, .summary { color: var(--abs-muted); font-size: 12px; }
.subheading { margin-top: 4px; overflow-wrap: anywhere; }
.close { padding: 8px; border-radius: 6px; }
.close:hover { background: var(--abs-surface-2); }
.summary, .nameLine { flex-wrap: wrap; }
.summary strong, .selected { color: var(--abs-accent-soft); }
.search {
  flex: none;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid var(--abs-line);
  border-radius: 10px;
  color: var(--abs-muted);
  background: var(--abs-bg);
  font-size: 13.5px;
}
.search:focus-within { border-color: var(--abs-accent); outline: 1px solid var(--abs-accent); }
.search input { flex: 1; min-width: 0; color: var(--abs-text); background: transparent; outline: none; }
.catalog { display: grid; gap: 12px; }
.nameLine strong { font-size: 14px; font-weight: 600; }
.nameLine small { font-size: 11px; }
.description p { margin-top: 3px; overflow-wrap: anywhere; }
.auto, .warning { color: var(--abs-amber-soft); }
.toggle, .primary {
  flex: none;
  min-width: 120px;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--abs-line);
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
}
.toggle:hover:not(:disabled) { border-color: var(--abs-accent); }
.toggle:disabled { opacity: .7; cursor: not-allowed; }
.enabled { color: var(--abs-accent-soft); }
.warning { display: flex; align-items: baseline; gap: 8px; font-size: 11px; }
.footer { justify-content: flex-end; }
.primary { color: #042f2e; background: #2dd4bf; }
@media (max-width: 480px) {
  .content { padding: 16px; }
  .toggle, .primary { min-width: 98px; padding: 6px; font-size: 12px; }
  .search { font-size: 12px; padding-inline: 8px; }
}
</style>
