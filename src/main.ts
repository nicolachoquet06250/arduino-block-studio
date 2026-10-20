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
    if (pathname === base + 'vr' || pathname.startsWith(base + 'vr/')) {
      const { default: ImmersiveStudio } = await import('./components/ImmersiveStudio.vue')
      createApp(ImmersiveStudio).use(createPinia()).mount('#app')
    } else if (pathname === base + 'docs' || pathname.startsWith(base + 'docs/')) {
      // Keep the editor's initial bundle free of Markdown and documentation parsers.
      const { default: DocsPage } = await import('./components/DocsPage.vue')
      createApp(DocsPage).mount('#app')
    } else {
      createApp(App).use(createPinia()).mount('#app')
    }
    await finishAppLoading()
  } catch (error) {
    console.error('Application initialization failed:', error)
    showAppLoadingError()
  }
}

void bootstrap()
