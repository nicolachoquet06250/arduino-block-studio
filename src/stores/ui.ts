import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { blockDefinitions } from '@/data/blocks'
import type { BlockKey, Category, CategoryFamily } from '@/types/blocks'

export type NoticeType = 'success' | 'error' | 'info'
interface Notice { id: number; message: string; type: NoticeType }

const favoriteStorageKey = 'arduino-block-studio:palette-favorites:v1'
const expandedStorageKey = 'arduino-block-studio:palette-families:v1'
const familyKeys: CategoryFamily[] = ['programming', 'data', 'hardware', 'display', 'communication']

function readSavedList<T extends string>(key: string, allowed: readonly T[], fallback: T[]): T[] {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key)
    if (!raw) return [...fallback]
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...fallback]
    return [...new Set(parsed.filter((value): value is T =>
      typeof value === 'string' && allowed.includes(value as T)))]
  } catch {
    return [...fallback]
  }
}

function saveList(key: string, values: string[]) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // Preferences are optional; storage restrictions must never prevent editing.
  }
}

export const useUiStore = defineStore('ui', () => {
  const category = ref<Category>('all')
  const paletteSearch = ref('')
  const expandedFamilies = ref<CategoryFamily[]>(readSavedList(
    expandedStorageKey, familyKeys, ['programming'],
  ))
  const favorites = ref<BlockKey[]>(readSavedList(
    favoriteStorageKey, Object.keys(blockDefinitions) as BlockKey[], [],
  ))
  const historyOpen = ref(false)
  const rightDrawerOpen = ref(false)
  const rightTab = ref<'sim' | 'code' | 'serial' | 'plot' | 'debug'>('sim')
  const childModalParent = ref<string | null>(null)
  const pinDiagnosticsOpen = ref(false)
  const librariesOpen = ref(false)
  const wiringOpen = ref(false)
  const notices = ref<Notice[]>([])
  let nextId = 1

  function toggleFamily(key: CategoryFamily) {
    expandedFamilies.value = expandedFamilies.value.includes(key)
      ? expandedFamilies.value.filter(family => family !== key)
      : [...expandedFamilies.value, key]
  }
  function toggleFavorite(key: BlockKey) {
    favorites.value = favorites.value.includes(key)
      ? favorites.value.filter(favorite => favorite !== key)
      : [...favorites.value, key]
  }

  watch(expandedFamilies, values => saveList(expandedStorageKey, values))
  watch(favorites, values => saveList(favoriteStorageKey, values))

  function notify(message: string, type: NoticeType = 'info'): number {
    const id = nextId++
    notices.value.push({ id, message, type })
    return id
  }
  function dismiss(id: number) { notices.value = notices.value.filter(notice => notice.id !== id) }
  return {
    category, paletteSearch, expandedFamilies, favorites, toggleFamily, toggleFavorite,
    rightTab, rightDrawerOpen, historyOpen, childModalParent, pinDiagnosticsOpen, librariesOpen, wiringOpen, notices, notify, dismiss,
  }
})
