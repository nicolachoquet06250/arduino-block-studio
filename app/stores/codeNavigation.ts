import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useCodeNavigationStore = defineStore('codeNavigation', () => {
  const selectedBlockId = ref<string | null>(null)
  const selectedCodeLine = ref<number | null>(null)
  function selectBlock(id: string | null) {
    selectedBlockId.value = id
    selectedCodeLine.value = null
  }
  function selectLine(line: number, id: string | null) {
    selectedBlockId.value = id
    selectedCodeLine.value = line
  }
  function clear() { selectBlock(null) }
  return { selectedBlockId, selectedCodeLine, selectBlock, selectLine, clear }
})
