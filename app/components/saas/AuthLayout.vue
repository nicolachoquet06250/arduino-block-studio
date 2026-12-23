<script setup lang="ts">
import { usePublicTheme } from '~/composables/usePublicTheme'

defineProps<{ title: string, subtitle: string, registration?: boolean }>()
const { theme, setTheme } = usePublicTheme()
</script>

<template>
  <main class="figmaPublic" :class="$style.page" :data-theme="theme">
    <div :class="$style.panel">
      <header>
        <NuxtLink to="/" aria-label="ArduinoBlock Studio — Accueil"><BrandMark public-design /></NuxtLink>
        <LandingThemeToggle public-design :model-value="theme" @update:model-value="setTheme" />
      </header>
      <section :class="[$style.content, registration && $style.registration]">
        <h1>{{ title }}</h1>
        <p>{{ subtitle }}</p>
        <slot />
      </section>
      <NuxtLink to="/" :class="$style.back">← &nbsp; Retour à l’accueil</NuxtLink>
    </div>
    <AuthWorkshop />
  </main>
</template>

<style module>
.page:global(.figmaPublic) {
  --bg: light-dark(#fff, #0a0f1e);
  --fg: light-dark(#0f172a, #f8fafc);
  --muted: light-dark(#52637a, #afbed1);
  --link: light-dark(#00787c, #5eead4);
  --brand-accent: light-dark(#00979d, #14b8a6);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-height: 100svh;
}
.panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px clamp(24px, 3.61vw, 52px) 42px;
}
.panel header { display: flex; align-items: center; justify-content: space-between; width: 100%; }
.panel a { color: inherit; text-decoration: none; }
.panel a:hover { text-decoration: underline; }
.panel .back { font: 500 14px/22px 'Inter Variable', sans-serif; color: var(--muted); }
.content { width: min(420px, 100%); margin: auto; padding: 34px 0 70px; }
.registration { padding-bottom: 46px; }
.content h1 { overflow-wrap: anywhere; font-size: 42px; font-weight: 800; letter-spacing: -1.45px; line-height: 54px; }
.content p { color: var(--muted); font-size: 17px; line-height: 24px; margin-top: 9px; }
.content form { margin-top: 37px; display: grid; gap: 22px; }
.content form > div { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 8px; }
.content label { font-size: 15px; font-weight: 600; line-height: 22px; }
.content small { color: var(--muted); font-size: 14px; line-height: 20px; }
.content a { color: var(--link); font-weight: 600; }
.content form a { font-size: 14px; }
.content input, .content button {
  grid-column: 1 / -1;
  width: 100%;
  min-width: 0;
  height: 54px;
  padding: 0 15px;
  border-radius: 10px;
}
.content input {
  border: 1px solid light-dark(#c6d1de, #39495f);
  background: light-dark(#fff, #111d30);
}
.content input::placeholder { color: light-dark(#64748b, #a2b3c9); opacity: 1; }
.content input + small { grid-column: 1 / -1; margin-top: 2px; max-width: 300px; }
.registration form { gap: 12px; }
.registration form > div + div { margin-top: 10px; }
.content button {
  margin-top: 6px;
  font-weight: 700;
  background: light-dark(#007c80, #2dd4bf);
  color: light-dark(white, #052a30);
}
.registration button { margin-top: 0; }
.content button:hover { filter: brightness(.93); }
.content button:disabled { opacity: .7; cursor: wait; }
.content form + p { text-align: center; margin-top: 24px; font-size: 15px; }
.content [role="alert"] { margin: 0; color: light-dark(#b91c1c, #fca5a5); font-size: 15px; overflow-wrap: anywhere; }
@media (max-width: 959px) {
  .page:global(.figmaPublic) { grid-template-columns: minmax(0, 1fr); }
  .panel { padding: 24px 24px 34px; }
  .content { padding: 32px 0 142px; }
  .registration { padding-bottom: 88px; }
  .content h1 { font-size: 34px; line-height: 44px; }
  .content p { margin-top: 8px; font-size: 15px; }
  .content form { margin-top: 30px; }
  .content:not(.registration) form { gap: 18px; }
  .registration form > div + div { margin-top: 6px; }
}
@media (max-height: 760px) {
  .content { padding-block: 28px; }
}
@media (max-width: 365px) {
  .panel { padding-inline: 16px; }
  .content form a { font-size: 13px; }
}
</style>
