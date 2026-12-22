<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BrandMark from '../BrandMark.vue'
import { clearBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'

// En-tête de la landing (page app/pages/index.vue) : navigation, CTA et
// sélecteur de thème. Le thème reste piloté par la page (persistance).
withDefaults(defineProps<{ theme: 'system' | 'light' | 'dark', featuresHref?: string }>(), { featuresHref: '#fonctionnalites' })
const emit = defineEmits<{ 'update:theme': [value: 'system' | 'light' | 'dark'] }>()
const menuOpen = ref(false)
const connected = ref(false)
const displayName = ref('')
onMounted(async () => {
  try {
    const session: any = await $fetch('/api/auth/session')
    connected.value = true
    displayName.value = session?.user?.displayName ?? ''
  } catch { connected.value = false; displayName.value = '' }
})
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
  clearBrandTitleSuffix()
  await navigateTo('/connexion?deconnecte=1')
}
const menuButton = ref<HTMLButtonElement>()
function closeMenu(event: KeyboardEvent) {
  if (!menuOpen.value) return
  event.stopPropagation()
  menuOpen.value = false
  menuButton.value?.focus()
}
</script>

<template>
<header :class="$style.header" @keydown.esc="closeMenu">
  <NuxtLink :class="$style.brand" to="/" aria-label="ArduinoBlock Studio — Accueil">
    <BrandMark />
  </NuxtLink>
  <nav id="landing-navigation" :class="$style.nav" :data-open="menuOpen" aria-label="Navigation principale">
    <a :href="featuresHref" @click="menuOpen = false">Fonctionnalités</a>
    <NuxtLink to="/abonnements">Tarifs</NuxtLink>
    <NuxtLink to="/docs/">Documentation</NuxtLink>
    <!-- Connecté : pas de lien « Mon espace », la vignette pseudo y mène
         déjà (demande Nicolas 2026-12-18). -->
    <NuxtLink v-if="!connected" :class="$style.signIn" to="/connexion">Se connecter</NuxtLink>
    <!-- Mobile (≤ 800 px) : le toggle de thème couleur vit dans le menu
         burger (demande Nicolas 2026-12-20) pour laisser la vignette
         profil respirer dans l'en-tête. Même modèle que l'instance
         desktop ci-dessous : les deux restent synchronisées, une seule
         est visible (l'autre en display:none, hors arbre
         d'accessibilité et non focusable). -->
    <div :class="$style.mobileTheme">
      <span>Thème</span>
      <LandingThemeToggle data-theme-toggle="mobile" :model-value="theme" @update:model-value="emit('update:theme', $event)" />
    </div>
  </nav>
  <div :class="$style.headerActions">
    <LandingThemeToggle data-theme-toggle="desktop" :class="$style.desktopTheme" :model-value="theme" @update:model-value="emit('update:theme', $event)" />
    <!-- Déconnecté : le CTA d'en-tête pointe vers la connexion (le bouton
         dans la page, lui, ouvre la démo). Connecté : le bouton se
         transforme en vignette profil/déconnexion, identique à
         dashboard/admin (SaasShell). -->
    <span v-if="connected" :class="$style.userChip" data-user-chip>
      <NuxtLink to="/dashboard/profil" :class="$style.userName" :title="displayName.trim() || 'Mon profil'"><span :class="$style.userNameText">{{ displayName.trim() || 'Mon profil' }}</span></NuxtLink>
      <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
      </button>
    </span>
    <NuxtLink v-else :class="$style.navCta" to="/connexion">Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
    <button ref="menuButton" type="button" :class="$style.menuButton" :aria-expanded="menuOpen" aria-controls="landing-navigation"
      :aria-label="menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'" @click="menuOpen = !menuOpen">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path :d="menuOpen ? 'M4 4l12 12M4 16L16 4' : 'M2 5h16M2 10h16M2 15h16'" />
      </svg>
    </button>
  </div>
</header>
</template>

<style module>
.header {
  --nav-ink: light-dark(#334155, var(--abs-text));
  --action-gap: 32px;
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: var(--action-gap);
  min-height: 88px;
  padding-inline: max(4.4444%, (100% - 1312px) / 2);
  background: var(--abs-surface);
  color: var(--abs-text);
  font-size: .875rem;
}
/* BrandMark garde ses tailles communes (SPEC-91). Un long suffixe
   peut se tronquer avant de pousser le profil hors de l'écran. */
.brand {
  --brand-accent: light-dark(var(--abs-teal-strong), var(--abs-accent));
  display: inline-flex;
  flex: 0 0 238px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.brand [data-brand-title] { max-width: 100%; }
.nav, .headerActions { display: flex; align-items: center; }
.nav { flex: 1 0 auto; gap: 30px; }
.nav a {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  font-weight: 500;
  color: var(--nav-ink);
  text-decoration: none;
}
.nav a:hover { color: var(--abs-accent-soft); text-decoration: underline; text-underline-offset: .22em; }
.nav .signIn {
  margin-inline-start: auto;
  padding-inline: 20px;
  border: 1px solid light-dark(#cbd5e1, var(--abs-muted));
  border-radius: var(--abs-radius-sm);
  color: var(--abs-text);
  font-weight: 600;
}
.nav .signIn:hover { background: var(--abs-surface-2); text-decoration: none; }
.headerActions { gap: var(--action-gap); min-width: 0; justify-content: flex-end; }
.header [data-theme-toggle] {
  --surface: light-dark(#f3f8f6, var(--abs-surface-2));
  --line: light-dark(#d3e2df, var(--abs-line));
  --muted: var(--nav-ink);
  --cta: light-dark(#006b64, var(--abs-teal));
  --on-cta: light-dark(white, var(--abs-slate));
  --mint: var(--abs-accent-bg);
}
.menuButton, .mobileTheme { display: none; }
.navCta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding-inline: 20px;
  border-block: 1px solid transparent;
  background-color: var(--abs-accent);
  background-clip: padding-box;
  color: light-dark(white, var(--abs-slate));
  border-radius: var(--abs-radius-sm);
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
}
.navCta:hover { background-color: var(--abs-accent-soft); }
.navCta i { font-size: .75rem; }
.userChip {
  display: inline-flex;
  align-items: stretch;
  border: 1px solid var(--abs-line);
  border-radius: 999px;
  overflow: hidden;
  background: var(--abs-surface);
  min-width: 0;
  max-width: min(100%, 280px);
}
.userName {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  padding: 8px 10px 8px 16px;
  min-height: 44px;
  color: var(--abs-accent-soft);
  font-weight: 650;
  text-decoration: none;
}
.userNameText { display: block; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.userName:hover { text-decoration: underline; }
.header .userName:focus-visible, .header .logout:focus-visible { outline: 2px solid var(--abs-accent); outline-offset: -2px; }
.logout {
  flex: none;
  display: inline-grid;
  place-items: center;
  border-inline-start: 1px solid var(--abs-line);
  min-width: 44px;
  min-height: 44px;
}
.logout:hover { background: var(--abs-accent-bg); }
@media (max-width: 1279px) {
  .header { --action-gap: 18px; padding-inline: 3%; }
  .brand { flex-basis: 185px; }
  .nav { gap: 18px; }
}
@media (max-width: 1100px) {
  .header { --action-gap: 12px; }
  .nav { gap: 12px; }
  .navCta { display: none; }
}
@media (max-width: 800px) {
  .header { --action-gap: 6px; min-height: 108px; padding: 0 10px 30px 20px; }
  /* Laisser au moins 100 px au profil, 44 px au menu et deux espaces. */
  .brand { flex: none; max-width: calc(100% - 156px); }
  .headerActions { flex: 1 1 auto; }
  .headerActions .desktopTheme { display: none; }
  .menuButton { display: inline-grid; flex: none; place-items: center; width: 44px; min-height: 44px; }
  .menuButton:hover, .menuButton[aria-expanded="true"] { background: var(--abs-surface-2); border-radius: var(--abs-radius-sm); }
  .nav {
    display: none;
    position: absolute;
    inset: 78px 12px auto;
    gap: 0;
    padding: 8px 16px;
    background: var(--abs-surface);
    border: 1px solid var(--abs-line);
    border-radius: var(--abs-radius-sm);
    box-shadow: var(--abs-shadow);
    max-height: calc(100dvh - 90px);
    overflow: auto;
  }
  .nav[data-open="true"] { display: grid; }
  .nav .signIn { margin: 0; padding: 0; border: 0; border-radius: 0; }
  .nav .mobileTheme { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-block: 10px 2px; border-top: 1px solid var(--line); font-weight: 550; }
}
@media (max-width: 360px) {
  .userName { padding-inline: 8px 4px; }
}
@media (forced-colors: active) {
  .navCta, .menuButton { border: 1px solid ButtonText; }
}
</style>
