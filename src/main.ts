import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './styles/global.css'

const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/'
const pathname = window.location.pathname
if (pathname === base + 'docs' || pathname.startsWith(base + 'docs/')) {
  // Keep the editor's initial bundle free of all Markdown documents and screenshots.
  void import('./components/DocsPage.vue').then(({ default: DocsPage }) => {
    createApp(DocsPage).mount('#app')
  })
} else {
  createApp(App).use(createPinia()).mount('#app')
}
