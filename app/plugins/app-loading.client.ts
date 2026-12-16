import { finishAppLoading } from '~/services/appLoading'

// Le splash SPA (app/spa-loading-template.html) est servi à l'intérieur de
// la racine #__nuxt des routes client-only (éditeur, docs) : sans
// déplacement, le montage de Vue vide cette racine et supprime le splash
// avant la durée minimale de 1 000 ms (finishAppLoading). On le déplace
// donc sous <body> dès l'exécution du plugin, avant le montage, puis on le
// masque une fois l'app montée, comme l'ancien bootstrap Vite.
export default defineNuxtPlugin((nuxtApp) => {
  const splash = document.getElementById('app-loading')
  if (splash && splash.parentElement !== document.body) {
    document.body.append(splash)
  }
  nuxtApp.hook('app:mounted', () => {
    void finishAppLoading()
  })
})
