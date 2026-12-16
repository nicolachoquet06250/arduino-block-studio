import { fileURLToPath } from 'node:url'

// Lot 1 SaaS : squelette Nuxt 4 sur la branche feat/saas-nuxt4.
// Le code produit existant reste dans src/ (éditeur, landing, documentation)
// et est monté par les pages app/ ; les lots suivants porteront
// progressivement les composants dans app/. Voir docs/adr/0024.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-16',
  devtools: { enabled: false },
  css: [
    '@fortawesome/fontawesome-free/css/all.min.css',
    fileURLToPath(new URL('./src/styles/global.css', import.meta.url)),
  ],
  alias: {
    // Les imports existants de src/ utilisent @/ pour désigner src/.
    '@': fileURLToPath(new URL('./src', import.meta.url)),
  },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      title: 'ArduinoBlock Studio — Vos idées prennent vie sur Arduino',
      meta: [
        {
          name: 'description',
          content: 'Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.',
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Arduino Block Studio' },
        { property: 'og:locale', content: 'fr_FR' },
        { property: 'og:title', content: 'ArduinoBlock Studio — Programmez un Arduino sans écrire une ligne de code' },
        { property: 'og:description', content: 'Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.' },
        { property: 'og:image', content: '/icons/icon-512.png' },
        { name: 'twitter:card', content: 'summary' },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },
  routeRules: {
    // Alias historiques du site en ligne vers les routes canoniques du code.
    '/app': { redirect: '/editor/' },
    '/doc': { redirect: '/docs/' },
    '/doc/**': { redirect: '/docs/**' },
  },
  runtimeConfig: {
    // Secrets futurs (lots Cognito/Stripe/Abby) : noms seulement, aucune
    // valeur dans le dépôt. Voir docs/specifications/78.
    cognitoUserPoolId: '',
    cognitoClientId: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    abbyApiKey: '',
    databaseUrl: '',
    public: {
      appOrigin: '',
      cognitoRegion: 'eu-west-3',
    },
  },
  vite: {
    define: {
      // Le code existant construit ses URL d'assets avec BASE_URL ;
      // en Nuxt la base est la racine du domaine Alwaysdata.
      'import.meta.env.BASE_URL': '"/"',
    },
  },
  typescript: {
    strict: true,
  },
})
