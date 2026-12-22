<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from '#shared/saas/themePreference'
import BrandMark from '../BrandMark.vue'
import { clearBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
// Coquille des espaces connectés (dashboard client / super admin), thème
// produit : fond nuit bleuté, cartes teal très foncé, accent menthe.
// Mode `public` (connexion, inscription, confirmation, mot de passe oublié,
// retour paiement) : même barre de navigation que la home réelle — vrai
// en-tête landing (logo deux lignes, Fonctionnalités, Documentation,
// Se connecter, sélecteur de thème, CTA) et même thème persisté. Jamais de
// « Se déconnecter » ni de « Mon espace » pour un visiteur non connecté.
// `hideEditorLink` / `hideDocumentationLink` / `siteFooter` : dashboard
// client uniquement (demandes Nicolas 2026-12-18) — pas de lien
// « Éditeur » ni « Documentation » dans sa navigation (la Documentation
// reste dans le footer du site, même LandingFooter que home /
// abonnements, en bas de page). L'administration garde ses liens
// Éditeur et Documentation et n'a pas ce footer.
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
        <NuxtLink v-if="!hideEditorLink" to="/editor/">Éditeur</NuxtLink>
        <NuxtLink v-if="!hideDocumentationLink" to="/docs/">Documentation</NuxtLink>
        <!-- Pas de « Mon espace » : doublon avec la vignette pseudo ci-contre (2026-12-18). -->
        <!-- Vignette compacte (demande Nicolas 2026-12-17) : display name
             cliquable vers Mon profil, déconnexion en icône SVG seule
             collée à droite, action distincte. Jamais l'email affiché. -->
        <form v-if="admin" action="/admin" method="get" :class="$style.adminSearch"><input type="hidden" name="tab" value="users"><input name="q" type="search" placeholder="Rechercher un utilisateur…" aria-label="Rechercher un utilisateur"></form><NuxtLink v-if="admin" to="/" :class="$style.editorLink">Voir le site</NuxtLink><NuxtLink v-else to="/editor" :class="$style.editorLink">Ouvrir l’éditeur</NuxtLink><span :class="$style.userChip">
          <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil"><span :class="$style.avatar" aria-hidden="true">{{ (displayName || 'M').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase() }}</span><span :class="$style.userMeta"><span>{{ displayName?.trim() || 'Mon profil' }}</span><span :class="$style.userBadge">{{ admin ? 'Super admin' : (userMeta || 'Espace client') }}</span></span></NuxtLink><small v-if="userEmail" :class="$style.userEmail"> {{ userEmail }}</small>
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
  --saas-input-line: var(--abs-line); --saas-label: var(--abs-line); --saas-link: var(--abs-accent-soft);
  --saas-primary: var(--abs-accent); --saas-on-primary: var(--abs-accent); --saas-error: var(--abs-danger);
  /* Flex colonne : empêche l'effondrement des marges du header (18px) et du
     main (32px) hors du shell — sinon bandes blanches du body en haut/bas
     du dashboard (constat Nicolas 2026-12-17). */
  display: flex; flex-direction: column;
  min-height: 100svh; background: var(--saas-bg); color: var(--saas-fg);
  font-family: Inter, system-ui, sans-serif;
}
/* Thème clair des espaces connectés (Préférences, maquette
   2026-12-18) : mêmes variables, palette claire ; Système suit
   l'appareil via prefers-color-scheme. */
.page[data-theme="light"]:not(.pagePublic) {
  --saas-bg: var(--abs-bg); --saas-fg: var(--abs-text); --saas-muted: var(--abs-muted);
  --saas-card: var(--abs-surface); --saas-line: var(--abs-line); --saas-input: var(--abs-surface);
  --saas-input-line: var(--abs-line); --saas-label: #24313d; --saas-link: var(--abs-accent-soft);
  --saas-primary: var(--abs-accent); --saas-error: var(--abs-danger);
  color-scheme: light;
}
@media (prefers-color-scheme: light) {
  .page[data-theme="system"]:not(.pagePublic) {
    --saas-bg: var(--abs-bg); --saas-fg: var(--abs-text); --saas-muted: var(--abs-muted);
    --saas-card: var(--abs-surface); --saas-line: var(--abs-line); --saas-input: var(--abs-surface);
    --saas-input-line: var(--abs-line); --saas-label: #24313d; --saas-link: var(--abs-accent-soft);
    --saas-primary: var(--abs-accent); --saas-error: var(--abs-danger);
    color-scheme: light;
  }
}
/* Pages publiques : mêmes variables et palette que la home (index.vue). */
.pagePublic {
  --bg: var(--abs-bg); --fg: var(--abs-text); --muted: var(--abs-muted); --line: var(--abs-line);
  --accent: var(--abs-accent); --cta: var(--abs-accent); --on-cta: var(--abs-on-accent); --mint: var(--abs-hero-bg);
  --surface: var(--abs-surface); --badge: var(--abs-amber-bg); --badge-text: var(--abs-amber-soft); --shadow: #163f3b4d;
  --night-bg: var(--abs-night); --night-fg: var(--abs-night-text); --night-muted: var(--abs-night-muted);
  --night-line: var(--abs-night-line); --night-accent: var(--abs-night-accent); --night-cta: var(--abs-teal);
  --night-on-cta: var(--abs-on-accent); --night-mint: var(--abs-night-accent); --night-surface: var(--abs-night-surface);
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
.adminBanner { background: var(--abs-amber); color: var(--abs-on-accent); text-align: center; padding: 8px 16px; font-weight: 700; font-size: .85rem; letter-spacing: .04em; }
/* Espaces connectés (dashboard / admin) : pas de carte à la racine — le
   contenu vit directement à la racine de la page, pleine largeur, sur le
   fond nuit du shell (demande Nicolas 2026-12-17). Seules les cartes
   internes de la maquette (sidebar, SaasCard…) gardent fond et bordure. */
.header { width: 100%; min-height: 64px; padding: 14px 24px; display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--saas-line); }
/* Marque unique BrandMark (SPEC-91) : mêmes tailles partout. */
.brand { display: inline-flex; min-width: 0; align-items: center; color: var(--saas-fg); text-decoration: none; --brand-accent: var(--saas-link); }
.topNav { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
.topNav a { color: var(--saas-label); text-decoration: none; font-weight: 550; }
.topNav a:hover { text-decoration: underline; }
.userChip { display: inline-flex; align-items: stretch; border: 1px solid var(--saas-input-line); border-radius: 999px; overflow: hidden; background: var(--saas-card); }
.userName { display: inline-flex; align-items: center; padding: 8px 6px 8px 16px; min-height: 40px; color: var(--saas-link); font-weight: 650; text-decoration: none; }
.userName:hover { text-decoration: underline; }
.userName:focus-visible, .logout:focus-visible { outline: 2px solid var(--abs-accent); outline-offset: -2px; }
.logout { display: inline-flex; align-items: center; justify-content: center; border: none; border-left: 1px solid var(--saas-input-line); background: transparent; color: var(--saas-fg); padding: 8px 12px; min-height: 40px; min-width: 44px; cursor: pointer; }
.logout:hover { background: rgba(20, 184, 166, .16); }
.main { flex: 1; width: 100%; padding: 24px; background-image: radial-gradient(var(--saas-line) 1px, transparent 1px); background-size: 24px 24px; }
.main h1 { font-size: 24px; font-weight: 800; }
.subtitle { color: var(--saas-muted); font-size: 14.5px; margin: 4px 0 20px; }
/* Pages publiques (auth) : la carte centrée historique est conservée, seule
   la racine dashboard/admin est sans carte. */
/* Règle Nicolas 2026-12-18 : jamais de carte dans une carte. Le main
   public est une section pleine largeur sur le fond de page ; seule
   la carte de formulaire (SaasCard) porte fond et bordure. */
.pagePublic .main { flex: none; width: min(100% - 32px, 1360px); margin: 0 auto 32px; background-image: none; }
@media (max-width: 800px) {
  .header { padding: 14px 16px; }
  .main { padding: 16px; }
}
.main{background:var(--abs-content-client);background-image:none;padding:32px}.pageAdmin .main{background:var(--abs-content-admin)}.main h1{font-size:34px;line-height:1.15}.adminBanner{display:flex;align-items:center;gap:12px;background:#fef3c7;color:#92400e;text-align:left;padding:10px 32px;font-size:14px}.adminPill{background:var(--abs-amber);color:#fff;border-radius:999px;padding:4px 12px;font-weight:700}.adminJournal{margin-left:auto;color:#b45309}.userName{display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:var(--abs-text)}.userChip{background:var(--abs-surface);color:var(--abs-text);border:1px solid var(--abs-line);gap:10px}.avatar{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;background:var(--abs-teal);color:#fff;font-weight:800}.pageAdmin .avatar{background:var(--abs-amber)}.userMeta{display:grid;gap:1px;text-align:left}.userBadge{font-size:11px;font-weight:700;color:var(--abs-teal)}.pageAdmin .userBadge{color:var(--abs-amber)}.userEmail{font-size:12px;color:var(--abs-muted);font-weight:400}.editorLink{background:var(--abs-teal);color:#fff;border-radius:10px;padding:10px 16px;font-weight:700;text-decoration:none}.pageAdmin .editorLink{background:var(--abs-surface);color:var(--abs-text);border:1px solid var(--abs-line)}@media (max-width:800px){.main{padding:20px 16px}.main h1{font-size:26px}.adminBanner{padding:10px 16px;flex-wrap:wrap}.adminJournal{margin-left:0}.userEmail{display:none}.editorLink{display:none}}.adminSearch input{border:1px solid var(--abs-line);border-radius:999px;padding:10px 16px;background:var(--abs-surface);color:var(--abs-text);min-width:260px}.pageAdmin .main h1{margin-left:272px}.pageClient .main h1{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}@media (max-width:800px){.adminSearch{display:none}.pageAdmin .main h1{margin-left:0}.pageClient .main h1{margin-left:0}}</style>
