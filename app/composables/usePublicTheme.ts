import { onMounted, onUnmounted, provide, ref, type InjectionKey, type Ref } from 'vue'

type Theme = 'system' | 'light' | 'dark'
export const publicThemeKey: InjectionKey<Readonly<Ref<Theme>>> = Symbol('publicTheme')
const themeKey = 'arduino-block-studio.landing-theme'

function readTheme(): Theme {
  try {
    const value = window.localStorage.getItem(themeKey)
    if (value === 'light' || value === 'dark') return value
  } catch { /* Le navigateur peut interdire le stockage. */ }
  return 'system'
}

export function usePublicTheme() {
  const theme = ref<Theme>('system')
  provide(publicThemeKey, theme)

  function setTheme(value: Theme) {
    theme.value = value
    try {
      if (value === 'system') window.localStorage.removeItem(themeKey)
      else window.localStorage.setItem(themeKey, value)
    } catch { /* Le choix reste actif pour la page courante. */ }
  }

  function syncTheme(event: StorageEvent) {
    if (event.key === themeKey || event.key === null) theme.value = readTheme()
  }
  onMounted(() => {
    theme.value = readTheme()
    window.addEventListener('storage', syncTheme)
  })
  onUnmounted(() => window.removeEventListener('storage', syncTheme))
  return { theme, setTheme }
}
