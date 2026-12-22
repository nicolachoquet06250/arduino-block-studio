<script setup lang="ts">
// SPEC-81 : l'enseignant consulte une copie sans modifier le projet élève.
import { ref, watch } from 'vue'
import { dashboardTabPath } from '#shared/saas/dashboardTabs'
import ui from '~/assets/css/dashboard.module.css'

interface StudentProject {
  id: number
  name: string
  authorDisplayName: string
  updatedAt: string
}
const props = defineProps<{
  groups: {
    class: { id: number, name: string }
    projects: (StudentProject & { blockCount: number })[]
  }[]
  consultation?: {
    project: StudentProject & { className: string, createdAt: string }
    content: { blocks: unknown[] }
  } | null
}>()
const emit = defineEmits<{ consult: [projectId: number] }>()
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Paris' })
const blocksLabel = (count: number) => `${count} bloc${count > 1 ? 's' : ''} à la racine`
const consultationPanel = ref<HTMLElement | null>(null)
watch(() => props.consultation, () => consultationPanel.value?.focus(), { flush: 'post' })
</script>

<template>
  <div :class="ui.stack">
    <section v-if="consultation" ref="consultationPanel" tabindex="-1" :class="ui.panel" aria-label="Consultation du projet">
      <div>
        <h3 :class="ui.title">{{ consultation.project.name }} — par {{ consultation.project.authorDisplayName }}</h3>
        <p :class="ui.muted">Consultation en lecture seule ({{ consultation.project.className }}). Le projet de l’élève reste inchangé.</p>
      </div>
      <DashboardProjectPreview :blocks="consultation.content.blocks" />
      <p :class="ui.muted">
        {{ blocksLabel(consultation.content.blocks.length) }} · Créé le {{ date.format(new Date(consultation.project.createdAt)) }}
        · Modifié le {{ date.format(new Date(consultation.project.updatedAt)) }} (Paris)
      </p>
      <div :class="ui.actions">
        <NuxtLink :to="`/editor/?projetClasse=${consultation.project.id}`" :class="ui.primary">Ouvrir une copie dans l'éditeur</NuxtLink>
      </div>
    </section>
    <p v-if="!groups.length" :class="ui.muted">
      Aucune classe pour le moment. Créez une classe dans
      <NuxtLink :class="ui.link" :to="dashboardTabPath('classes')">Ma classe</NuxtLink> puis générez un code de session.
      Les projets créés par vos élèves pendant la session apparaîtront ici.
    </p>
    <section v-for="group in groups" :id="`classe-${group.class.id}`" :key="group.class.id"
      :class="ui.panel" :aria-label="`Projets de ${group.class.name}`">
      <div :class="ui.row">
        <h3 :class="ui.title">{{ group.class.name }}</h3>
        <span :class="ui.badge">{{ group.projects.length }} projet{{ group.projects.length > 1 ? 's' : '' }}</span>
      </div>
      <p v-if="!group.projects.length" :class="ui.muted">Aucun projet de classe pour le moment.</p>
      <ul v-else :class="[ui.list, $style.projects]">
        <li v-for="p in group.projects" :key="p.id">
          <div>
            <strong>{{ p.name }}</strong> <span>par {{ p.authorDisplayName }}</span>
            <p :class="ui.muted">{{ blocksLabel(p.blockCount) }} · Modifié le {{ date.format(new Date(p.updatedAt)) }} (Paris)</p>
          </div>
          <div :class="ui.actions">
            <button type="button" :class="ui.primary" @click="emit('consult', p.id)">Consulter</button>
            <NuxtLink :to="`/editor/?projetClasse=${p.id}`" :class="ui.secondary">Ouvrir dans l'éditeur</NuxtLink>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style module>
.projects strong { font-weight: 600; }
.projects p { margin-top: 2px; }
.projects > li:first-child { padding-top: 0; }
.projects > li:last-child { padding-bottom: 0; }
@media (max-width: 800px) {
  .projects li > div { width: 100%; }
  .projects button, .projects a { flex: 1 1 120px; }
}
</style>
