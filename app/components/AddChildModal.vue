<script setup lang="ts">
import { computed } from 'vue'
import { childActionKeys } from '#shared/data/blocks'
import { useUiStore } from '~/stores/ui'
import { useWorkspaceStore } from '~/stores/workspace'
const ui = useUiStore()
const workspace = useWorkspaceStore()
const actions = [
  { key: 'switch_branch', label: 'Cas / Défaut (case/default)', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'state_branch', label: 'État (actif/entrée/sortie)', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'state_transition', label: 'Changer d’état', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'if', label: 'Si (if)', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'else_if', label: 'Sinon Si (else if)', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'else', label: 'Sinon (else)', icon: 'fa-code-branch', color: 'actionLogic' },
  { key: 'function_call', label: 'Appeler fonction', icon: 'fa-code', color: 'actionLogic' },
  { key: 'function_return', label: 'Return', icon: 'fa-arrow-left', color: 'actionLogic' },
  { key: 'param', label: 'Param', icon: 'fa-cube', color: 'actionVar' },
  { key: 'variable', label: 'Variable', icon: 'fa-cube', color: 'actionVar' },
  { key: 'constant', label: 'Constante', icon: 'fa-lock', color: 'actionConst' },
  { key: 'pin_mode', label: 'Configurer Broche (pinMode)', icon: 'fa-plug', color: 'actionIo' },
  { key: 'digital_write', label: 'Ecrire Broche Numérique (digitalWrite)', icon: 'fa-bolt', color: 'actionDigital' },
  { key: 'analog_write', label: 'Ecrire PWM / Gradation (analogWrite)', icon: 'fa-sliders', color: 'actionIo' },
  { key: 'matrix_draw', label: 'Afficher sur Matrice LED 8x8', icon: 'fa-border-all', color: 'actionMatrix' },
  { key: 'delay', label: 'Attendre / Pause (delay)', icon: 'fa-clock', color: 'actionDelay' },
  { key: 'serial_begin', label: 'Initialiser Moniteur Série', icon: 'fa-desktop', color: 'actionMonitor' },
  { key: 'serial_print', label: 'Afficher sur Moniteur Série', icon: 'fa-terminal', color: 'actionPrint' },
  { key: 'servo_write', label: 'Pivoter Servomoteur', icon: 'fa-fan', color: 'actionServo' },

] as const satisfies ReadonlyArray<{ key: typeof childActionKeys[number]; label: string; icon: string; color: string }>
const visibleActions = computed(() => {
  const key = ui.childModalParent ? workspace.findBlock(ui.childModalParent)?.key : undefined
  if (key === 'switch_control') return actions.filter(action => action.key === 'switch_branch')
  if (key === 'state_machine') return actions.filter(action => action.key === 'state_branch')
  return actions.filter(action => action.key !== 'switch_branch' && action.key !== 'state_branch')
})
function add(key: typeof childActionKeys[number]) {
  if (ui.childModalParent) workspace.addBlock(key, {}, ui.childModalParent)
  ui.childModalParent = null
}
</script>

<template>
  <div v-if="ui.childModalParent" id="add-child-modal"  @click.self="ui.childModalParent = null" :class="$style.addChildModal">
    <div role="dialog" aria-modal="true" aria-labelledby="modal-title"  :class="$style.div4">
      <div  :class="$style.div3">
        <h3 id="modal-title"  :class="$style.modalTitle"><i class="fa-solid fa-puzzle-piece"  :class="$style.i2" />Ajouter une instruction</h3>
        <button aria-label="Fermer"  @click="ui.childModalParent = null" :class="$style.fermer1"><i class="fa-solid fa-xmark" /></button>
      </div>
      <div  :class="$style.div2">
        <button v-for="action in visibleActions" :key="action.key"  @click="add(action.key)" :class="$style.button2">
          <i class="fa-solid" :class="[$style.i1, [action.icon, $style[action.color]]]" /><span>{{ action.label }}</span>
        </button>
      </div>
      <div  :class="$style.div1"><button  @click="ui.childModalParent = null" :class="$style.button1">Annuler</button></div>
    </div>
  </div>
</template>

<style module>
.addChildModal {
position: fixed;
inset: calc(var(--spacing) * 0);
z-index: 50;
display: flex;
align-items: center;
justify-content: center;
background-color: color-mix(in srgb, oklch(12.9% 0.042 264.695) 80%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-950) 80%, transparent);
  }
padding: calc(var(--spacing) * 4);
--ui-backdrop-blur: blur(var(--blur-sm));
-webkit-backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);
backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);

}

.div4 {
width: 100%;
max-width: var(--container-md);
:where(& > :not(:last-child)) {
    --ui-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 4) * var(--ui-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 4) * calc(1 - var(--ui-space-y-reverse)));
  }
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-900);
padding: calc(var(--spacing) * 5);
--ui-shadow: 0 25px 50px -12px var(--ui-shadow-color, rgb(0 0 0 / 0.25));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);

}

.div3 {
display: flex;
align-items: center;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
padding-bottom: calc(var(--spacing) * 3);

}

.modalTitle {
display: flex;
align-items: center;
gap: calc(var(--spacing) * 2);
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
--ui-font-weight: var(--font-weight-bold);
font-weight: var(--font-weight-bold);
color: var(--color-slate-100);

}

.i2 {
color: var(--color-brand-500);

}

.fermer1 {
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
color: var(--color-slate-400);
&:hover {
    @media (hover: hover) {
      color: var(--color-slate-200);
    }
  }

}

.div2 {
display: grid;
max-height: calc(var(--spacing) * 60);
grid-template-columns: repeat(1, minmax(0, 1fr));
gap: calc(var(--spacing) * 2);
overflow-y: auto;
padding-right: calc(var(--spacing) * 1);

}

.button2 {
display: flex;
width: 100%;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 3) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: color-mix(in srgb, oklch(37.2% 0.044 257.287) 60%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    border-color: color-mix(in oklab, var(--color-slate-700) 60%, transparent);
  }
background-color: var(--color-slate-800);
padding: calc(var(--spacing) * 2.5);
text-align: left;
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-200);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, visibility, content-visibility, overlay, pointer-events;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-700);
    }
  }

}

.i1 {
width: calc(var(--spacing) * 4);

}

.div1 {
display: flex;
justify-content: flex-end;
padding-top: calc(var(--spacing) * 2);

}

.button1 {
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-700);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 3);
padding-block: calc(var(--spacing) * 1.5);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
color: var(--color-slate-300);
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-700);
    }
  }

}

.actionIo { color:#2dd4bf; }
.actionDigital { color:#fbbf24; }
.actionMatrix { color:#f472b6; }
.actionDelay { color:#f87171; }
.actionMonitor { color:#60a5fa; }
.actionPrint { color:#4ade80; }
.actionServo { color:#c084fc; }
.actionLogic { color:#93c5fd; }
.actionVar { color:#86efac; }
.actionConst { color:#5eead4; }
</style>

