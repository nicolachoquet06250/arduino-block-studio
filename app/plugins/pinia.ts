import { createPinia } from 'pinia'

// Pinia 3 (setup stores existants de src/stores) branché manuellement :
// @pinia/nuxt 1.x exige Pinia 4, migration hors périmètre du lot 1.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createPinia())
})
