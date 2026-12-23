<script setup lang="ts">
import AppFooter from '../AppFooter.vue'
// Même footer que l'éditeur, lien Documentation en plus. Le suffixe
// du titre (SPEC-91) est transmis quand la page le connaît déjà
// (dashboard SSR) ; sinon AppFooter lit la session du compte.
withDefaults(defineProps<{ publicDesign?: boolean, titleSuffix?: string | null }>(), { titleSuffix: undefined })
</script>

<template>
  <AppFooter documentation :public-design="publicDesign" :title-suffix="titleSuffix" />
</template>
