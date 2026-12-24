import { createPinia } from 'pinia'

// Pinia 3 (setup stores de app/stores) branché manuellement :
// @pinia/nuxt 1.x exige Pinia 4, migration hors périmètre.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createPinia())
})
