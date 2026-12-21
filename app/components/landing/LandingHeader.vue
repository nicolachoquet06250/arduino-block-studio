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
<header :class="[$style.shell, $style.header]" @keydown.esc="closeMenu">
  <NuxtLink :class="$style.brand" to="/" aria-label="ArduinoBlock Studio — Accueil">
    <BrandMark />
  </NuxtLink>
  <nav id="landing-navigation" :class="$style.nav" :data-open="menuOpen" aria-label="Navigation principale">
    <a :href="featuresHref" @click="menuOpen = false">Fonctionnalités</a>
    <NuxtLink to="/abonnements">Tarifs</NuxtLink>
    <NuxtLink to="/docs/">Documentation</NuxtLink>
    <!-- Connecté : pas de lien « Mon espace », la vignette pseudo y mène
         déjà (demande Nicolas 2026-12-18). -->
    <NuxtLink v-if="!connected" to="/connexion">Se connecter</NuxtLink>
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
    <NuxtLink v-else :class="[$style.button, $style.navCta]" to="/connexion">Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
    <button ref="menuButton" type="button" :class="$style.menuButton" :aria-expanded="menuOpen" aria-controls="landing-navigation"
      :aria-label="menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'" @click="menuOpen = !menuOpen">
      <i class="fa-solid" :class="menuOpen ? 'fa-xmark' : 'fa-bars'" aria-hidden="true" />
    </button>
  </div>
</header>
</template>

<style module>
.shell { width: min(100% - clamp(32px, 8vw, 128px), 1360px); margin-inline: auto; }
.header { min-height: 86px; display: flex; gap: clamp(16px, 3vw, 40px); align-items: center; border-bottom: 1px solid var(--line); position: relative; }
/* Marque unique BrandMark (SPEC-91) : tailles logo/titre définies
   dans BrandMark.vue, identiques sur toutes les pages. */
/* Marque non compressible (le titre avec suffixe reste entier) :
   c'est la vignette profil qui absorbe le manque de place en
   ellipsis. Sous 360 px, la marque peut rétrécir pour ne jamais
   déborder horizontalement. */
.brand { display: inline-flex; flex: none; min-width: 0; align-items: center; color: var(--fg); text-decoration: none; --brand-accent: var(--accent); }
.accent, .link { color: var(--accent); }
.nav, .headerActions, .actions { display: flex; gap: 20px; align-items: center; }
/* min-width: 0 : les actions (vignette comprise) peuvent rétrécir sous
   leur contenu, condition pour que le pseudo passe en ellipsis au lieu
   de pousser l'en-tête hors de l'écran (demande Nicolas 2026-12-20). */
.headerActions { margin-inline-start: auto; gap: 12px; flex: 1 1 auto; min-width: 0; justify-content: flex-end; }
/* Ligne thème du menu burger : mobile uniquement (voir media ≤ 800 px),
   plate (séparateur, pas de carte imbriquée dans le panneau du menu). */
.mobileTheme { display: none; }
.nav a, .footer a { color: var(--fg); text-decoration: none; font-weight: 550; }
.nav a:hover, .footer a:hover { text-decoration: underline; }
.menuButton { display: none; }
.button { display: inline-flex; min-height: 44px; max-inline-size: min(100%, 196px); align-items: center; justify-content: center; gap: 8px; padding: 6px 8px; border-radius: 8px; font-size: .875rem; background: var(--cta); color: var(--on-cta); font-weight: 700; text-decoration: none; text-align: center; }
.button:hover { filter: brightness(.92); }
/* Vignette profil/déconnexion : mêmes couleurs et géométrie que SaasShell
   (dashboard/admin), demande Nicolas 2026-12-17. Largeur adaptative
   (2026-12-20) : elle prend la place disponible dans l'en-tête sans
   jamais la dépasser (max-width: 100 % de son conteneur flex, plafond
   desktop 280 px inchangé) ; le pseudo, en ellipsis à l'intérieur,
   absorbe le manque de place. min-width: 0 partout dans la chaîne flex
   est ce qui autorise le rétrécissement sous la taille du contenu. */
.userChip { display: inline-flex; align-items: stretch; border: 1px solid #1d5a55; border-radius: 999px; overflow: hidden; background: #0a2e33; flex: 0 1 auto; min-width: 0; max-width: min(100%, 280px); }
.userName { display: inline-flex; align-items: center; flex: 1 1 auto; min-width: 0; padding: 8px 6px 8px 16px; min-height: 40px; color: var(--abs-accent-soft); font-weight: 650; text-decoration: none; }
.userNameText { display: block; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.userName:hover { text-decoration: underline; }
.userName:focus-visible, .logout:focus-visible { outline: 2px solid #2dd4bf; outline-offset: -2px; }
.logout { display: inline-flex; align-items: center; justify-content: center; border: none; border-left: 1px solid #1d5a55; background: transparent; color: var(--abs-text); padding: 8px 12px; min-height: 40px; min-width: 44px; cursor: pointer; flex: none; }
.logout:hover { background: #123f45; }
@media (max-width: 1100px) { .nav { gap: 12px; font-size: .875rem; } .header { gap: 16px; } .navCta { display: none; } }
@media (max-width: 800px) { .shell { width: calc(100% - 32px); } .header { min-height: 64px; gap: 8px; } .navCta { display: none; } .menuButton { display: inline-grid; flex: none; place-items: center; width: 44px; min-height: 44px; border: 1px solid var(--line); border-radius: 8px; } .headerActions { gap: 6px; }  .nav { display: none; position: absolute; z-index: 3; inset: 100% 0 auto; padding: 12px 16px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; } .nav[data-open="true"] { display: grid; } .nav a { display: flex; min-height: 44px; align-items: center; }
  /* Toggle de thème : hors de l'en-tête, dans le menu burger ouvert. */
  .headerActions .desktopTheme { display: none; }
  .nav .mobileTheme { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--line); font-weight: 550; }
}
@media (max-width: 360px) { .brand { flex: 0 1 auto; } .headerActions { gap: 4px; } }
@media (forced-colors: active) { .button, .menuButton { border: 1px solid ButtonText; } }
</style>
