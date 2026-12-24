<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { analyzePinResources } from '~/services/pinDiagnostics'

const workspace = useWorkspaceStore()
const ui = useUiStore()
const issues = computed(() => analyzePinResources(workspace.activeBlocks))
const errors = computed(() => issues.value.filter(item => item.severity === 'error').length)
const warnings = computed(() => issues.value.filter(item => item.severity === 'warning').length)
async function goTo(id: string) {
  const fn = workspace.containingFunction(id)
  workspace.selectFunction(fn)
  ui.pinDiagnosticsOpen = false
  await nextTick()
  const item = [...document.querySelectorAll<HTMLElement>('[data-block-id]')]
    .find(element => element.dataset.blockId === id)
  item?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  if (item) {
    item.style.outline = '2px solid var(--color-brand-500)'
    window.setTimeout(() => { item.style.outline = '' }, 1600)
  }
}
</script>

<template>
  <div v-if="ui.pinDiagnosticsOpen" id="pin-diagnostics-modal" :class="$style.overlay"
    @click.self="ui.pinDiagnosticsOpen = false">
    <section role="dialog" aria-modal="true" aria-labelledby="pin-diagnostics-title" :class="$style.dialog">
      <div :class="$style.header">
        <h3 id="pin-diagnostics-title" :class="$style.title">
          <i class="fa-solid fa-microchip" aria-hidden="true" /> Vérification des broches
        </h3>
        <button aria-label="Fermer les diagnostics" type="button" :class="$style.close" @click="ui.pinDiagnosticsOpen = false">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
      <p :class="$style.help">Analyse statique des broches et ressources de l'Arduino Uno R3. Aucun programme n'est transféré à la carte.</p>
      <div :class="$style.stats">
        <span><strong :class="$style.danger">{{ errors }}</strong> conflit{{ errors > 1 ? 's' : '' }}</span>
        <span><strong :class="$style.warn">{{ warnings }}</strong> avertissement{{ warnings > 1 ? 's' : '' }}</span>
        <span><strong>{{ issues.length }}</strong> diagnostic{{ issues.length > 1 ? 's' : '' }}</span>
      </div>
      <div :class="$style.list">
        <p v-if="!issues.length" :class="$style.ok"><i class="fa-solid fa-circle-check" aria-hidden="true" /> Aucun conflit statique détecté sur ce blueprint.</p>
        <article v-for="issue in issues" :key="issue.id" :data-issue-severity="issue.severity" :class="$style.item">
          <i class="fa-solid" :class="[issue.severity === 'error' ? 'fa-circle-xmark' : issue.severity === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info',
            issue.severity === 'error' ? $style.danger : issue.severity === 'warning' ? $style.warn : $style.info]" aria-hidden="true" />
          <div :class="$style.description">
            <strong>{{ issue.title }}</strong>
            <p>{{ issue.message }}</p>
            <small v-if="issue.pin">Broche : {{ issue.pin }}</small>
            <div :class="$style.links">
              <button v-for="id in issue.blockIds.slice(0, 5)" :key="id" type="button" :class="$style.link" @click="goTo(id)">Voir le bloc <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></button>
            </div>
          </div>
        </article>
      </div>
      <p :class="$style.help">Les variables calculant des numéros de broches ne peuvent pas être complètement vérifiées avant l'exécution. Une validation sur montage réel reste nécessaire.</p>
      <div :class="$style.footer">
        <button type="button" :class="$style.primary" @click="ui.pinDiagnosticsOpen = false">Fermer</button>
      </div>
    </section>
  </div>
</template>

<style module>
.overlay { position:fixed; inset:0; z-index:65; display:flex; align-items:center; justify-content:center; padding:16px; background:rgb(2 6 23 / .8); backdrop-filter:blur(4px); }
.dialog { width:100%; max-width:680px; max-height:calc(100dvh - 32px); display:flex; flex-direction:column; gap:12px; padding:20px; border:1px solid var(--color-slate-800); border-radius:var(--radius-xl); background:var(--color-slate-900); color:var(--color-slate-200); box-shadow:0 25px 50px -12px rgb(0 0 0 / .25); }
.header { display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--color-slate-800); padding-bottom:12px; }
.title { display:flex; align-items:center; gap:8px; font-size:var(--text-sm); font-weight:var(--font-weight-bold); }
.title i { color:var(--color-brand-500); }
.close { color:var(--color-slate-400); }
.close:hover { color:var(--color-slate-100); }
.help { color:var(--color-slate-400); font-size:var(--text-xs); }
.stats { display:flex; gap:12px; flex-wrap:wrap; font-size:var(--text-xs); }
.stats span { display:inline-flex; align-items:center; gap:5px; }
.danger { color:var(--color-red-400); }
.warn { color:var(--color-amber-400); }
.info { color:var(--color-blue-400); }
.ok { color:var(--color-emerald-400); font-size:var(--text-sm); }
.list { display:flex; flex-direction:column; gap:7px; overflow-y:auto; min-height:40px; }
.item { display:flex; align-items:flex-start; gap:10px; padding:12px; border:1px solid var(--color-slate-800); border-radius:var(--radius-lg); background:var(--color-slate-950); font-size:var(--text-xs); }
.item > i { padding-top:2px; }
.description { flex:1; min-width:0; }
.description strong { color:var(--color-slate-100); }
.description p { margin-top:5px; color:var(--color-slate-300); }
.description small { display:block; margin-top:4px; color:var(--color-slate-500); }
.links { display:flex; flex-wrap:wrap; gap:7px; margin-top:7px; }
.link { color:var(--color-brand-400); font-size:11px; }
.link:hover { text-decoration:underline; }
.footer { display:flex; justify-content:flex-end; border-top:1px solid var(--color-slate-800); padding-top:12px; }
.primary { background:var(--color-brand-600); color:var(--color-white); border-radius:var(--radius-lg); padding:7px 12px; font-size:var(--text-xs); }
.primary:hover { background:var(--color-brand-500); }
@media (max-width:520px) { .dialog { padding:12px; } }
</style>
