<script setup lang="ts">
import { useProjectsStore } from '~/stores/projects'
import { useEditorAccessStore } from '~/stores/editorAccess'

const projects = useProjectsStore()
const access = useEditorAccessStore()
</script>

<template>
  <div v-if="access.resolved && access.demo" :class="$style.demoBanner" role="status">
    <strong>Mode démo</strong>
    <span>Compilation et téléversement désactivés — créez un compte ou connectez-vous pour les activer. Blocs, câblage et simulateur restent utilisables ; aucun projet n'est enregistré sur le serveur.</span>
    <NuxtLink to="/connexion">Se connecter</NuxtLink>
    <NuxtLink to="/inscription">Créer un compte</NuxtLink>
  </div>
  <div v-if="projects.classSession?.status === 'active'" :class="$style.classBanner" role="status">
    <strong>Session à plusieurs active</strong>
    <span>Classe « {{ projects.classSession.className }} » : tout nouveau projet créé sera enregistré dans le cloud dans cette classe et visible par votre enseignant, sans consommer vos projets personnels.</span>
    <NuxtLink to="/dashboard/vue-ensemble">Mon espace</NuxtLink>
  </div>
  <div v-if="projects.classConsultation" :class="$style.classBanner" role="status">
    <strong>Consultation</strong>
    <span>Projet de {{ projects.classConsultation.authorDisplayName }} ({{ projects.classConsultation.className }}) ouvert en copie locale : vos modifications ne sont pas renvoyées à l'élève.</span>
    <NuxtLink to="/dashboard/projets-classe">Projets par classe</NuxtLink>
  </div>
</template>

<style module>
.demoBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:#3b2f0b; color:#fde68a; border-bottom:1px solid #92600e; font-size:13px; }
.demoBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.demoBanner a { color:#5eead4; font-weight:700; }
.classBanner { display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center; padding:8px 16px; background:#042f2e; color:#99f6e4; border-bottom:1px solid #115e59; font-size:13px; }
.classBanner strong { text-transform:uppercase; letter-spacing:.04em; }
.classBanner a { color:#5eead4; font-weight:700; }
</style>
