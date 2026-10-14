<script setup lang="ts">
import { onMounted } from 'vue'
import { useWorkspaceStore } from '@/stores/workspace'
import AppHeader from '@/components/AppHeader.vue'
import BlockPalette from '@/components/BlockPalette.vue'
import WorkspaceCanvas from '@/components/WorkspaceCanvas.vue'
import RightSidebar from '@/components/RightSidebar.vue'
import AddChildModal from '@/components/AddChildModal.vue'
import ToastArea from '@/components/ToastArea.vue'

const workspace = useWorkspaceStore()
onMounted(() => { if (workspace.blocks.length === 0) workspace.loadExample('blink') })
</script>
<template>
  <div  :class="$style.appShell">
    <AppHeader />
    <div  :class="$style.mainLayout"><BlockPalette /><WorkspaceCanvas /><RightSidebar /></div>
    <AddChildModal /><ToastArea />
  </div>
</template>

<style module>
.appShell {
display: flex;
height: 100vh;
flex-direction: column;
overflow: hidden;
background-color: var(--color-slate-950);
color: var(--color-slate-100);

}

.mainLayout {
display: flex;
flex: 1;
overflow: hidden;

}
</style>
