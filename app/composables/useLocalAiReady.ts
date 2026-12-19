// État partagé du moteur IA (SPEC-83 + SPEC-85, règle Nicolas
// 2026-12-19) : toggle des Préférences (toujours activable) et état du
// modèle local. Moteur : locale si disponible, sinon Gemini en repli
// si toggle activé, sinon aucune IA. Réagit au toggle (événement
// local) et aux autres onglets (événement storage).
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  LOCAL_AI_CHANGE_EVENT,
  readLocalAiEnabled,
  resolveAiEngine,
  type LocalAiState,
} from '#shared/saas/localAiSearch'
import { checkLocalAiState } from '~/services/localAiSearch'

export function useLocalAiReady() {
  const enabled = ref(false)
  const state = ref<LocalAiState>('checking')
  const ready = computed(() => enabled.value && state.value === 'available')
  const engineChoice = computed(() => resolveAiEngine(enabled.value, state.value))
  async function refresh() {
    enabled.value = readLocalAiEnabled(window.localStorage)
    state.value = enabled.value ? await checkLocalAiState() : 'checking'
  }
  onMounted(() => {
    void refresh()
    window.addEventListener(LOCAL_AI_CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
  })
  onUnmounted(() => {
    window.removeEventListener(LOCAL_AI_CHANGE_EVENT, refresh)
    window.removeEventListener('storage', refresh)
  })
  return { enabled, state, ready, engineChoice, refresh }
}
