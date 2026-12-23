<script setup lang="ts">
import { docsEntries, docsHref, docsHomeHref } from '~/services/docsCatalog'

defineProps<{ title: string; aiVisible: boolean }>()

const guides = [
  { title: 'Premiers pas', route: 'specifications/01-demarrage-application' },
  { title: 'Câblage', route: 'specifications/64-editeur-cablage' },
  { title: 'Compiler et téléverser', route: 'specifications/49-televersement-usb-arduino-uno' },
  { title: 'Sessions de classe', route: 'specifications/81-sessions-classe-plusieurs' },
]
const blocks = docsEntries.filter(entry => entry.route.startsWith('blocks/'))
const blockCount = blocks.filter(entry => !entry.sourcePath.endsWith('/README.md')).length
const families = [
  'programmation-et-logique', 'donnees-et-operations', 'materiel-et-controle',
  'affichage-et-interfaces', 'communications',
].flatMap(name => blocks.filter(entry => entry.route === 'blocks/' + name))
</script>

<template>
  <article :class="$style.overview" data-docs-overview>
    <NuxtLink :class="$style.index" :to="docsHomeHref + '?index=1'" title="Index complet de la documentation">Documentation</NuxtLink>
    <h1>{{ title }}</h1>
    <p :class="$style.introduction">
      Guides de démarrage et référence complète des {{ blockCount }} blocs.
      Recherchez une page ou un bloc dans le sommaire par mots-clés.
      <template v-if="aiVisible">Vous pouvez aussi poser une question à l’IA grâce à l’option « Activer la recherche par IA » de vos Préférences. L’IA locale répond en priorité et Gemini prend le relais si elle est indisponible.</template>
    </p>
    <h2>Guides</h2>
    <p>
      <template v-for="(guide, index) in guides" :key="guide.route">
        <span v-if="index"> · </span><NuxtLink :to="docsHref(guide.route)">{{ guide.title }}</NuxtLink>
      </template>
    </p>
    <h2><NuxtLink :to="docsHref('blocks')">Référence des blocs</NuxtLink></h2>
    <p>
      <template v-for="(family, index) in families" :key="family.route">
        <span v-if="index"> · </span><NuxtLink :to="family.href">{{ family.title }}</NuxtLink>
      </template>
    </p>
    <p v-if="aiVisible" :class="$style.note">
      La recherche dans la documentation et les blocs s’appuie sur le catalogue. Pour générer un câblage ou un diagramme, utilisez la recherche dans Aide et support.
    </p>
  </article>
</template>

<style module>
.overview { display:grid; gap:14px; font-size:13.5px; }
.overview p { margin:0; line-height:1.45; }
.overview h1 { font-size:32px; font-weight:800; }
.overview h2 { font-size:17px; font-weight:700; }
.overview a { color:inherit; text-decoration:none; }
.overview .index, .overview a:hover { color:var(--docs-link); }
.overview a:hover { text-decoration:underline; text-underline-offset:3px; }
.index { justify-self:start; font-size:12px; font-weight:600; }
.introduction { font-size:14px; color:var(--subtle); }
.note { font-size:12.5px; color:var(--subtle); }
@media (max-width:850px) {
  .overview h1 { font-size:24px; }
}
</style>
