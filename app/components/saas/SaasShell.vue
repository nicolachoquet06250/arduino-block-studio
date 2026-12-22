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
    <div v-if="admin" :class="$style.adminBanner">
      <span :class="$style.adminPill"><i class="fa-solid fa-lock" aria-hidden="true" />Super admin <span>— accès restreint</span></span>
      <span :class="$style.adminNotice">Back-office de la plateforme · aucun client n’a accès à cet espace</span>
      <span :class="$style.adminJournal"><span>Toute action est </span>journalisée</span>
    </div>
    <LandingHeader v-if="public" :theme="theme" features-href="/#fonctionnalites" @update:theme="setTheme" />
    <header v-else :class="$style.header">
      <NuxtLink :class="$style.brand" to="/" aria-label="ArduinoBlock Studio — Accueil">
        <BrandMark :title-suffix="titleSuffix" :context="title" />
      </NuxtLink>
      <nav :class="$style.topNav" aria-label="Raccourcis du compte">
        <NuxtLink v-if="admin && !hideEditorLink" :class="$style.shortcut" to="/editor/" title="Éditeur">
          <i class="fa-solid fa-code" aria-hidden="true" /><span :class="$style.context">Éditeur</span></NuxtLink>
        <NuxtLink v-if="!hideDocumentationLink" :class="$style.shortcut" to="/docs/" title="Documentation">
          <i class="fa-solid fa-book" aria-hidden="true" /><span :class="$style.context">Documentation</span></NuxtLink>
        <form v-if="admin" action="/admin" method="get" :class="$style.adminSearch">
          <input type="hidden" name="tab" value="users">
          <input name="q" type="search" placeholder="Rechercher un utilisateur…" aria-label="Rechercher un utilisateur">
        </form>
        <NuxtLink v-if="admin" to="/" :class="$style.editorLink">Voir le site</NuxtLink>
        <NuxtLink v-else-if="!hideEditorLink" to="/editor/" :class="$style.editorLink" aria-label="Ouvrir l’éditeur" title="Ouvrir l’éditeur">
          <i class="fa-solid fa-code" aria-hidden="true" /><span>Ouvrir l’éditeur <span aria-hidden="true">→</span></span>
        </NuxtLink>
        <span :class="$style.userChip">
          <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil" :aria-label="displayName?.trim() || 'Mon profil'">
            <span :class="$style.avatar" aria-hidden="true">{{ (displayName || 'M').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() }}</span>
            <span :class="$style.userMeta">
              <span :class="$style.identity">
                <span>{{ displayName?.trim() || 'Mon profil' }}</span>
                <span :class="$style.userBadge">{{ userMeta || (admin ? 'Super admin' : 'Espace client') }}</span>
              </span>
              <small v-if="userEmail" :class="$style.userEmail">{{ userEmail }}</small>
            </span>
          </NuxtLink>
          <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </span>
      </nav>
    </header>
    <main :class="$style.main">
      <h1 :class="!public && $style.context">{{ title }}</h1>
      <p v-if="subtitle" :class="[$style.subtitle, !public && $style.context]">{{ subtitle }}</p>
      <slot />
    </main>
    <LandingFooter v-if="siteFooter" :home="!public" :title-suffix="titleSuffix" />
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
.pageClient, .pageAdmin {
  --abs-accent: var(--abs-brand);
  --saas-on-primary: var(--abs-on-accent);
  line-height: 1.4;
}
.adminBanner {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 51px;
  padding: 10px 40px;
  background: light-dark(#fde68a, #451a03);
  color: light-dark(#92400e, #fde68a);
  font-size: 13px;
}
.adminPill { background: var(--abs-amber); color: white; border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 700; }
.adminPill i { display: none; }
.adminJournal { margin-left: auto; font-weight: 700; color: var(--abs-amber-soft); }
.header {
  width: 100%;
  min-height: 136px;
  padding: 18px 40px;
  display: flex;
  gap: 24px;
  align-items: center;
  justify-content: space-between;
  background: light-dark(white, #0b1220);
  border-bottom: 1px solid var(--saas-line);
}
.pageAdmin .header { background: light-dark(white, #292524); }
.brand { display: inline-flex; min-width: 0; align-items: center; color: var(--saas-fg); text-decoration: none; --brand-accent: light-dark(var(--abs-teal-strong), var(--abs-teal)); }
.topNav, .userChip, .userName, .identity { display: flex; align-items: center; min-width: 0; }
.topNav { gap: 24px; font-size: 14px; font-weight: 600; }
.topNav a { color: inherit; text-decoration: none; }
.topNav a:hover { text-decoration: underline; }
.shortcut, .logout, .editorLink, .avatar { display: inline-flex; align-items: center; justify-content: center; flex: none; }
.shortcut, .logout { border-radius: 8px; width: 36px; height: 42px; }
.shortcut:hover, .logout:hover { background: var(--abs-accent-bg); }
.shortcut + .shortcut { margin-left: -20px; }
.adminSearch { width: clamp(180px, 19.35vw, 320px); }
@media (min-width: 1181px) {
  .header { padding-right: 4px; }
  .header .userChip { gap: 4px; }
  .header .logout { width: 32px; }
  .adminSearch { margin-top: 24px; }
}
.adminSearch input {
  width: 100%;
  border: 1px solid light-dark(#cbd5e1, #2c3d59);
  border-radius: 8px;
  padding: 11px 14px;
  font-weight: 400;
}
.topNav .editorLink { background: var(--abs-brand); color: white; border-radius: 10px; padding: 11px 20px; }
.editorLink i { display: none; }
.pageAdmin .editorLink { background: transparent; color: inherit; border: 1px solid light-dark(#e7d5c6, #57534e); }
.userChip { gap: 8px; }
.userName { gap: 12px; }
.avatar { width: 42px; border-radius: 999px; background: var(--abs-brand); color: white; font-size: 15px; font-weight: 700; }
.pageAdmin .avatar { height: 42px; background: var(--abs-amber); }
.userMeta { display: grid; min-width: 0; max-width: 320px; gap: 2px; }
.identity { gap: 8px; }
.identity span, .userEmail { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.userBadge { font-size: 11px; padding: 4px 10px; border-radius: 999px; color: var(--abs-accent-soft); background: light-dark(#ccfbf1, #134e4a); }
.pageAdmin .userBadge { color: var(--abs-amber-soft); background: light-dark(#fde68a, #451a03); }
.userEmail { font-size: 12px; color: var(--abs-muted); font-weight: 400; }
@media (max-width: 1180px) {
  .header { min-height: 92px; gap: 14px; padding-inline: 24px; }
  .topNav { gap: 12px; }
  .shortcut + .shortcut { margin-left: -8px; }
  .pageAdmin .userMeta { display: none; }
}
@media (max-width: 960px) {
  .adminSearch, .adminNotice { display: none; }
  .userMeta { max-width: 150px; }
  .userBadge { display: none; }
}
@media (max-width: 760px) {
  .adminBanner { gap: 8px; padding: 8px 16px; min-height: 33px; }
  .adminJournal { font-size: 11px; font-weight: 600; }
  .adminJournal span { display: none; }
  .adminJournal::first-letter { text-transform: uppercase; }
  .adminPill i { display: inline-block; margin-right: 5px; font-size: 10px; }
  .adminPill { background: transparent; color: inherit; font-size: 12px; padding: 0; }
  .header { min-height: 53px; padding: 5px 52px 5px 16px; gap: 6px; }
  .pageAdmin .header { min-height: 59px; background: light-dark(#fff7ed, #292524); }
  .pageAdmin .brand { --brand-accent: var(--abs-amber-soft); }
  .userMeta, .pageAdmin .editorLink, .editorLink > span { display: none; }
  .topNav, .userChip { gap: 2px; }
  /* L’avatar peut jouxter le menu si la navigation clavier suit l’ordre visuel. */
  @supports (reading-flow: flex-visual) {
    .userChip { reading-flow: flex-visual; }
    .logout { order: -1; }
  }
  .shortcut + .shortcut { margin-left: 0; }
  .avatar { width: 34px; font-size: 11px; background: var(--abs-accent-bg); color: var(--abs-accent-soft); }
  .pageAdmin .avatar { height: 34px; background: light-dark(#fef3c7, #451a03); color: var(--abs-amber-soft); }
  .topNav .editorLink, .shortcut, .logout { padding: 0; width: 32px; height: 40px; }
  .topNav .editorLink { background: transparent; color: inherit; }
  .editorLink i { display: inline-block; }
  .userName { min-height: 40px; }
  .topNav { flex: none; }
}
@media (max-width: 370px) {
  .header { padding-left: 8px; }
  .topNav, .userChip { gap: 0; }
  .topNav .editorLink, .shortcut, .logout { width: 28px; }
  .pageAdmin .shortcut + .shortcut { display: none; }
}
.main { flex: 1; width: 100%; background-image: none; overflow-wrap: anywhere; }
.main > h1 { font-size: 34px; font-weight: 800; line-height: 1.15; }
.subtitle { color: var(--saas-muted); font-size: 14.5px; margin: 4px 0 20px; }
.context { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); margin: 0; }
.pageClient .main { background: var(--abs-content-client); }
.pageAdmin .main { background: var(--abs-content-admin); }
.pagePublic .main { flex: none; width: min(100%, 1360px); margin: 0 auto 32px; padding: 32px; }
@media (max-width: 800px) {
  .pagePublic .main > h1 { font-size: 26px; }
  .pagePublic .main { padding: 20px 24px; }
}
@media (max-width: 760px) {
  .pageClient, .pageAdmin { padding-bottom: calc(67px + env(safe-area-inset-bottom)); }
}
</style>
