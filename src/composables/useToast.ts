import { onScopeDispose } from 'vue'
import { useUiStore, type NoticeType } from '@/stores/ui'

export function useToast() {
  const ui = useUiStore()
  const timeouts = new Set<ReturnType<typeof setTimeout>>()
  function showToast(message: string, type: NoticeType = 'info') {
    const id = ui.notify(message, type)
    const timer = setTimeout(() => { ui.dismiss(id); timeouts.delete(timer) }, 3000)
    timeouts.add(timer)
  }
  onScopeDispose(() => { for (const timer of timeouts) clearTimeout(timer) })
  return { showToast }
}
