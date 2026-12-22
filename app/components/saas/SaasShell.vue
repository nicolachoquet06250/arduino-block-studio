<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from '#shared/saas/themePreference'
import BrandMark from '../BrandMark.vue'
import { clearBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
// Navigation commune aux espaces connectés et aux pages publiques.
// Les liens du menu et le pied de page sont activés selon la route.
const props = withDefaults(defineProps<{ title: string, subtitle?: string, admin?: boolean, displayName?: string, userMeta?: string, userEmail?: string, public?: boolean, hideEditorLink?: boolean, hideDocumentationLink?: boolean, siteFooter?: boolean, titleSuffix?: string | null, initialTheme?: Theme }>(), { titleSuffix: undefined, initialTheme: undefined })
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
  clearBrandTitleSuffix()
  await navigateTo('/connexion?deconnecte=1')
}
type Theme = 'system' | 'light' | 'dark'
const themeKey = THEME_STORAGE_KEY
const parseTheme = (value: string | null): Theme => value === 'light' || value === 'dark' ? value : 'system'
function readTheme(): Theme {
  try { return parseTheme(window.localStorage.getItem(themeKey)) } catch { return 'system' }
}
// Thème initial imposé par le dashboard SSR (préférence du compte,
// SPEC-91) : aucun flash de thème après hydratation. Sinon système,
// puis localStorage en onMounted comme avant.
const theme = ref<Theme>(props.initialTheme ?? 'system')
function setTheme(value: Theme) {
  theme.value = value
  try {
    if (theme.value === 'system') window.localStorage.removeItem(themeKey)
    else window.localStorage.setItem(themeKey, theme.value)
  } catch { /* préférence valable pour la page courante */ }
}
function syncTheme(event: StorageEvent) {
  if (event.key === themeKey || event.key === null) theme.value = readTheme()
}
// Préférences du dashboard : l'enregistrement applique le thème tout
// de suite dans la même fenêtre (événement dédié, `storage` ne se
// déclenche que dans les autres onglets).
function syncThemeLocal() { theme.value = readTheme() }
onMounted(() => {
  if (!props.initialTheme) theme.value = readTheme()
  window.addEventListener('storage', syncTheme)
  window.addEventListener(THEME_CHANGE_EVENT, syncThemeLocal)
})
onUnmounted(() => {
  window.removeEventListener('storage', syncTheme)
  window.removeEventListener(THEME_CHANGE_EVENT, syncThemeLocal)
})
</script>

<template>
  <div :class="[$style.page, public && $style.pagePublic, admin && $style.pageAdmin, !admin && !public && $style.pageClient]" :data-theme="theme">
    <div v-if="admin" :class="$style.adminBanner"><span :class="$style.adminPill">🔒 Super admin</span><span>Accès restreint</span><span :class="$style.adminJournal">Toute action est journalisée</span></div>
    <LandingHeader v-if="public" :theme="theme" features-href="/#fonctionnalites" @update:theme="setTheme" />
    <header v-else :class="$style.header">
      <NuxtLink :class="$style.brand" to="/" aria-label="ArduinoBlock Studio — Accueil">
        <BrandMark :title-suffix="titleSuffix" />
      </NuxtLink>
      <nav :class="$style.topNav">
        <NuxtLink v-if="!hideEditorLink" :class="$style.editorShortcut" to="/editor/">Éditeur</NuxtLink>
        <NuxtLink v-if="!hideDocumentationLink" to="/docs/">Documentation</NuxtLink>
        <form v-if="admin" action="/admin" method="get" :class="$style.adminSearch">
          <input type="hidden" name="tab" value="users">
          <input name="q" type="search" placeholder="Rechercher un utilisateur…" aria-label="Rechercher un utilisateur">
        </form>
        <NuxtLink v-if="admin" to="/" :class="$style.editorLink">Voir le site</NuxtLink>
        <NuxtLink v-else-if="!hideEditorLink" to="/editor/" :class="$style.editorLink">Ouvrir l’éditeur</NuxtLink>
        <span :class="$style.userChip">
          <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil">
            <span :class="$style.avatar" aria-hidden="true">{{ (displayName || 'M').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() }}</span>
            <span :class="$style.userMeta">
              <span>{{ displayName?.trim() || 'Mon profil' }}</span>
              <span :class="$style.userBadge">{{ admin ? 'Super admin' : (userMeta || 'Espace client') }}</span>
            </span>
          </NuxtLink>
          <small v-if="userEmail" :class="$style.userEmail">{{ userEmail }}</small>
          <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </span>
      </nav>
    </header>
    <main :class="$style.main">
      <h1>{{ title }}</h1>
      <p v-if="subtitle" :class="$style.subtitle">{{ subtitle }}</p>
      <slot />
    </main>
    <LandingFooter v-if="siteFooter" :title-suffix="titleSuffix" />
  </div>
</template>

<style module>
.page {
  --saas-bg: var(--abs-bg); --saas-fg: var(--abs-text); --saas-muted: var(--abs-muted);
  --saas-card: var(--abs-surface); --saas-line: var(--abs-line); --saas-input: var(--abs-surface);
  --saas-input-line: var(--abs-line); --saas-label: var(--abs-text); --saas-link: var(--abs-accent-soft);
  --saas-primary: var(--abs-accent); --saas-on-primary: light-dark(var(--abs-on-accent), var(--abs-slate)); --saas-error: var(--abs-danger);
  display: flex;
  flex-direction: column;
  min-height: 100svh;
  background: var(--saas-bg);
  color: var(--saas-fg);
  font-family: var(--abs-font);
}
.page[data-theme="light"] { color-scheme: light; }
/* Pages publiques : mêmes variables et palette que la home (index.vue). */
.pagePublic {
  --bg: var(--abs-bg); --fg: var(--abs-text); --muted: var(--abs-muted); --line: var(--abs-line);
  --accent: var(--abs-accent); --cta: var(--abs-accent); --on-cta: var(--abs-on-accent); --mint: var(--abs-hero-bg);
  --surface: var(--abs-surface); --badge: var(--abs-amber-bg); --badge-text: var(--abs-amber-soft); --shadow: #163f3b4d;
  --night-bg: var(--abs-night); --night-fg: var(--abs-night-text); --night-muted: var(--abs-night-muted);
  --night-line: var(--abs-night-line); --night-accent: var(--abs-night-accent); --night-cta: var(--abs-teal);
  --night-on-cta: var(--abs-slate); --night-mint: var(--abs-night-accent); --night-surface: var(--abs-night-surface);
  --night-badge: var(--abs-night-badge); --night-badge-text: var(--abs-night-badge-text); --night-shadow: var(--abs-shadow);
  --saas-bg: var(--bg); --saas-fg: var(--fg); --saas-muted: var(--muted);
  --saas-card: var(--surface); --saas-line: var(--line); --saas-input: var(--abs-surface);
  --saas-input-line: var(--abs-line); --saas-label: var(--fg); --saas-link: var(--accent);
  --saas-primary: var(--cta); --saas-on-primary: var(--on-cta); --saas-error: var(--abs-danger);
  color-scheme: light;
}
.pagePublic[data-theme="dark"] {
  color-scheme: dark;
  --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
  --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
  --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
  --badge: var(--night-badge); --badge-text: var(--night-badge-text); --shadow: var(--night-shadow);
  --saas-input: var(--abs-surface); --saas-input-line: var(--abs-line); --saas-error: var(--abs-danger);
}
@media (prefers-color-scheme: dark) {
  .pagePublic[data-theme="system"] {
    color-scheme: dark;
    --bg: var(--night-bg); --fg: var(--night-fg); --muted: var(--night-muted);
    --line: var(--night-line); --accent: var(--night-accent); --cta: var(--night-cta);
    --on-cta: var(--night-on-cta); --mint: var(--night-mint); --surface: var(--night-surface);
    --badge: var(--night-badge); --badge-text: var(--night-badge-text); --shadow: var(--night-shadow);
    --saas-input: var(--abs-surface); --saas-input-line: var(--abs-line); --saas-error: var(--abs-danger);
  }
}
.adminBanner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 32px;
  background: light-dark(#fef3c7, var(--abs-amber-bg));
  color: light-dark(#92400e, var(--abs-amber-soft));
  font-weight: 700;
  font-size: 14px;
}
.adminPill { background: var(--abs-amber-strong); color: white; border-radius: 999px; padding: 4px 12px; }
.adminJournal { margin-left: auto; color: var(--abs-amber-soft); }
.header {
  width: 100%;
  min-height: 64px;
  padding: 14px 24px;
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  background: var(--abs-surface);
  border-bottom: 1px solid var(--saas-line);
}
.brand { display: inline-flex; min-width: 0; align-items: center; color: var(--saas-fg); text-decoration: none; --brand-accent: var(--saas-link); }
.topNav { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; max-width: 100%; }
.topNav a { color: var(--saas-label); text-decoration: none; font-weight: 550; }
.pageClient .editorShortcut { display: none; }
.topNav a:hover { text-decoration: underline; }
.adminSearch input { min-width: 260px; border: 1px solid var(--abs-line); border-radius: 999px; padding: 10px 16px; }
.topNav .editorLink { background: var(--abs-accent); color: var(--saas-on-primary); border-radius: 10px; padding: 10px 16px; font-weight: 700; }
.pageAdmin .editorLink { background: var(--abs-surface); color: var(--abs-text); border: 1px solid var(--abs-line); }
.userChip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--saas-input-line);
  border-radius: 999px;
  background: var(--saas-card);
}
.userName { display: inline-flex; align-items: center; min-width: 0; gap: 10px; padding: 8px 6px 8px 12px; }
.userName:focus-visible, .logout:focus-visible { outline: 2px solid var(--abs-accent); outline-offset: -2px; }
.avatar { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 50%; background: var(--abs-accent); color: var(--saas-on-primary); font-weight: 800; }
.pageAdmin .avatar { background: var(--abs-amber-strong); color: white; }
.userMeta { display: grid; min-width: 0; gap: 1px; }
.userMeta span, .userEmail { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.userBadge { font-size: 11px; font-weight: 700; color: var(--abs-accent-soft); }
.pageAdmin .userBadge { color: var(--abs-amber-soft); }
.userEmail { font-size: 12px; color: var(--abs-muted); }
.logout {
  align-self: stretch;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-left: 1px solid var(--saas-input-line);
  min-height: 44px;
  min-width: 44px;
}
.logout:hover { background: var(--abs-accent-bg); }
.main { flex: 1; width: 100%; padding: 32px; background-image: none; overflow-wrap: anywhere; }
.main h1 { font-size: 34px; font-weight: 800; line-height: 1.15; }
.subtitle { color: var(--saas-muted); font-size: 14.5px; margin: 4px 0 20px; }
/* La couleur de l'espace connecté doit aussi couvrir toute sa largeur. */
.pageClient .main { background: var(--abs-content-client); }
.pageAdmin .main { background: var(--abs-content-admin); }
/* Le rail de 240 px commence au bord du viewport. Le main a déjà 32 px de marge intérieure. */
.pageAdmin .main h1, .pageClient .main h1, .pageClient .subtitle, .pageAdmin .subtitle { margin-left: 240px; }
.pagePublic .main { flex: none; width: min(100%, 1360px); margin: 0 auto 32px; }
@media (max-width: 800px) {
  .header { padding: 14px 16px; }
  .main { padding: 20px 16px; }
  .main h1 { font-size: 26px; }
  .pagePublic .main { padding-inline: 24px; }
  .pageAdmin .main h1, .pageAdmin .subtitle { margin-left: 224px; }
  .adminBanner { padding: 10px 16px; flex-wrap: wrap; gap: 4px 12px; }
  .adminJournal { margin-left: 0; }
  .pageClient .editorShortcut { display: inline-flex; }
  .adminSearch, .userEmail, .editorLink { display: none; }
}
@media (max-width: 760px) {
  /* Ne pas recouvrir les derniers liens lors du défilement jusqu’en bas. */
  .pageClient, .pageAdmin { padding-bottom: calc(84px + env(safe-area-inset-bottom)); }
  .pageAdmin .main h1, .pageClient .main h1, .pageClient .subtitle, .pageAdmin .subtitle { margin-left: 0; }
  .pageClient .header, .adminBanner { padding-right: 74px; }
  .topNav { gap: 12px; }
}
</style>
