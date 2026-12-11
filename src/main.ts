import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { finishAppLoading, showAppLoadingError } from './services/appLoading'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './styles/global.css'

async function bootstrap(): Promise<void> {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/'
  const pathname = window.location.pathname
  try {
    if (pathname === base + 'docs' || pathname.startsWith(base + 'docs/')) {
      // Keep the editor's initial bundle free of Markdown and documentation parsers.
      const { default: DocsPage } = await import('./components/DocsPage.vue')
      createApp(DocsPage).mount('#app')
    } else if (pathname === base + 'editor' || pathname.startsWith(base + 'editor/')) {
      createApp(App).use(createPinia()).mount('#app')
    } else {
      // The landing page is the homepage: root (with or without trailing
      // slash) and any unknown path fall back to it. The editor bundle stays
      // lazy-loaded away from the first paint, like the documentation.
      const { default: LandingPage } = await import('./components/LandingPage.vue')
      createApp(LandingPage).mount('#app')
    }
    await finishAppLoading()
  } catch (error) {
    console.error('Application initialization failed:', error)
    showAppLoadingError()
  }
}

void bootstrap()
