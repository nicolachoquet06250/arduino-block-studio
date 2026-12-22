<script setup lang="ts">
import type { DocsFolder } from '~/services/docsCatalog'

defineOptions({ name: 'DocsNavTree' })
defineProps<{ folder: DocsFolder; activeRoute: string; depth?: number }>()
</script>

<template>
  <div :class="$style.tree" role="group">
    <NuxtLink v-for="page in folder.pages" :key="page.sourcePath"
      :to="page.href" :aria-current="page.route === activeRoute ? 'page' : undefined"
      :class="[$style.pageLink, page.route === activeRoute ? $style.active : '']">
      <i :class="['fa-solid', page.sourcePath.endsWith('/README.md') ? 'fa-house' : 'fa-file-lines']"
        aria-hidden="true" />
      <span>{{ page.title }}</span>
    </NuxtLink>
    <details v-for="child in folder.folders" :key="child.path" :open="activeRoute === child.path || activeRoute.startsWith(child.path + '/')">
      <summary :class="$style.folderHeading">
        <i class="fa-solid fa-folder" aria-hidden="true" />
        <span>{{ child.name }}</span>
        <i class="fa-solid fa-chevron-right" :class="$style.chevron" aria-hidden="true" />
      </summary>
      <div :class="$style.nested">
        <DocsNavTree :folder="child" :active-route="activeRoute" :depth="(depth ?? 0) + 1" />
      </div>
    </details>
  </div>
</template>

<style module>
.tree { display:flex; flex-direction:column; gap:3px; min-width:0; }
.pageLink, .folderHeading { display:flex; gap:10px; align-items:flex-start; padding:8px 10px; min-width:0; text-decoration:none; color:var(--color-slate-400); font-size:12px; line-height:1.4; border-left:2px solid transparent; }
.pageLink span, .folderHeading span { min-width:0; flex:1; overflow-wrap:anywhere; }
.pageLink > i, .folderHeading > i { flex-shrink:0; line-height:1.4; font-size:12px; }
.pageLink:hover, .folderHeading:hover { color:var(--color-slate-100); background:var(--color-slate-800); }
.active { border-left-color:var(--color-brand-500); color:var(--color-brand-400); background:color-mix(in srgb, var(--color-brand-500) 11%, transparent); }
.folderHeading { cursor:pointer; list-style:none; font-weight:600; color:var(--color-slate-300); }
.folderHeading::-webkit-details-marker { display:none; }
.chevron { margin-left:auto; transition:transform .12s ease; opacity:.6; }
details[open] > .folderHeading .chevron { transform:rotate(90deg); }
.nested { padding-left:10px; margin-left:14px; border-left:1px solid var(--color-slate-800); }
</style>
