<script setup lang="ts">
// Page légale éditable (SPEC-84) : contenu publié par le propriétaire
// depuis l'administration, repli sur le brouillon initial si l'API est
// indisponible (jamais de page cassée).
import { legalPageDefault } from '#shared/saas/legalPages'
const fallback = legalPageDefault('mentions-legales')!
const { data } = await useFetch<any>('/api/legal/mentions-legales').catch(() => ({ data: ref(null) }))
const page = computed(() => data.value?.page ?? { title: fallback.title, subtitle: fallback.subtitle, markdown: fallback.markdown })
useSeoMeta({ title: 'Mentions légales — ArduinoBlock Studio', description: 'Mentions légales d’ArduinoBlock Studio.' })
</script>
<template>
  <LegalPage :title="page.title" :subtitle="page.subtitle" :markdown="page.markdown" :version="page.version" :published-at="page.publishedAt" />
</template>
