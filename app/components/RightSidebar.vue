<script setup lang="ts">
import { useUiStore } from '~/stores/ui'
import ArduinoSimulator from './ArduinoSimulator.vue'
import CodePanel from './CodePanel.vue'
import SerialMonitor from './SerialMonitor.vue'
import SerialPlot from './SerialPlot.vue'
import DebuggerPanel from './DebuggerPanel.vue'
const ui = useUiStore()
</script>
<template>
  <aside  :class="$style.inspectorPanel">
    <div  :class="$style.inspectorTabs">
      <button id="tab-btn-code"  :class="[$style.codeTab, ui.rightTab === 'code' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'code'"><i class="fa-solid fa-code" /><span>Code C++ (.ino)</span></button>
      <button id="tab-btn-sim"  :class="[$style.simulatorTab, ui.rightTab === 'sim' ? $style.state3 : $style.state4]" @click="ui.rightTab = 'sim'"><i class="fa-solid fa-vr-cardboard" /><span>Simulateur Arduino</span></button>
      <button id="tab-btn-serial" :class="[$style.codeTab, ui.rightTab === 'serial' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'serial'"><i class="fa-solid fa-terminal" /><span>Série USB</span></button>
      <button id="tab-btn-plot" :class="[$style.codeTab, ui.rightTab === 'plot' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'plot'"><i class="fa-solid fa-chart-line" /><span>Graphique</span></button>
      <button id="tab-btn-debug" :class="[$style.codeTab, ui.rightTab === 'debug' ? $style.state1 : $style.state2]" @click="ui.rightTab = 'debug'"><i class="fa-solid fa-bug" /><span>Débogage</span></button>
    </div>
    <ArduinoSimulator v-show="ui.rightTab === 'sim'" />
    <CodePanel v-show="ui.rightTab === 'code'" />
    <SerialMonitor v-show="ui.rightTab === 'serial'" />
    <SerialPlot v-show="ui.rightTab === 'plot'" />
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
border-color: var(--abs-line);
background-color: var(--abs-surface);

}

.inspectorTabs {
display: flex;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--abs-line);
background-color: var(--abs-surface);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-font-weight: var(--font-weight-semibold);
font-weight: var(--font-weight-semibold);
min-width: 0;
overflow-x: auto;
overflow-y: hidden;
scrollbar-width: thin;
scrollbar-color: var(--abs-muted) transparent;
}
.inspectorTabs::-webkit-scrollbar { height: 3px; }
.inspectorTabs::-webkit-scrollbar-thumb { background: var(--abs-muted); border-radius: 3px; }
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
.inspectorTabs button { gap: 8px; padding: 12px 14px; font-size: 11px; }
.inspectorTabs button i { flex-shrink: 0; }
.inspectorTabs span { white-space: nowrap; }

.state1 {
border-color: var(--abs-accent);
background-color: var(--abs-surface);
color: var(--abs-accent-soft);

}

.state2 {
border-color: transparent;
color: var(--abs-muted);
&:hover {
    @media (hover: hover) {
      color: var(--abs-text);
    }
  }

}

.state3 {
border-color: var(--abs-accent);
background-color: var(--abs-surface);
color: var(--abs-accent-soft);

}

.state4 {
border-color: transparent;
color: var(--abs-muted);
&:hover {
    @media (hover: hover) {
      color: var(--abs-text);
    }
  }

}
</style>
