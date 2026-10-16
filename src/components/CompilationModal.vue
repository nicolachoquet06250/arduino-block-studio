<script setup lang="ts">
import { useCompilerStore } from '@/stores/compiler'

const compiler = useCompilerStore()
</script>

<template>
  <div v-if="compiler.open" id="compilation-modal" :class="$style.overlay" @click.self="compiler.close">
    <section role="dialog" aria-modal="true" aria-labelledby="compilation-title" :class="$style.dialog">
      <div :class="$style.header">
        <h3 id="compilation-title" :class="$style.title">
          <i class="fa-solid fa-microchip" aria-hidden="true" />
          Compilation Arduino Uno
        </h3>
        <button type="button" aria-label="Fermer la compilation" :class="$style.close" @click="compiler.close">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
      <p id="compilation-status" role="status" :class="$style.status">
        <i class="fa-solid" :class="compiler.status === 'running' ? 'fa-spinner fa-spin' : compiler.status === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'" aria-hidden="true" />
        {{ compiler.status === 'running' ? 'Compilation en cours…' : compiler.status === 'success' ? 'Compilation terminée' : 'Échec de la compilation' }}
      </p>
      <pre id="compilation-logs" :class="$style.logs" aria-label="Journaux de compilation">{{ compiler.logs.join('\n') }}</pre>
      <p :class="$style.hint">Cible : Arduino Uno R3 uniquement. Le fichier .hex est destiné à un outil de téléversement AVR, pas à une copie directe sur le port USB.</p>
      <div :class="$style.footer">
        <button v-if="compiler.status === 'success'" type="button" :class="$style.download" @click="compiler.download('hex')">
          <i class="fa-solid fa-download" aria-hidden="true" /> Télécharger .hex
        </button>
        <button v-if="compiler.status === 'success'" type="button" :class="$style.secondary" @click="compiler.download('bin')">
          Télécharger .bin
        </button>
        <button type="button" :class="$style.secondary" @click="compiler.close">Fermer</button>
      </div>
    </section>
  </div>
</template>

<style module>
.overlay {
  position: fixed; inset: 0; z-index: 60; display: flex;
  justify-content: center; align-items: center; padding: 16px;
  background-color: rgb(2 6 23 / .8); backdrop-filter: blur(4px);
}
.dialog {
  width: 100%; max-width: 600px; max-height: calc(100dvh - 32px);
  display: flex; flex-direction: column; gap: 14px;
  border: 1px solid var(--color-slate-800); border-radius: var(--radius-xl);
  background-color: var(--color-slate-900); padding: 20px;
  box-shadow: 0 25px 50px -12px rgb(0 0 0 / .25);
}
.header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--color-slate-800); }
.title { display: flex; align-items: center; gap: 8px; font-size: var(--text-sm); font-weight: var(--font-weight-bold); color: var(--color-slate-100); }
.title i { color: var(--color-brand-500); }
.close { color: var(--color-slate-400); font-size: var(--text-sm); }
.close:hover { color: var(--color-slate-100); }
.status { display: flex; align-items: center; gap: 8px; font-size: var(--text-sm); color: var(--color-slate-200); }
.logs {
  min-height: 130px; max-height: 40vh; overflow: auto; white-space: pre-wrap;
  overflow-wrap: anywhere; border: 1px solid var(--color-slate-800);
  border-radius: var(--radius-lg); background: var(--color-slate-950);
  color: var(--color-emerald-400); padding: 12px;
  font-size: var(--text-xs); font-family: var(--font-mono);
  line-height: var(--leading-relaxed);
}
.hint { font-size: var(--text-xs); color: var(--color-slate-400); }
.footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.secondary, .download {
  display: inline-flex; align-items: center; gap: 7px; padding: 7px 12px;
  border-radius: var(--radius-lg); font-size: var(--text-xs);
}
.secondary { border: 1px solid var(--color-slate-700); background-color: var(--color-slate-800); color: var(--color-slate-200); }
.download { background-color: var(--color-brand-600); color: var(--color-white); }
.secondary:hover { background-color: var(--color-slate-700); }
.download:hover { background-color: var(--color-brand-500); }
</style>
