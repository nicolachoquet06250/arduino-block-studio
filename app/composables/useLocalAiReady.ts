// État partagé « IA locale prête » (SPEC-83) : modèle téléchargé ET
// toggle des Préférences activé dans ce navigateur. Réagit au toggle
// (événement local) et aux autres onglets (événement storage).
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  LOCAL_AI_CHANGE_EVENT,
  readLocalAiEnabled,
  type LocalAiState,
} from '#shared/saas/localAiSearch'
import { checkLocalAiState } from '~/services/localAiSearch'

export function useLocalAiReady() {
  const enabled = ref(false)
  const state = ref<LocalAiState>('checking')
  const ready = computed(() => enabled.value && state.value === 'available')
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
  return { enabled, state, ready, refresh }
}
