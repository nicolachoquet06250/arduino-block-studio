<script setup lang="ts">
// Gestion enseignant des classes et codes de session (SPEC-81).
// Le code en clair n'existe que dans `generatedCodes` (réponse unique
// du serveur) : après rechargement, seul son suffixe est connu et la
// rotation génère un nouveau code.
import { reactive, ref } from 'vue'
const props = defineProps<{ classes: any[], generatedCodes?: Record<number, string> }>()
const emit = defineEmits<{
  create: [name: string]
  rename: [classId: number, name: string]
  remove: [classId: number]
  generate: [classId: number, durationHours: number]
  toggle: [classId: number, sessionId: number, activate: boolean, durationHours: number]
  openVoice: [classId: number, sessionId: number]
}>()
const newClass = ref('')
const durations = reactive<Record<number, number>>({})
const renames = reactive<Record<number, string>>({})
const copied = ref<number | null>(null)
async function copyCode(classId: number) {
  const code = props.generatedCodes?.[classId]
  if (!code) return
  try { await navigator.clipboard.writeText(code); copied.value = classId } catch { copied.value = null }
}
const expiry = (value: string) => new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const statusLabel = (session: any) => !session ? 'Aucune session'
  : session.status === 'active' ? `Session active jusqu'au ${expiry(session.expiresAt)}`
  : session.status === 'expired' ? 'Session expirée' : 'Session désactivée'
</script>
<template>
  <div :class="$style.wrap">
    <form :class="$style.inline" @submit.prevent="emit('create', newClass); newClass = ''">
      <input v-model="newClass" placeholder="Nom de la classe" required aria-label="Nom de la classe" />
      <button :class="$style.primary">Créer la classe</button>
    </form>
    <p v-if="!classes.length">Aucune classe pour le moment : créez-en une, puis générez un code de session à fournir à vos élèves.</p>
    <article v-for="cl in classes" :key="cl.id" :class="$style.classCard">
      <div :class="$style.head">
        <h3>{{ cl.name }}</h3>
        <span :class="$style.badge">{{ cl.projectCount ?? 0 }} projet(s) de classe</span>
      </div>
      <p :class="$style.status" role="status">{{ statusLabel(cl.session) }}<span v-if="cl.session"> · code se terminant par {{ cl.session.codeLast4 }}</span></p>
      <div v-if="generatedCodes?.[cl.id]" :class="$style.codeBox">
        <span>Code à fournir à vos élèves :</span>
        <strong :class="$style.code">{{ generatedCodes[cl.id] }}</strong>
        <button type="button" @click="copyCode(cl.id)">{{ copied === cl.id ? 'Copié' : 'Copier le code' }}</button>
        <small>Notez-le : pour des raisons de sécurité, il ne sera plus affiché après rechargement. En cas de perte, régénérez un code.</small>
      </div>
      <div :class="$style.inline">
        <label>Durée
          <select v-model.number="durations[cl.id]" :aria-label="`Durée de session pour ${cl.name}`">
            <option :value="undefined">8 heures</option>
            <option :value="2">2 heures</option>
            <option :value="8">8 heures</option>
            <option :value="24">24 heures</option>
          </select>
        </label>
        <button type="button" :class="$style.primary" @click="emit('generate', cl.id, durations[cl.id] ?? 8)">
          {{ cl.session ? 'Régénérer un code' : 'Générer un code de session' }}
        </button>
        <button v-if="cl.session?.status === 'active'" type="button"
          @click="emit('toggle', cl.id, cl.session.id, false, durations[cl.id] ?? 8)">Désactiver la session</button>
        <button v-else-if="cl.session" type="button"
          @click="emit('toggle', cl.id, cl.session.id, true, durations[cl.id] ?? 8)">Activer la session</button>
        <button v-if="cl.session?.status === 'active'" type="button"
          @click="emit('openVoice', cl.id, cl.session.id)">Ouvrir le canal vocal (optionnel)</button>
      </div>
      <p v-if="cl.session?.status === 'active'">Canal vocal de la session : fenêtre séparée, <strong>strictement optionnel</strong> pour vous et vos élèves, micro demandé uniquement au clic de jonction, aucun enregistrement. Désactiver la session ferme le canal pour tout le monde.</p>
      <div>
        <h4>Participants{{ cl.session ? ' de la session' : '' }}</h4>
        <ul v-if="cl.participants?.length" :class="$style.list">
          <li v-for="p in cl.participants" :key="p.id">
            <strong>{{ p.displayName }}</strong>
            <span>{{ p.leftAt ? 'a quitté la session' : 'dans la session' }} · {{ p.projectCount }} projet(s)</span>
          </li>
        </ul>
        <p v-else>Aucun élève n'a encore rejoint cette session.</p>
      </div>
      <details>
        <summary>Gérer la classe</summary>
        <form :class="$style.inline" @submit.prevent="emit('rename', cl.id, renames[cl.id] ?? cl.name)">
          <input v-model="renames[cl.id]" :placeholder="cl.name" :aria-label="`Renommer ${cl.name}`" />
          <button type="submit">Renommer</button>
        </form>
        <button type="button" :class="$style.danger" @click="emit('remove', cl.id)">Supprimer la classe</button>
        <small>La suppression désactive la session ; les projets des élèves restent sur leurs comptes.</small>
      </details>
    </article>
  </div>
</template>
<style module>
.wrap { display: grid; gap: 16px; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.inline input, .inline select { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 14px; color: var(--saas-fg, #e6f4f1); min-height: 46px; }
.inline input { flex: 1; min-width: 200px; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; border: 0; cursor: pointer; }
.inline button:not(.primary), .codeBox button { border: 1px solid #334155; border-radius: 10px; padding: 11px 16px; min-height: 46px; color: var(--saas-label, var(--abs-line)); background: transparent; cursor: pointer; }
.classCard { border: 1px solid var(--saas-line, var(--abs-line)); border-radius: 12px; background: var(--saas-card, #111a2e); padding: 16px; display: grid; gap: 12px; }
.head { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; align-items: center; }
.badge { color: var(--saas-link, var(--abs-accent-soft)); border: 1px solid #1d5a55; border-radius: 999px; padding: 4px 10px; font-size: 13px; }
.status { color: var(--saas-muted, var(--abs-muted)); }
.codeBox { border-left: 3px solid #2dd4bf; background: rgba(20, 184, 166, .1); padding: 12px 14px; display: grid; gap: 8px; justify-items: start; }
.code { font-size: 26px; letter-spacing: .12em; color: var(--saas-link, var(--abs-accent-soft)); }
.list { display: grid; gap: 8px; list-style: none; margin-top: 8px; padding: 0; }
.list li { display: flex; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 10px 2px; }
.list span { color: var(--saas-muted, var(--abs-muted)); }
.danger { color: #fca5a5; border: 1px solid #7f1d1d; border-radius: 10px; padding: 10px 14px; background: transparent; cursor: pointer; margin-top: 10px; }
.wrap details { display: grid; gap: 10px; }
</style>
