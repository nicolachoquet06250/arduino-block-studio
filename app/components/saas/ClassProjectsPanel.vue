<script setup lang="ts">
// Onglet enseignant « Projets par classe » (SPEC-81) : projets cloud
// regroupés par classe, auteur élève, consultation en lecture seule.
// L'ouverture dans l'éditeur se fait sur une copie locale : les
// modifications de l'enseignant ne sont jamais renvoyées à l'élève.
defineProps<{ groups: any[], consultation?: any | null }>()
const emit = defineEmits<{ consult: [projectId: number] }>()
const date = (value: string) => value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : ''
</script>
<template>
  <div :class="$style.wrap">
    <p v-if="!groups.length">Aucune classe pour le moment. Créez une classe dans « Ma classe », générez un code de session, puis les projets créés par vos élèves pendant la session apparaîtront ici.</p>
    <section v-for="group in groups" :key="group.class.id" :class="$style.group" :aria-label="`Projets de ${group.class.name}`">
      <h3>{{ group.class.name }} <span>({{ group.projects.length }} projet(s))</span></h3>
      <p v-if="!group.projects.length">Aucun projet de classe pour le moment.</p>
      <ul v-else :class="$style.list">
        <li v-for="p in group.projects" :key="p.id">
          <strong>{{ p.name }}</strong>
          <span>par {{ p.authorDisplayName }}</span>
          <span>{{ p.blockCount }} bloc(s) · modifié le {{ date(p.updatedAt) }}</span>
          <button type="button" @click="emit('consult', p.id)">Consulter</button>
          <NuxtLink :to="`/editor/?projetClasse=${p.id}`">Ouvrir dans l'éditeur</NuxtLink>
        </li>
      </ul>
    </section>
    <section v-if="consultation" :class="$style.consult" aria-label="Consultation du projet">
      <h3>{{ consultation.project.name }} — par {{ consultation.project.authorDisplayName }}</h3>
      <p>Consultation en lecture seule ({{ consultation.project.className }}) : le projet de l'élève n'est pas modifié.</p>
      <p>{{ consultation.content.blocks.length }} bloc(s) à la racine · créé le {{ date(consultation.project.createdAt) }} · modifié le {{ date(consultation.project.updatedAt) }}</p>
      <NuxtLink :to="`/editor/?projetClasse=${consultation.project.id}`" :class="$style.primary">Ouvrir une copie dans l'éditeur</NuxtLink>
    </section>
  </div>
</template>
<style module>
.wrap { display: grid; gap: var(--dash-gap); }
.group, .wrap > p { padding: var(--dash-padding); border-radius: var(--abs-radius); background: var(--abs-surface); border: 1px solid var(--abs-line); }
.group h3 span { color: var(--saas-muted, var(--abs-muted)); font-weight: 500; }
.list { display: grid; gap: 10px; list-style: none; margin-top: 10px; padding: 0; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border-bottom: 1px solid var(--abs-line); padding: 14px 0; }
.list span { color: var(--saas-muted, var(--abs-muted)); }
.list button { border: 1px solid var(--dash-border); border-radius: 10px; padding: 9px 14px; color: var(--saas-label, var(--abs-line)); background: transparent; cursor: pointer; margin-inline-start: auto; }
.list a, .primary { color: var(--saas-link, var(--abs-accent-soft)); font-weight: 700; }
.consult { border: 1px solid var(--abs-brand); border-radius: var(--abs-radius); background: var(--abs-surface); padding: var(--dash-padding); display: grid; gap: 10px; justify-items: start; }
</style>
