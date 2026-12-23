<script setup lang="ts">
import { watchEffect } from 'vue'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useUiStore } from '~/stores/ui'
import BlockAgent from './BlockAgent.vue'
import ArduinoSimulator from './ArduinoSimulator.vue'
import CodePanel from './CodePanel.vue'
import SerialMonitor from './SerialMonitor.vue'
import SerialPlot from './SerialPlot.vue'
import DebuggerPanel from './DebuggerPanel.vue'
const access = useEditorAccessStore()
const ui = useUiStore()
watchEffect(() => {
  if (access.demo && ['agent', 'serial', 'plot'].includes(ui.rightTab)) ui.rightTab = 'code'
})
</script>
<template>
  <aside  :class="$style.inspectorPanel">
    <div  :class="$style.inspectorTabs">
      <button id="tab-btn-code"  :class="[$style.codeTab, ui.rightTab === 'code' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'code'"><i class="fa-solid fa-code" /><span>Code C++ (.ino)</span></button>
      <button id="tab-btn-sim"  :class="[$style.simulatorTab, ui.rightTab === 'sim' ? $style.state3 : $style.state4]" @click="ui.rightTab = 'sim'"><i class="fa-solid fa-vr-cardboard" /><span>Simulateur Arduino</span></button>
      <button v-if="!access.demo" id="tab-btn-agent" :class="[$style.codeTab, ui.rightTab === 'agent' ? $style.state1 : $style.state2]"
        :aria-pressed="ui.rightTab === 'agent'" @click="ui.rightTab = 'agent'">
        <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />Agent IA
      </button>
      <button v-if="!access.demo" id="tab-btn-serial" :class="[$style.codeTab, ui.rightTab === 'serial' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'serial'"><i class="fa-solid fa-terminal" /><span>Série USB</span></button>
      <button v-if="!access.demo" id="tab-btn-plot" :class="[$style.codeTab, ui.rightTab === 'plot' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'plot'"><i class="fa-solid fa-chart-line" /><span>Graphique</span></button>
      <button id="tab-btn-debug" :class="[$style.codeTab, ui.rightTab === 'debug' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'debug'"><i class="fa-solid fa-bug" /><span>Débogage</span></button>
    </div>
    <BlockAgent v-if="!access.demo" v-show="ui.rightTab === 'agent'" />
    <ArduinoSimulator v-show="ui.rightTab === 'sim'" />
    <CodePanel v-show="ui.rightTab === 'code'" />
    <SerialMonitor v-if="!access.demo" v-show="ui.rightTab === 'serial'" />
    <SerialPlot v-if="!access.demo" v-show="ui.rightTab === 'plot'" />
    <DebuggerPanel v-show="ui.rightTab === 'debug'" />
  </aside>
</template>

<style module>
.inspectorPanel {
z-index: 10;
display: flex;
width: calc(var(--spacing) * 96);
flex-shrink: 0;
flex-direction: column;
border-left-style: var(--ui-border-style);
border-left-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);

}

.inspectorTabs {
flex-shrink: 0;
display: flex;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
min-width: 0;
overflow-x: auto;
overflow-y: hidden;
scrollbar-width: thin;
scrollbar-color: var(--color-slate-600) transparent;
}
.inspectorTabs::-webkit-scrollbar { height: 3px; }
.inspectorTabs::-webkit-scrollbar-thumb { background: var(--color-slate-600); border-radius: 3px; }
.inspectorTabs::-webkit-scrollbar-track { background: transparent; }

.simulatorTab {
display: flex;
flex: 0 0 auto;
white-space: nowrap;
align-items: center;
justify-content: center;
gap: 8px;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 2px;
padding-block: calc(var(--spacing) * 3);

}

.codeTab {
display: flex;
flex: 0 0 auto;
white-space: nowrap;
align-items: center;
justify-content: center;
gap: 8px;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 2px;
padding-block: calc(var(--spacing) * 3);

}
.inspectorTabs button { gap: 6px; padding: 12px 10px; font-size: 11px; }
.inspectorTabs button i { flex-shrink: 0; }
.inspectorTabs span { white-space: nowrap; }

.state1 {
border-color: var(--color-brand-500);
background-color: var(--color-slate-900);
color: var(--color-brand-400);

}

.state2 {
border-color: transparent;
color: var(--color-slate-400);
&:hover {
    @media (hover: hover) {
      color: var(--color-slate-200);
    }
  }

}

.state3 {
border-color: var(--color-brand-500);
background-color: var(--color-slate-900);
color: var(--color-brand-400);

}

.state4 {
border-color: transparent;
color: var(--color-slate-400);
&:hover {
    @media (hover: hover) {
      color: var(--color-slate-200);
    }
  }

}
</style>
