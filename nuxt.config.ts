// ArduinoBlock Studio — Nuxt 4 full-stack (branche feat/saas-nuxt4).
// Structure idiomatique : app/ (pages, composants, stores, composables,
// services client, assets), shared/ (types et données partagés
// client/serveur), server/ (API Nitro). Voir docs/adr/0024.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-16',
  devtools: { enabled: false },
  css: [
    '@fortawesome/fontawesome-free/css/all.min.css',
    '~/assets/css/global.css',
    '~/assets/css/redesign.css',
  ],
  // Auto-import des composants sans préfixe de dossier
  // (app/components/landing/LandingHeader.vue -> <LandingHeader />).
  components: [{ path: '~/components', pathPrefix: false }],
  // Auto-import des stores Pinia (app/stores) en plus des composables.
  imports: { dirs: ['stores'] },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      title: 'ArduinoBlock Studio — Vos idées prennent vie sur Arduino',
      meta: [
        { name: 'description', content: 'Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.' },
        { name: 'theme-color', content: '#020617' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Arduino Block Studio' },
        { property: 'og:locale', content: 'fr_FR' },
        { property: 'og:title', content: 'ArduinoBlock Studio — Programmez un Arduino sans écrire une ligne de code' },
        { property: 'og:description', content: 'Assemblez des blocs, testez dans le simulateur et programmez votre carte Arduino.' },
        { property: 'og:image', content: '/icons/icon-512.png' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/icons/icon-32.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
      ],
    },
  },
  routeRules: {
    // Alias historiques du site en ligne vers les routes canoniques.
    '/app': { redirect: '/editor/' },
    '/doc': { redirect: '/docs/' },
    '/doc/**': { redirect: '/docs/**' },
    // Éditeur (WASM, Web Serial, localStorage) et documentation
    // (catalogue Markdown navigateur) : rendu client-only, splash SPA.
    '/editor/**': { ssr: false },
    '/docs/**': { ssr: false },
    // Fenêtre séparée du canal vocal (WebRTC, micro) : client-only.
    '/vocal/**': { ssr: false },
  },
  runtimeConfig: {
    // TOUT par variables d'environnement (NUXT_*), aucune valeur dans le
    // dépôt. Voir docs/technique/variables-environnement-saas.md.
    cognitoRegion: 'eu-west-3',
    cognitoUserPoolId: '',
    cognitoClientId: '',
    cognitoClientSecret: '',
    awsAccessKeyId: '',
    awsSecretAccessKey: '',
    databaseUrl: '',
    saasOwnerEmail: '',
    authDevMode: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    abbyApiKey: '',
    stripePriceMakerMonthly: '',
    stripePriceMakerYearly: '',
    stripePriceClasseMonthly: '',
    stripePriceClasseYearly: '',
    stripeTrialDays: '',
    abbyVatCode: '',
    abbyBaseUrl: '',
    // Gemini (SPEC-85) : clé serveur uniquement, jamais dans public.
    geminiApiKey: '',
    // Canal vocal (SPEC-82) : STUN par défaut côté code, TURN à héberger
    // par Nicolas si relais complet voulu (ADR-0039). Jamais de valeur ici.
    voiceStunUrls: '',
    voiceTurnUrls: '',
    voiceTurnUsername: '',
    voiceTurnCredential: '',
    public: {
      appOrigin: '',
      cognitoRegion: 'eu-west-3',
    },
  },
  typescript: { strict: true },
})
