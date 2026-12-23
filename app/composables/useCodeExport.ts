import { useEditorAccessStore } from '~/stores/editorAccess'
import { useToast } from '~/composables/useToast'

export function useCodeExport() {
  const access = useEditorAccessStore()
  const { showToast } = useToast()
  async function copyCode(code: string) {
    if (access.demo) return
    try {
      await navigator.clipboard.writeText(code)
      showToast('Code C++ copié dans le presse-papier !', 'success')
    } catch {
      showToast('Copie impossible : accès au presse-papier refusé.', 'error')
    }
  }
  function downloadCode(code: string) {
    if (access.demo) return
    const url = URL.createObjectURL(new Blob([code], { type: 'text/x-c++src;charset=utf-8' }))
    try {
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'sketch_arduino.ino'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  return { copyCode, downloadCode }
}
