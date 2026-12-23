<script setup lang="ts">
// Carte « session à plusieurs » (SPEC-81) : bouton demandé par
// Nicolas, visible quel que soit le plan du compte connecté,
// saisie du code enseignant, état visible et départ.
// Aucune donnée supplémentaire demandée à l'élève.
import ui from '~/assets/css/dashboard.module.css'
import { ref } from 'vue'
const props = defineProps<{ participation?: any | null, error?: string }>()
const emit = defineEmits<{ join: [code: string], leave: [], openVoice: [] }>()
const showForm = ref(false)
const code = ref('')
function submit() { emit('join', code.value) }
const expiry = () => props.participation?.expiresAt
  ? new Date(props.participation.expiresAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : ''
</script>
<template>
  <section :class="ui.panel" aria-label="Session à plusieurs">
    <h2 :class="ui.title">Session à plusieurs</h2>
    <template v-if="participation?.status === 'active'">
      <p :class="$style.active" role="status">
        Session active : <strong>{{ participation.className }}</strong>
        <span v-if="participation.teacherDisplayName"> avec {{ participation.teacherDisplayName }}</span>
        · jusqu'au {{ expiry() }}
      </p>
      <p>Tant que cette session est activée, <strong>tout projet que vous créez est enregistré dans le cloud dans cette classe</strong> et visible par votre enseignant, sans consommer vos projets personnels
        ({{ participation.projectCount ?? 0 }}/{{ participation.maxSessionProjects ?? 30 }} projets de session).</p>
      <div :class="ui.actions">
        <NuxtLink to="/editor/" :class="ui.primary">Ouvrir l'éditeur</NuxtLink>
        <button type="button" :class="ui.secondary" @click="emit('openVoice')">Ouvrir le canal vocal (optionnel)</button>
        <button type="button" :class="ui.secondary" @click="emit('leave')">Quitter la session</button>
      </div>
      <p>Le canal vocal est <strong>strictement optionnel</strong> : il s’ouvre dans une fenêtre séparée, votre micro n’est demandé que si vous cliquez pour le rejoindre, et rien n’est enregistré.</p>
    </template>
    <template v-else-if="participation">
      <p role="status">
        La session <strong>{{ participation.className }}</strong> est
        {{ participation.status === 'expired' ? 'expirée' : 'désactivée' }}.
        Vos projets existants sont conservés ; les nouveaux projets créés sont à nouveau personnels.
      </p>
      <div :class="ui.actions">
        <button type="button" :class="ui.primary" @click="showForm = true">Rejoindre une session à plusieurs</button>
        <button type="button" :class="ui.secondary" @click="emit('leave')">Fermer</button>
      </div>
    </template>
    <template v-else>
      <p>Votre enseignant vous a donné un code ? Rejoignez sa session : vos nouveaux projets seront enregistrés dans sa classe.</p>
      <button v-if="!showForm" type="button" :class="ui.primary" @click="showForm = true">Rejoindre une session à plusieurs</button>
    </template>
    <form v-if="showForm && participation?.status !== 'active'" :class="ui.stack" @submit.prevent="submit">
      <label :class="ui.field">Code fourni par l'enseignant
        <input v-model="code" name="class-session-code" placeholder="ABCD-EFGH-JKLM" autocomplete="off"
          autocapitalize="characters" spellcheck="false" required />
      </label>
      <div :class="ui.actions">
        <button type="submit" :class="ui.primary">Rejoindre la session</button>
        <button type="button" :class="ui.secondary" @click="showForm = false">Annuler</button>
      </div>
    </form>
    <p v-if="error" :class="ui.error" role="alert">{{ error }}</p>
  </section>
</template>
<style module>
.active { color:var(--saas-link); }
</style>
