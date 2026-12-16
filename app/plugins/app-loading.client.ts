import { finishAppLoading } from '~/services/appLoading'

// Masque le splash SPA (app/spa-loading-template.html) une fois l'app
// montée, comme le faisait l'ancien bootstrap Vite (src/main.ts).
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook('app:mounted', () => {
    void finishAppLoading()
  })
})
