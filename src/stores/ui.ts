import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { Category } from '@/types/blocks'

export type NoticeType = 'success' | 'error' | 'info'
interface Notice { id: number; message: string; type: NoticeType }
export const useUiStore = defineStore('ui', () => {
  const category = ref<Category>('all')
  const rightTab = ref<'sim' | 'code'>('sim')
  const childModalParent = ref<string | null>(null)
  const notices = ref<Notice[]>([])
  let nextId = 1
  function notify(message: string, type: NoticeType = 'info'): number {
    const id = nextId++
    notices.value.push({ id, message, type })
    return id
  }
  function dismiss(id: number) { notices.value = notices.value.filter(notice => notice.id !== id) }
  return { category, rightTab, childModalParent, notices, notify, dismiss }
})
