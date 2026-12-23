<script setup lang="ts">
import { useSeoMeta } from '#imports'
import { usePublicTheme } from '~/composables/usePublicTheme'

const { theme, setTheme } = usePublicTheme()
useSeoMeta({
  title: 'Abonnements — ArduinoBlock Studio',
  description: 'Découverte gratuit, Maker et Classe & Pro en abonnement mensuel ou annuel, prix TTC : projets cloud synchronisés, historique, partage et espaces classe.',
})
</script>

<template>
  <div class="figmaPublic marketing" :data-theme="theme">
    <LandingHeader public-design :theme="theme" features-href="/#fonctionnalites" @update:theme="setTheme" />
    <main>
      <PricingSection exclusive-faq />
    </main>
    <LandingFooter public-design />
  </div>
</template>
