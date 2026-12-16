<script setup lang="ts">
// Coquille des espaces connectés (dashboard client / super admin), thème
// produit : fond nuit bleuté, cartes teal très foncé, accent menthe.
defineProps<{ title: string, subtitle?: string, admin?: boolean, userLabel?: string }>()
async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
  await navigateTo('/connexion')
}
</script>

<template>
  <div :class="$style.page">
    <div v-if="admin" :class="$style.adminBanner">SUPER ADMIN — accès restreint · Toute action est journalisée</div>
    <header :class="$style.header">
      <a :class="$style.brand" href="/">
        <img src="/brand/pictogramme.webp" alt="" width="42" height="42" />
        <span>Arduino<span :class="$style.accent">Block</span> Studio</span>
      </a>
      <nav :class="$style.topNav">
        <a href="/editor/">Éditeur</a>
        <a href="/docs/">Documentation</a>
        <a v-if="!admin" href="/dashboard">Mon espace</a>
        <span v-if="userLabel" :class="$style.user">{{ userLabel }}</span>
        <button type="button" :class="$style.logout" @click="logout">Se déconnecter</button>
      </nav>
    </header>
    <main :class="$style.main">
      <h1>{{ title }}</h1>
      <p v-if="subtitle" :class="$style.subtitle">{{ subtitle }}</p>
      <slot />
    </main>
  </div>
</template>

<style module>
.page { min-height: 100svh; background: #04121a; color: #e6f4f1; font-family: Inter, system-ui, sans-serif; }
.adminBanner { background: #92400e; color: #fff7ed; text-align: center; padding: 8px 16px; font-weight: 700; font-size: .85rem; letter-spacing: .04em; }
.header { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; padding: 16px clamp(16px, 4vw, 56px); border-bottom: 1px solid #123c3a; }
.brand { display: inline-flex; gap: 10px; align-items: center; color: #e6f4f1; text-decoration: none; font-weight: 800; font-size: 1.1rem; }
.accent { color: #2dd4bf; }
.topNav { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
.topNav a { color: #c9e8e2; text-decoration: none; font-weight: 550; }
.topNav a:hover { text-decoration: underline; }
.user { color: #5eead4; font-weight: 650; }
.logout { border: 1px solid #1d5a55; color: #e6f4f1; border-radius: 8px; padding: 8px 14px; min-height: 40px; }
.logout:hover { background: #0a2e33; }
.main { width: min(100% - 32px, 1180px); margin: 0 auto; padding: 32px 0 64px; }
.main h1 { font-size: clamp(1.7rem, 3.5vw, 2.5rem); letter-spacing: -.03em; }
.subtitle { color: #9fc6bf; margin-top: 6px; }
</style>
