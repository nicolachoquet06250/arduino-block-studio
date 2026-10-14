<script setup lang="ts">
import { useWorkspaceStore } from '@/stores/workspace'
import { useBlockDnD } from '@/composables/useBlockDnD'
import WorkspaceBlock from './WorkspaceBlock.vue'
const workspace = useWorkspaceStore()
const { hover, acceptDrag, drop } = useBlockDnD()
function rootDrop(event: DragEvent) { drop(event, null, workspace.blocks.length) }
</script>

<template>
  <main  :class="$style.workspacePanel">
    <div  :class="$style.workspaceToolbar">
      <span  :class="$style.span1"><i class="fa-solid fa-hand-pointer"  :class="$style.i2" /> Zone de montage (Glisser / Déposer pour imbriquer)</span>
      <span id="block-count"  :class="$style.blockCount">{{ workspace.blockCount }} bloc{{ workspace.blockCount > 1 ? 's' : '' }}</span>
    </div>
    <div id="workspace"  @dragover="acceptDrag($event)" @dragleave.self="hover = null" @drop.self="rootDrop" :class="$style.workspaceViewport">
      <div v-if="workspace.blocks.length === 0" id="empty-notice"  :class="$style.emptyPlaceholder">
        <i class="fa-solid fa-puzzle-piece"  :class="$style.i1" />
        <p  :class="$style.p2">Glissez-déposez des blocs ici pour construire et imbriquer votre programme</p>
        <p  :class="$style.p1">Commencez par un bloc « Initialisation (Setup) » ou « Boucle (Loop) »</p>
      </div>
      <div id="workspace-blocks" 
        :class="[$style.blockList, hover === 'inside' ? $style.state1 : '']"
        @dragover="acceptDrag($event)" @drop="rootDrop">
        <WorkspaceBlock v-for="block in workspace.blocks" :key="block.id" :block="block" />
      </div>
    </div>
  </main>
</template>

<style module>
.workspacePanel {
position: relative;
display: flex;
flex: 1;
flex-direction: column;
overflow: auto;
background-color: var(--color-slate-950);
background-size:20px 20px; background-image:radial-gradient(circle,rgba(255,255,255,.07) 1px,transparent 1px);
}

.workspaceToolbar {
position: absolute;
top: calc(var(--spacing) * 3);
left: calc(var(--spacing) * 3);
z-index: 10;
display: flex;
align-items: center;
:where(& > :not(:last-child)) {
    --ui-space-x-reverse: 0;
    margin-inline-start: calc(calc(var(--spacing) * 2) * var(--ui-space-x-reverse));
    margin-inline-end: calc(calc(var(--spacing) * 2) * calc(1 - var(--ui-space-x-reverse)));
  }
border-radius: var(--radius-lg);
border-style: var(--ui-border-style);
border-width: 1px;
border-color: var(--color-slate-800);
background-color: color-mix(in srgb, oklch(20.8% 0.042 265.755) 90%, transparent);
@supports (color: color-mix(in lab, red, red)) {
    background-color: color-mix(in oklab, var(--color-slate-900) 90%, transparent);
  }
padding: calc(var(--spacing) * 1.5);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
--ui-shadow: 0 10px 15px -3px var(--ui-shadow-color, rgb(0 0 0 / 0.1)), 0 4px 6px -4px var(--ui-shadow-color, rgb(0 0 0 / 0.1));
box-shadow: var(--ui-inset-shadow), var(--ui-inset-ring-shadow), var(--ui-ring-offset-shadow), var(--ui-ring-shadow), var(--ui-shadow);
--ui-backdrop-blur: blur(8px);
-webkit-backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);
backdrop-filter: var(--ui-backdrop-blur,) var(--ui-backdrop-brightness,) var(--ui-backdrop-contrast,) var(--ui-backdrop-grayscale,) var(--ui-backdrop-hue-rotate,) var(--ui-backdrop-invert,) var(--ui-backdrop-opacity,) var(--ui-backdrop-saturate,) var(--ui-backdrop-sepia,);

}

.span1 {
padding-inline: calc(var(--spacing) * 2);
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);
color: var(--color-slate-400);

}

.i2 {
margin-right: calc(var(--spacing) * 1.5);
color: var(--color-brand-500);

}

.blockCount {
border-radius: var(--radius-md);
background-color: var(--color-slate-800);
padding-inline: calc(var(--spacing) * 2);
padding-block: calc(var(--spacing) * 0.5);
font-size: 10px;
color: var(--color-slate-300);

}

.workspaceViewport {
position: relative;
min-height: 800px;
min-width: 1000px;
flex: 1;
padding: calc(var(--spacing) * 10);

}

.emptyPlaceholder {
pointer-events: none;
position: absolute;
inset: calc(var(--spacing) * 0);
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
color: var(--color-slate-600);

}

.i1 {
margin-bottom: calc(var(--spacing) * 3);
font-size: var(--text-5xl);
line-height: var(--ui-leading, var(--text-5xl--line-height));
opacity: 30%;

}

.p2 {
font-size: var(--text-sm);
line-height: var(--ui-leading, var(--text-sm--line-height));
--ui-font-weight: var(--font-weight-medium);
font-weight: var(--font-weight-medium);

}

.p1 {
margin-top: calc(var(--spacing) * 1);
font-size: var(--text-xs);
line-height: var(--ui-leading, var(--text-xs--line-height));
opacity: 60%;

}

.blockList {
display: flex;
flex-direction: column;
gap: 12px;
min-height: 600px;
border-radius: var(--radius-xl);
border-style: var(--ui-border-style);
border-width: 2px;
--ui-border-style: dashed;
border-style: dashed;
border-color: transparent;
padding: calc(var(--spacing) * 4);
transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --ui-gradient-from, --ui-gradient-via, --ui-gradient-to;
transition-timing-function: var(--ui-ease, var(--default-transition-timing-function));
transition-duration: var(--ui-duration, var(--default-transition-duration));

}

.state1 {

outline:2px dashed #00979d; background-color:rgba(0,151,157,.15)!important;
}
@media (max-width: 1024px) {
  .workspaceViewport { min-width:0; min-height:100%; padding:62px 8px 20px; }
  .blockList { padding:8px; min-height:calc(100dvh - 160px); }
  .workspaceToolbar { top:50px; left:12px; right:12px; width:max-content; max-width:calc(100% - 24px); }
  .span1 { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
}
@media (max-width: 480px) {
  .workspaceToolbar .span1 { max-width:120px; }
}
</style>
