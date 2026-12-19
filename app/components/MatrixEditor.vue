<script setup lang="ts">
import { computed } from 'vue'
import { normalizeGrid } from '#shared/data/matrixPatterns'
const props = defineProps<{ modelValue: number[] }>()
const emit = defineEmits<{ 'update:modelValue': [grid: number[]] }>()
const cells = computed(() => normalizeGrid(props.modelValue))
function toggle(index: number) {
  const grid = [...cells.value]
  grid[index] = grid[index] === 1 ? 0 : 1
  emit('update:modelValue', grid)
}
</script>

<template>
  <div  @click.stop :class="$style.div2">
    <div  :class="$style.div1">
      <span  :class="$style.span1"><i class="fa-solid fa-border-all"  :class="$style.i1" /> Grille 8x8</span>
      <button type="button"  @click.stop="emit('update:modelValue', Array(64).fill(0))" :class="$style.button2">Réinitialiser</button>
    </div>
    <div  role="group" aria-label="Éditeur matrice LED 8 par 8" :class="$style.editeurMatriceLED8Par81">
      <button v-for="(cell, i) in cells" :key="i" type="button" :aria-label="`Pixel ligne ${Math.floor(i / 8) + 1}, colonne ${(i % 8) + 1}`" :aria-pressed="cell === 1"
        
        :class="[$style.button1, cell ? $style.state1 : $style.state2]"
        @click.stop="toggle(i)" />
    </div>
  </div>
</template>

<style module>
.div2 {
margin-block: calc(var(--spacing) * 2);
display: flex;
flex-direction: column;
align-items: center;
gap: calc(var(--spacing) * 2);
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-slate-950);
padding: calc(var(--spacing) * 2.5);
-webkit-user-select: none;
user-select: none;

}

.div1 {
align-items: center;
gap: 8px;
display: flex;
width: 100%;
justify-content: space-between;
border-bottom-style: var(--ui-border-style);
border-bottom-width: 1px;
border-color: var(--color-slate-800);
padding-bottom: calc(var(--spacing) * 1);
font-family: var(--font-mono);
font-size: 11px;
color: var(--color-slate-400);

}

.span1 {
display: flex;
align-items: center;
gap: calc(var(--spacing) * 1.5);

}

.i1 {
color: var(--color-pink-400);

}

.button2 {
font-size: 10px;
color: var(--color-pink-400);
&:hover {
    @media (hover: hover) {
      color: var(--color-pink-300);
    }
  }
&:hover {
    @media (hover: hover) {
      text-decoration-line: underline;
    }
  }

}

.editeurMatriceLED8Par81 {
display: grid;
height: calc(var(--spacing) * 40);
width: calc(var(--spacing) * 40);
grid-template-columns: repeat(8, minmax(0, 1fr));
gap: calc(var(--spacing) * 1);
border-radius: 0.25rem;
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: var(--color-black);
padding: calc(var(--spacing) * 1.5);
--ui-shadow: inset 0 2px 4px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.05));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);

}

.button1 {
height: 100%;
width: 100%;
border-radius: var(--radius-sm);
border-style: var(--ui-border-style);
border-width: 1px;
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));

}

.state1 {
border-color: var(--color-pink-400);
background-color: var(--color-pink-500);
--ui-shadow: 0 1px 3px 0 var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
--ui-shadow-color: oklch(65.6% 0.241 354.308);
@supports (color: color-mix(in lab, red, red)) {
    --ui-shadow-color: color-mix(in oklab, var(--color-pink-500) var(--ui-shadow-alpha), transparent);
  }

}

.state2 {
border-color: var(--color-slate-900);
background-color: var(--color-slate-800);
&:hover {
    @media (hover: hover) {
      background-color: var(--color-slate-700);
    }
  }

}
</style>
