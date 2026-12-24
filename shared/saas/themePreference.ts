// Préférence de thème du compte (dashboard Préférences, maquette
// Nicolas 2026-12-18) : valeurs persistées en base (systeme/clair/
// sombre) et correspondance avec le thème d'interface partagé avec la
// home (system/light/dark, clé localStorage historique).
export type ThemePreference = 'systeme' | 'clair' | 'sombre'
export type InterfaceTheme = 'system' | 'light' | 'dark'
export const THEME_PREFERENCES: { value: ThemePreference, label: string }[] = [
  { value: 'clair', label: 'Clair' },
  { value: 'systeme', label: 'Système' },
  { value: 'sombre', label: 'Sombre' },
]
export const normalizeThemePreference = (value: unknown): ThemePreference =>
  value === 'clair' || value === 'sombre' ? value : 'systeme'
export const isThemePreference = (value: unknown): value is ThemePreference =>
  value === 'systeme' || value === 'clair' || value === 'sombre'
export const interfaceThemeFor = (value: unknown): InterfaceTheme =>
  normalizeThemePreference(value) === 'clair' ? 'light'
    : normalizeThemePreference(value) === 'sombre' ? 'dark' : 'system'
export const THEME_STORAGE_KEY = 'arduino-block-studio.landing-theme'
export const THEME_CHANGE_EVENT = 'arduino-block-studio:theme-change'
