<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useAgentDictation } from '~/composables/useAgentDictation'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import { useSimulatorStore } from '~/stores/simulator'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { appendProposal, runBlockAgent } from '~/services/blockAgent'
import { generateArduinoCode } from '~/services/arduinoCode'
import { wiringDefinition } from '~/services/wiringEditor'
import { MAX_PROGRAM, type AgentTurn } from '#shared/saas/blockAgent'
import DashboardProjectPreview from './saas/DashboardProjectPreview.vue'

const workspace = useWorkspaceStore()
const projects = useProjectsStore()
const access = useEditorAccessStore()
const simulator = useSimulatorStore()
const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ applied: [] }>()
const turns = ref<(AgentTurn & { engine?: string })[]>([])
const prompt = ref('')
const { available, listening, status, toggleDictation, cancelDictation } = useAgentDictation(prompt)
watch(() => props.open, visible => { if (!visible) cancelDictation() })
const cloud = ref(false)
const includeProgram = ref(false)
const busy = ref('')
const error = ref('')
const feedback = ref('')
const proposal = ref<Awaited<ReturnType<typeof runBlockAgent>>>()
const log = ref<HTMLElement>()
const field = ref<HTMLTextAreaElement>()
const wiring = computed(() => projects.wiringDevices.map(({ type, pins }) => ({ type, pins: { ...pins } })))
const devices = computed(() => wiring.value.map(({ type, pins }) => {
  const signals = Object.entries(pins).filter(([, pin]) => pin !== 'GND' && pin !== '5V')
  return wiringDefinition(type).title + ' · ' + signals.map(([signal, pin]) => signals.length > 1 ? signal + ' ' + pin : pin).join(', ')
}))
const examples = computed(() => [
  ...(devices.value.length ? ['Écris le programme de mon montage en respectant les broches connectées'] : ['Quels composants puis-je utiliser ?']),
  'Explique-moi le fonctionnement de ce montage',
  'Quels tests puis-je faire dans le simulateur ?',
])
let controller: AbortController | undefined
const baseline = ref('')
const lastDraft = ref('')
const snapshot = () => JSON.stringify([workspace.blocks, projects.selectedLibraries, wiring.value])
const stale = computed(() => !!proposal.value && baseline.value !== snapshot())
const merged = computed(() => proposal.value && !includeProgram.value && !stale.value
  ? appendProposal(workspace.blocks, proposal.value.blocks) : null)
watch(includeProgram, discard)

function cancel() {
  if (controller) {
    controller.abort()
    feedback.value = 'Génération arrêtée.'
  }
  controller = undefined
  busy.value = ''
}
function reset() {
  cancelDictation()
  cancel()
  turns.value = []
  prompt.value = error.value = feedback.value = baseline.value = ''
  discard()
  includeProgram.value = cloud.value = false
}
watch(() => [projects.activeProjectId, access.connected], reset)
onUnmounted(cancel)
async function scroll(showReply = false) {
  await nextTick()
  if (!log.value) return
  const last = log.value.querySelector('[role="log"] > :last-child')
  if (showReply && last) log.value.scrollTop += last.getBoundingClientRect().top - log.value.getBoundingClientRect().top - 12
  else log.value.scrollTop = log.value.scrollHeight
}
function suggest(text: string) {
  prompt.value = text
  field.value?.focus()
}
async function send() {
  const text = prompt.value.trim()
  if (!text || busy.value || listening.value) return
  const current = new AbortController()
  controller = current
  const initial = snapshot()
  const question: AgentTurn = { role: 'user', text }
  const context = [...turns.value.slice(-6), question].map(({ role, text }) => ({ role, text }))
  turns.value = [...turns.value.slice(-18), question]
  prompt.value = error.value = feedback.value = ''
  const allowGemini = access.connected && !access.demo && cloud.value
  try {
    const sketch = includeProgram.value && !access.demo
      ? generateArduinoCode(workspace.blocks, false, projects.selectedLibraries) : ''
    const draft = baseline.value === initial ? lastDraft.value : ''
    proposal.value = undefined
    if (sketch.length > MAX_PROGRAM) throw new Error('Programme trop long. Décoche « Inclure mon programme » pour créer des blocs séparément.')
    const result = await runBlockAgent({ turns: context, sketch, draft, wiring: wiring.value, correction: '' }, allowGemini, current.signal, step => {
      if (current.signal.aborted) return
      busy.value = step
      void scroll()
    })
    if (current.signal.aborted) return
    turns.value.push({ role: 'assistant', text: result.answer, engine: result.engine })
    if (result.blocks.length) {
      proposal.value = result
      baseline.value = initial
      lastDraft.value = result.sketch
    }
  } catch (reason) {
    if (current.signal.aborted) return
    error.value = reason instanceof Error ? reason.message : 'La génération a échoué.'
    if (!allowGemini) error.value += ' Tu peux autoriser Gemini ci-dessous.'
  } finally {
    if (controller === current) {
      controller = undefined
      busy.value = ''
      void scroll(true)
    }
  }
}

function discard() {
  lastDraft.value = ''
  proposal.value = undefined
}

function onEnter(event: KeyboardEvent) {
  if (event.isComposing) return
  event.preventDefault()
  void send()
}
function apply(append: boolean) {
  if (!proposal.value || stale.value || busy.value || simulator.running) return
  const blocks = append ? merged.value : proposal.value.blocks
  if (!blocks) return
  workspace.activeFunctionId = null
  workspace.blocks = blocks
  discard()
  feedback.value = 'Blocs appliqués. Tu peux annuler avec l’historique.'
  emit('applied')
  void scroll()
}
</script>

<template>
  <section :class="$style.panel" aria-label="Agent de création de blocs">
    <header :class="$style.top">
      <strong><i class="fa-solid fa-robot" /> Agent IA</strong>
      <button v-if="turns.length" type="button" @click="reset">Nouvelle discussion</button>
      <slot />
    </header>
    <div ref="log" :class="$style.thread">
      <div v-if="!turns.length" :class="$style.intro">
        <h3>Que veux-tu construire ?</h3>
        <p>Je connais le câblage du projet. Coche « Inclure mon programme » pour modifier les blocs existants.</p>
        <button v-for="example in examples" :key="example" type="button" @click="suggest(example)">
          {{ example }} <i class="fa-solid fa-arrow-right" aria-hidden="true" />
        </button>
      </div>
      <div role="log" aria-label="Conversation">
        <div v-for="(turn, index) in turns" :key="index" :class="turn.role === 'user' ? $style.user : $style.response">
          <strong v-if="turn.engine">{{ turn.engine }}</strong>
          <p>{{ turn.text }}</p>
        </div>
      </div>
      <p v-if="busy || feedback" role="status">{{ busy || feedback }}</p>
      <p v-if="error" role="alert" :class="$style.error">{{ error }}</p>
      <button v-if="error" type="button" @click="suggest(turns.at(-1)?.text ?? '')">Reprendre ma demande</button>
      <template v-if="proposal && !busy">
        <div :class="$style.top">
          <strong>{{ proposal.count }} blocs proposés</strong>
          <button type="button" @click="discard">Ignorer</button>
        </div>
        <DashboardProjectPreview :blocks="proposal.blocks" />
        <p v-for="warning in proposal.warnings" :key="warning">{{ warning }}</p>
        <p v-if="stale" role="alert">Le programme ou le câblage a changé. Demande une nouvelle proposition.</p>
        <p v-else-if="simulator.running">Arrête la simulation avant d’appliquer les blocs.</p>
        <div v-else :class="$style.actions">
          <button v-if="merged" type="button" :class="$style.primary" @click="apply(true)">Ajouter aux blocs</button>
          <button type="button" :class="merged ? $style.outline : $style.primary" @click="apply(false)">
            {{ workspace.blocks.length ? 'Remplacer le programme' : 'Insérer les blocs' }}
          </button>
        </div>
      </template>
    </div>
    <form :class="$style.form" @submit.prevent="send">
      <template v-if="access.connected && !access.demo">
        <details v-if="devices.length" :class="$style.hardware">
          <summary>Montage partagé · {{ devices.length }} composant{{ devices.length > 1 ? 's' : '' }}</summary>
          <div v-for="(device, index) in devices" :key="index">{{ device }}</div>
        </details>
        <small v-else>Aucun composant placé dans le câblage.</small>
        <label><input v-model="cloud" type="checkbox" :disabled="!!busy" />Autoriser Gemini si l’IA locale est indisponible</label>
        <label><input v-model="includeProgram" type="checkbox" :disabled="!!busy" />Inclure mon programme à chaque demande</label>
        <small v-if="cloud">En cas de repli, Google reçoit le câblage, les derniers échanges et le programme inclus ou proposé.</small>
      </template>
      <small v-if="status" role="status" :class="$style.voiceStatus">{{ status }}</small>
      <div :class="$style.composer">
        <textarea ref="field" v-model="prompt" rows="2" maxlength="1000" aria-label="Message à l’agent"
          :placeholder="turns.length ? 'Précise ta demande…' : 'Décris ton programme…'"
          @keydown.enter.exact="onEnter" />
        <button v-if="available && !busy" type="button" :class="$style.microphone" :aria-pressed="listening"
          :aria-label="listening ? 'Arrêter la dictée' : 'Dicter un message'"
          :title="listening ? 'Arrêter la dictée' : 'Dicter un message en français'" @click="toggleDictation">
          <i class="fa-solid" :class="listening ? 'fa-stop' : 'fa-microphone'" aria-hidden="true" />
        </button>
        <button v-if="busy" type="button" :class="$style.primary" aria-label="Arrêter la génération" @click="cancel"><i class="fa-solid fa-stop" /></button>
        <button v-else type="submit" :class="$style.primary" :disabled="listening || !prompt.trim()" aria-label="Envoyer à l’agent"><i class="fa-solid fa-arrow-up" /></button>
      </div>
    </form>
  </section>
</template>

<style module>
.panel {
  --dash-soft:var(--color-slate-950);
  display:flex; flex:1; min-width:0; min-height:0; flex-direction:column;
  font-size:13px; line-height:1.55; color:var(--color-slate-200);
}
.top,.composer,.actions,.form label,.intro button { display:flex; gap:9px; align-items:center; }
.top,.intro button { justify-content:space-between; }
.panel > .top,.form { padding:14px 16px; }
.panel > .top strong { margin-right:auto; }
.panel > .top { border-bottom:1px solid var(--color-slate-800); }
.top i,.response strong,.panel button { color:var(--color-brand-400); }
.top i { margin-right:6px; }
.panel button { font-size:12px; font-weight:600; }
.panel button:hover { text-decoration:underline; }
.thread { flex:1; min-height:0; overflow:auto; padding:16px; overflow-wrap:anywhere; }
.thread > * + *, .intro p { margin-top:12px; }
.intro h3 { font-size:18px; letter-spacing:-.4px; }
.intro p,.form small { color:var(--color-slate-400); }
.intro button,.outline { border:1px solid var(--color-slate-700); border-radius:10px; padding:10px 12px; }
.intro button { width:100%; text-align:left; margin-top:10px; color:var(--color-slate-200); }
.intro button i { color:var(--color-brand-400); }
.intro button:hover,.outline:hover { border-color:var(--color-brand-400); }
.user,.response { margin-bottom:14px; white-space:pre-wrap; }
.user { width:fit-content; max-width:92%; margin-left:auto; background:light-dark(#dcf5f2,#134e4a); padding:9px 13px; border-radius:14px 14px 3px 14px; }
.actions { flex-wrap:wrap; }
.panel .primary { background:var(--color-brand-600); color:white; padding:10px; border-radius:9px; }
.error { color:var(--color-red-400); }
.form { border-top:1px solid var(--color-slate-800); display:grid; gap:7px; font-size:12px; max-height:58%; overflow:auto; }
.hardware { max-height:80px; overflow:auto; }
.hardware summary { cursor:pointer; color:var(--color-brand-400); }
.form input { accent-color:var(--color-brand-600); }
.form small { font-size:11px; }
.composer { border:1px solid var(--color-slate-700); border-radius:12px; padding:9px; align-items:flex-end; background:var(--color-slate-950); }
.composer:focus-within { border-color:var(--color-brand-400); }
.composer textarea { flex:1; resize:none; background:none; outline:none; min-width:0; font-size:14px; }
.composer button { width:36px; height:36px; }
.composer .microphone { font-size:16px; border-radius:50%; background:var(--color-slate-800); }
.composer .microphone[aria-pressed="true"] { color:white; background:#be123c; }
.voiceStatus { overflow-wrap:anywhere; max-height:5em; overflow:auto; }
.composer button:disabled { opacity:.45; cursor:default; }
</style>
