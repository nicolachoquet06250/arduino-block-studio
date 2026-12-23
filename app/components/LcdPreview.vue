<script setup lang="ts">
import { computed } from 'vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import type { Block } from '#shared/types/blocks'

const workspace = useWorkspaceStore()
const simulator = useSimulatorStore()
const attached = computed(() => {
  const scan = (blocks: Block[]): boolean => blocks.some(block =>
    block.key.startsWith('lcd_') || scan(block.children))
  return scan(workspace.activeBlocks)
})
const address = computed(() => {
  const find = (blocks: Block[]): Block | undefined => {
    for (const block of blocks) {
      if (block.key === 'lcd_i2c' && block.fields.mode === 'begin') return block
      const nested = find(block.children)
      if (nested) return nested
    }
  }
  const value = Number(find(workspace.activeBlocks)?.fields.address ?? 39)
  return '0x' + Math.max(1, Math.min(127, value)).toString(16).toUpperCase().padStart(2, '0')
})
</script>

<template>
  <section data-testid="lcd-preview" :class="$style.panel" aria-label="Aperçu de l'écran LCD I²C">
    <div :class="$style.heading">
      <div :class="$style.title"><i class="fa-solid fa-display" aria-hidden="true" /> Écran LCD I²C
        <span :class="$style.connection" :data-connected="attached">{{ attached ? 'Connecté' : 'En attente' }}</span>
      </div>
      <span :class="$style.meta">{{ simulator.lcdColumns }} × {{ simulator.lcdRows }} · {{ address }}</span>
    </div>
    <div :class="$style.frame">
      <div data-testid="lcd-screen" :class="[$style.screen, !simulator.lcdBacklight && $style.dark]"
        role="img" :aria-label="'Contenu LCD : ' + simulator.lcdCells.map(s => s.trimEnd()).join(' / ')">
        <pre v-for="(line, index) in simulator.lcdCells" :key="index" :data-lcd-row="index"
          :class="[$style.screenRow, simulator.lcdColumns === 20 && $style.twenty]">{{ line }}</pre>
      </div>
    </div>
    <div :class="$style.foot">
      <span>Curseur {{ simulator.lcdColumn }}:{{ simulator.lcdRow }} · {{ simulator.lcdCursorMode }}</span>
      <button type="button" :class="$style.light" :aria-pressed="simulator.lcdBacklight"
        aria-label="Basculer le rétroéclairage LCD" @click="simulator.lcdBacklight = !simulator.lcdBacklight">
        <i class="fa-solid fa-lightbulb" aria-hidden="true" />
        {{ simulator.lcdBacklight ? 'Éclairé' : 'Éteint' }}
      </button>
    </div>
  </section>
</template>

<style module>
.panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid var(--color-slate-800);
  border-radius: var(--radius-lg);
  background: var(--color-slate-900);
  padding: 10px;
  flex-shrink: 0;
}
.heading, .foot { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.title { display:flex; align-items:center; gap:6px; font-size:12px; font-weight:600; color:var(--color-slate-200); }
.title i { color:#74bc9e; }
.connection { font-weight:400; font-size:10px; color:var(--color-slate-500); }
.connection[data-connected="true"] { color:#6ee7b7; }
.meta, .foot { font-size:10px; color:var(--color-slate-500); }
.frame { padding:12px 10px; background:#222a27; border:1px solid #3f4b45; border-radius:5px; }
.screen {
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px;
  min-height:74px; padding:11px 5px; background:#9ccdb2;
  box-shadow:inset 0 2px 8px #263e335a, 0 0 12px #63c59d18;
  border:2px solid #425f51; border-radius:3px; color:#214536;
}
.screen.dark { background:#526859; color:#29382d; box-shadow:inset 0 2px 8px #263e33ab; }
.screenRow {
  font-family:ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size:clamp(11px, .95vw, 15px); font-weight:800; letter-spacing:0.03em; line-height:1.28;
  white-space:pre; margin:0; overflow:hidden; max-width:100%;
}
.screenRow.twenty { font-size:clamp(10px, .8vw, 12px); letter-spacing:0; }
.light { display:flex; align-items:center; gap:5px; background:none; color:#77ae95; font-size:10px; cursor:pointer; }
.light:hover { color:#a7dec1; }
</style>
