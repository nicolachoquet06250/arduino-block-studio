<script setup lang="ts">
// Carte « session à plusieurs » (SPEC-81) : bouton demandé par
// Nicolas, visible quel que soit le plan du compte connecté,
// saisie du code enseignant, état visible et départ.
// Aucune donnée supplémentaire demandée à l'élève.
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
  <section :class="$style.card" aria-label="Session à plusieurs">
    <h2>Session à plusieurs</h2>
    <template v-if="participation?.status === 'active'">
      <p :class="$style.active" role="status">
        Session active : <strong>{{ participation.className }}</strong>
        <span v-if="participation.teacherDisplayName"> avec {{ participation.teacherDisplayName }}</span>
        · jusqu'au {{ expiry() }}
      </p>
      <p>Tant que cette session est activée, <strong>tout projet que vous créez est enregistré dans le cloud dans cette classe</strong> et visible par votre enseignant, sans consommer vos projets personnels
        ({{ participation.projectCount ?? 0 }}/{{ participation.maxSessionProjects ?? 30 }} projets de session).</p>
      <div :class="$style.inline">
        <NuxtLink to="/editor/" :class="$style.primary">Ouvrir l'éditeur</NuxtLink>
        <button type="button" @click="emit('openVoice')">Ouvrir le canal vocal (optionnel)</button>
        <button type="button" @click="emit('leave')">Quitter la session</button>
      </div>
      <p>Le canal vocal est <strong>strictement optionnel</strong> : il s’ouvre dans une fenêtre séparée, votre micro n’est demandé que si vous cliquez pour le rejoindre, et rien n’est enregistré.</p>
    </template>
    <template v-else-if="participation">
      <p role="status">
        La session <strong>{{ participation.className }}</strong> est
        {{ participation.status === 'expired' ? 'expirée' : 'désactivée' }}.
        Vos projets existants sont conservés ; les nouveaux projets créés sont à nouveau personnels.
      </p>
      <div :class="$style.inline">
        <button type="button" :class="$style.primary" @click="showForm = true">Rejoindre une session à plusieurs</button>
        <button type="button" @click="emit('leave')">Fermer</button>
      </div>
    </template>
    <template v-else>
      <p>Votre enseignant vous a donné un code ? Rejoignez sa session : vos nouveaux projets seront enregistrés dans sa classe.</p>
      <button v-if="!showForm" type="button" :class="$style.primary" @click="showForm = true">Rejoindre une session à plusieurs</button>
    </template>
    <form v-if="showForm && participation?.status !== 'active'" :class="$style.form" @submit.prevent="submit">
      <label>Code fourni par l'enseignant
        <input v-model="code" name="class-session-code" placeholder="ABCD-EFGH-JKLM" autocomplete="off"
          autocapitalize="characters" spellcheck="false" required />
      </label>
      <div :class="$style.inline">
        <button type="submit" :class="$style.primary">Rejoindre la session</button>
        <button type="button" @click="showForm = false">Annuler</button>
      </div>
    </form>
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
  </section>
</template>
<style module>
.card > button { justify-self: start; }
.card { background: var(--saas-card, #07272e); border: 1px solid var(--abs-line); border-radius: var(--abs-radius); padding: var(--dash-padding); display: grid; gap: var(--dash-space); }
.card h2 { font-size: 17px; color: var(--saas-fg, #e6f4f1); }
.active { color: var(--saas-link, var(--abs-accent-soft)); }
.inline { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 600; border-radius: 10px; padding: 11px 20px; min-height: 42px; display: inline-flex; align-items: center; text-decoration: none; border: 0; cursor: pointer; }
.inline button:not(.primary) { border: 1px solid var(--dash-border); border-radius: 10px; padding: 11px 16px; min-height: 46px; color: var(--saas-label, var(--abs-line)); background: transparent; cursor: pointer; }
.form { display: grid; gap: 12px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label, var(--abs-line)); }
.form input { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--dash-border); border-radius: 10px; padding: 11px 14px; color: var(--saas-fg, #e6f4f1); min-height: 46px; text-transform: uppercase; letter-spacing: .08em; }
.error { color: light-dark(#b91c1c, #fca5a5); }
@media (max-width: 760px) {
  .inline button { width: 100%; }
}
</style>
