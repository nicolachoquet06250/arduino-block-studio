<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useSeoMeta } from '#imports'
import { docsEntries, docsHomeHref, findDocsPage, makeDocsTree } from '~/services/docsCatalog'
import { renderDocsMarkdown } from '~/services/docsMarkdown'
import { LOCAL_AI_CHANGE_EVENT, readLocalAiEnabled, resolveAiEngine, type LocalAiState } from '#shared/saas/localAiSearch'
import { checkLocalAiState, searchWithLocalAi, selectLocalAiCandidates, type LocalAiCandidate } from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'
import { clearBrandTitleSuffix, useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
import { brandFooterTitle } from '#shared/saas/titleSuffix'

const docsTitleSuffix = useBrandTitleSuffix()
const article = ref<HTMLElement | null>(null)
const enhancementController = new AbortController()
onMounted(() => {
  if (!article.value) return
  // Heavy parsers are loaded only if this is a documentation page.
  void import('~/services/docsCodeEnhancements').then(({ enhanceDocsCode }) => {
    if (!enhancementController.signal.aborted && article.value) {
      return enhanceDocsCode(article.value, enhancementController.signal)
    }
  }).catch(error => {
    // Failed optional rendering never prevents reading the original Markdown code.
    console.error('Documentation code enhancement failed:', error)
  })
})
onUnmounted(() => enhancementController.abort())

const route = useRoute()
const slug = Array.isArray(route.params.slug) ? route.params.slug.join('/') : (route.params.slug ?? '')
const page = findDocsPage('/docs/' + (slug ? slug + '/' : ''))
useSeoMeta({ title: page ? page.title + ' — Documentation ArduinoBlock Studio' : 'Documentation — ArduinoBlock Studio', ogTitle: page?.title, ogImage: '/icons/icon-512.png' })
const html = page ? renderDocsMarkdown(page) : ''
const activeRoute = page?.route ?? ''
const isBlockRoute = (route: string) => route === 'blocks' || route.startsWith('blocks/')
const tabs = [
  { id: 'documentation', label: 'Documentation', searchLabel: 'Rechercher dans la documentation', placeholder: 'Rechercher une page…' },
  { id: 'blocks', label: 'Blocs', searchLabel: 'Rechercher dans les blocs', placeholder: 'Rechercher un bloc…' },
] as const
const sections = tabs.map(tab => {
  const entries = docsEntries.filter(entry => isBlockRoute(entry.route) === (tab.id === 'blocks'))
  const tree = makeDocsTree(entries)
  const query = ref('')
  const matches = computed(() => {
    const tokens = normalizeSearch(query.value).trim().split(/\s+/).filter(Boolean)
    if (!tokens.length) return []
    return entries.filter(entry => {
      const text = normalizeSearch(entry.title + ' ' + entry.sourcePath)
      return tokens.every(token => text.includes(token))
    }).slice(0, 100)
  })
  return { ...tab, entries, tree: tab.id === 'blocks' ? tree.folders[0] ?? tree : tree, query, matches }
})
const activeTab = ref<(typeof tabs)[number]['id']>(isBlockRoute(activeRoute) ? 'blocks' : 'documentation')
const sidebarOpen = ref(false)

// Recherche IA documentation (SPEC-83 + SPEC-85, règles Nicolas
// 2026-12-19) : uniquement si utilisateur CONNECTÉ et toggle activé
// dans les Préférences — sinon recherche classique seule, aucun
// bouton ni promesse IA, aucun appel Gemini. Connecté + activé : IA
// locale prioritaire si disponible ; Gemini serveur uniquement en
// repli si IA locale indisponible (question + extraits envoyés à
// notre serveur, streaming ; garde session aussi côté serveur).
// Réponse en texte brut, sources = pages réelles du catalogue.
const localAiEnabled = ref(false)
const localAiState = ref<LocalAiState>('checking')
const localAiLoading = ref(false)
const localAiError = ref('')
const localAiAnswer = ref('')
const localAiSources = ref<LocalAiCandidate[]>([])
const localAiFor = ref('')
const aiEngine = ref<'gemini' | 'local' | ''>('')
const aiEngineChoice = computed(() => resolveAiEngine(localAiEnabled.value, localAiState.value))
// Connecté ? Vérifié via la session serveur ; tant que ce n'est pas
// confirmé (ou si déconnecté), aucune UI IA dans la documentation.
const connected = ref(false)
const displayName = ref('')
const docsAiVisible = computed(() => connected.value && localAiEnabled.value)
async function refreshLocalAi() {
  localAiEnabled.value = readLocalAiEnabled(window.localStorage)
  localAiState.value = localAiEnabled.value ? await checkLocalAiState() : 'checking'
}
async function refreshConnected() {
  try {
    const response = await fetch('/api/auth/session')
    connected.value = response.ok
    displayName.value = response.ok
      ? ((await response.json().catch(() => null))?.user?.displayName ?? '')
      : ''
  } catch { connected.value = false; displayName.value = '' }
}
// Vignette profil / déconnexion du header (Nicolas 2026-12-19),
// identique aux autres pages (LandingHeader, SaasShell) : pseudo
// vers Mon profil, déconnexion en icône distincte, jamais l'email.
async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
  clearBrandTitleSuffix()
  window.location.assign('/connexion?deconnecte=1')
}
async function runGeminiSearch(section: (typeof sections)[number]) {
  const query = section.query.value.trim()
  if (!query || localAiLoading.value) return
  localAiLoading.value = true
  localAiError.value = ''
  localAiAnswer.value = ''
  localAiSources.value = []
  localAiFor.value = section.id + ':' + query
  aiEngine.value = 'gemini'
  try {
    const candidates = selectLocalAiCandidates(section.entries, query)
    if (!candidates.length) {
      localAiError.value = 'Aucun extrait du catalogue ne correspond à cette recherche : aucune réponse inventée.'
      return
    }
    const result = await searchWithGemini(section.id === 'blocks' ? 'blocks' : 'documentation',
      query, candidates, fragment => { localAiAnswer.value += fragment })
    if (result.engine === 'none') {
      localAiAnswer.value = ''
      localAiError.value = 'Aucun extrait du catalogue ne correspond à cette recherche : aucune réponse inventée.'
      return
    }
    localAiAnswer.value = result.answer
    // Sources revalidées contre le catalogue réel de cette section.
    localAiSources.value = result.sources.filter(source =>
      candidates.some(candidate => candidate.sourcePath === source.sourcePath))
  } catch (e) {
    localAiError.value = 'Recherche Gemini impossible : '
      + (e instanceof Error ? e.message : 'erreur du serveur.')
      + ' Les résultats par mots-clés ci-dessous restent utilisables.'
  } finally { localAiLoading.value = false }
}
async function runLocalAiSearch(section: (typeof sections)[number]) {
  const query = section.query.value.trim()
  if (!query || localAiLoading.value) return
  localAiLoading.value = true
  localAiError.value = ''
  localAiAnswer.value = ''
  localAiSources.value = []
  localAiFor.value = section.id + ':' + query
  aiEngine.value = 'local'
  try {
    const candidates = selectLocalAiCandidates(section.entries, query)
    const result = await searchWithLocalAi(query, candidates, undefined,
      section.id === 'blocks' ? 'blocks' : 'documentation')
    localAiAnswer.value = result.answer
    localAiSources.value = result.sources
  } catch (e) {
    localAiError.value = 'Recherche par IA locale impossible : '
      + (e instanceof Error ? e.message : 'erreur du navigateur.')
      + ' Les résultats par mots-clés ci-dessous restent utilisables.'
  } finally { localAiLoading.value = false }
}
onMounted(() => {
  void refreshConnected()
  void refreshLocalAi()
  window.addEventListener(LOCAL_AI_CHANGE_EVENT, refreshLocalAi)
  window.addEventListener('storage', refreshLocalAi)
})
onUnmounted(() => {
  window.removeEventListener(LOCAL_AI_CHANGE_EVENT, refreshLocalAi)
  window.removeEventListener('storage', refreshLocalAi)
})

function normalizeSearch(value: string) {
  return value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function switchTab(event: KeyboardEvent) {
  const [first, last] = tabs
  switch (event.key) {
    case 'Home': activeTab.value = first.id; break
    case 'End': activeTab.value = last.id; break
    case 'ArrowLeft':
    case 'ArrowRight':
      activeTab.value = activeTab.value === first.id ? last.id : first.id
      break
    default: return
  }
  event.preventDefault()
  const tabList = event.currentTarget as HTMLElement
  tabList.querySelector<HTMLButtonElement>('#docs-tab-' + activeTab.value)?.focus()
}

const breadcrumbs = computed(() => {
  if (!page) return []
  const parts = page.route.split('/').filter(Boolean)
  return parts.map((segment, index) => {
    const route = parts.slice(0, index + 1).join('/')
    const entry = docsEntries.find(item => item.route === route)
    return { label: entry?.title ?? segment.replace(/-/g, ' '), href: entry?.href ?? '' }
  })
})
</script>

<template>
  <div :class="$style.shell">
    <header :class="$style.header">
      <!-- Header documentation (Nicolas 2026-12-19) : à gauche le
           titre / logo pointe sur la home, plus l'éditeur ; à droite
           les deux boutons Documentation / Éditeur sont abandonnés
           au profit de la vignette profil / déconnexion comme les
           autres pages (connecté), Se connecter / Essayer
           gratuitement (déconnecté, comme la home). -->
      <NuxtLink to="/" :class="$style.brand" aria-label="Arduino Block Doc — Accueil" data-docs-brand>
        <BrandMark section="Doc" />
      </NuxtLink>
      <div :class="$style.headerRight">
        <span v-if="connected" :class="$style.userChip" data-docs-user-chip>
          <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil">{{ displayName.trim() || 'Mon profil' }}</NuxtLink>
          <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </span>
        <template v-else>
          <NuxtLink to="/connexion" :class="$style.loginLink" data-docs-login>Se connecter</NuxtLink>
          <NuxtLink to="/connexion" :class="$style.tryLink" data-docs-try>Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
        </template>
        <button type="button" :class="$style.menuToggle" aria-label="Afficher le sommaire"
          :aria-expanded="sidebarOpen" @click="sidebarOpen = !sidebarOpen">
          <i class="fa-solid fa-bars" aria-hidden="true" />
        </button>
      </div>
    </header>
    <div :class="$style.layout">
      <button v-if="sidebarOpen" type="button" :class="$style.backdrop"
        aria-label="Fermer le sommaire" @click="sidebarOpen = false" />
      <aside id="docs-navigation" :class="[$style.sidebar, sidebarOpen ? $style.sidebarOpen : '']" aria-label="Navigation de la documentation">
        <div :class="$style.sideHeader">
          <div :class="$style.sideHeading"><i class="fa-solid fa-book-open" aria-hidden="true" /><span>Sommaire</span></div>
        </div>
        <div role="tablist" aria-label="Sections du sommaire" :class="$style.tabs" @keydown="switchTab">
          <button v-for="tab in tabs" :id="'docs-tab-' + tab.id" :key="tab.id" type="button" role="tab"
            :aria-selected="activeTab === tab.id" :aria-controls="'docs-panel-' + tab.id"
            :tabindex="activeTab === tab.id ? 0 : -1" @click="activeTab = tab.id">
            {{ tab.label }}
          </button>
        </div>
        <div v-for="section in sections" v-show="activeTab === section.id" :id="'docs-panel-' + section.id"
          :key="section.id" role="tabpanel" :aria-labelledby="'docs-tab-' + section.id" :class="$style.panel">
          <label :class="$style.searchField">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input v-model="section.query.value" type="search" autocomplete="off"
              :aria-label="section.searchLabel" :placeholder="section.placeholder" />
            <button v-if="section.query.value" type="button" aria-label="Effacer la recherche" @click="section.query.value = ''">
              <i class="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </label>
          <div v-if="docsAiVisible && section.query.value.trim()" :class="$style.localAi" data-local-ai-search>
            <button v-if="aiEngineChoice === 'local'" type="button" :class="$style.localAiButton"
              :disabled="localAiLoading" data-local-ai-run @click="runLocalAiSearch(section)">
              <i class="fa-solid fa-laptop" aria-hidden="true" />
              {{ localAiLoading ? 'Recherche par IA locale en cours…' : 'Rechercher avec l’IA locale' }}
            </button>
            <button v-else-if="aiEngineChoice === 'gemini'" type="button" :class="$style.localAiButton"
              :disabled="localAiLoading" data-gemini-run @click="runGeminiSearch(section)">
              <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
              {{ localAiLoading ? 'Gemini répond…' : 'Rechercher avec Gemini (repli)' }}
            </button>
            <p :class="$style.localAiNote" data-ai-engine-note>
              <template v-if="aiEngineChoice === 'checking'">Vérification de la disponibilité de l’IA locale…</template>
              <template v-else-if="aiEngineChoice === 'local'">IA locale disponible : elle répond en priorité, entièrement dans votre navigateur.</template>
              <template v-else>IA locale indisponible : Gemini prend le relais (toggle activé), question et extraits pertinents envoyés à notre serveur, puis à Google Gemini.</template>
            </p>
            <div v-if="localAiFor === section.id + ':' + section.query.value.trim() && (localAiAnswer || localAiError)"
              :class="$style.localAiResult" data-local-ai-result tabindex="0" role="region"
              aria-label="Résultat de la recherche IA">
              <p :class="$style.localAiCaption">{{ aiEngine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible)' : 'Réponse de l’IA locale (Gemini Nano, dans votre navigateur)' }}</p>
              <p v-if="localAiAnswer" :class="$style.localAiAnswer">{{ localAiAnswer }}</p>
              <p v-if="localAiError" :class="$style.localAiError" role="alert">{{ localAiError }}</p>
              <template v-if="localAiSources.length">
                <p :class="$style.localAiCaption">Sources du catalogue utilisées</p>
                <NuxtLink v-for="source in localAiSources" :key="source.sourcePath" :to="source.href"
                  :class="$style.searchResult">
                  <i class="fa-solid fa-file-lines" aria-hidden="true" />
                  <span>{{ source.title }}<small>{{ source.sourcePath.slice(5) }}</small></span>
                </NuxtLink>
              </template>
            </div>
          </div>
          <nav :aria-label="section.id === 'blocks' ? 'Fiches des blocs' : 'Pages de documentation'" :class="$style.navigation">
            <template v-if="section.query.value.trim()">
              <div :class="$style.resultCaption">Résultats de recherche ({{ section.matches.value.length }})</div>
              <NuxtLink v-for="result in section.matches.value" :key="result.sourcePath" :to="result.href"
                :class="[$style.searchResult, result.route === activeRoute ? $style.resultActive : '']"
                :aria-current="result.route === activeRoute ? 'page' : undefined">
                <i class="fa-solid fa-file-lines" aria-hidden="true" />
                <span>{{ result.title }}<small>{{ result.sourcePath.slice(5) }}</small></span>
              </NuxtLink>
              <p v-if="!section.matches.value.length" role="status" :class="$style.noResults">Aucun document trouvé.</p>
            </template>
            <DocsNavTree v-else :folder="section.tree" :active-route="activeRoute" />
          </nav>
        </div>
      </aside>

      <main :class="$style.main" id="docs-main">
        <div :class="$style.articleArea">
          <div v-if="page" :class="$style.content">
            <nav :class="$style.breadcrumb" aria-label="Fil d’Ariane">
              <NuxtLink :to="docsHomeHref"><i class="fa-solid fa-house" aria-hidden="true" /> Documentation</NuxtLink>
              <template v-for="(crumb, index) in breadcrumbs" :key="index">
                <i class="fa-solid fa-chevron-right" aria-hidden="true" />
                <NuxtLink v-if="crumb.href && index < breadcrumbs.length - 1" :to="crumb.href">{{ crumb.label }}</NuxtLink>
                <span v-else>{{ crumb.label }}</span>
              </template>
            </nav>
            <div :class="$style.documentMeta">
              <span><i class="fa-solid fa-file-lines" aria-hidden="true" /> DOCUMENTATION</span>
              <span>{{ page.sourcePath }}</span>
            </div>
            <article ref="article" :class="$style.markdown" data-docs-markdown v-html="html"></article>
            <footer :class="$style.docFooter">
              <span>{{ brandFooterTitle(docsTitleSuffix) }} · Documentation du projet</span>
              <a :href="'https://github.com/nicolachoquet06250/arduino-block-studio/blob/main/' + page.sourcePath"
                target="_blank" rel="noopener noreferrer">
                <i class="fa-brands fa-github" aria-hidden="true" /> Voir le Markdown source
              </a>
            </footer>
          </div>
          <div v-else :class="$style.missing" role="status">
            <i class="fa-solid fa-file-circle-question" aria-hidden="true" />
            <h1>Document introuvable</h1>
            <p>Cette page n'existe pas dans la documentation du projet.</p>
            <NuxtLink :to="docsHomeHref">Retour au sommaire</NuxtLink>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style module>
.shell { display:flex; flex-direction:column; height:100vh; height:100dvh; max-height:100dvh; overflow:hidden; min-width:0; background:var(--color-slate-950); color:var(--color-slate-100); }
.header { height:56px; flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:0 22px; border-bottom:1px solid var(--color-slate-800); background:var(--color-slate-900); }
.brand { display:flex; align-items:center; text-decoration:none; min-width:0; color:var(--color-slate-100); }
.brand:focus-visible { outline:2px solid var(--color-brand-400); outline-offset:3px; }
.headerRight { display:flex; gap:9px; align-items:center; }
/* Vignette profil/déconnexion : mêmes couleurs et géométrie que
   LandingHeader / SaasShell (dashboard, admin, home). */
.userChip { display:inline-flex; align-items:stretch; border:1px solid #1d5a55; border-radius:999px; overflow:hidden; background:#0a2e33; max-width:min(46vw,280px); }
.userName { display:inline-flex; align-items:center; padding:8px 6px 8px 16px; min-height:40px; color:#5eead4; font-weight:650; font-size:14px; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.userName:hover { text-decoration:underline; }
.userName:focus-visible, .logout:focus-visible, .loginLink:focus-visible, .tryLink:focus-visible { outline:2px solid #2dd4bf; outline-offset:-2px; }
.logout { display:inline-flex; align-items:center; justify-content:center; border:none; border-left:1px solid #1d5a55; background:transparent; color:#f1f5f9; padding:8px 12px; min-height:40px; min-width:44px; cursor:pointer; flex:none; }
.logout:hover { background:#123f45; }
/* Déconnecté : cohérent avec la home (Se connecter + CTA vers la
   connexion, jamais de vignette ni de déconnexion). */
.loginLink { display:inline-flex; align-items:center; min-height:40px; padding:8px 6px; font-size:14px; font-weight:550; color:var(--color-slate-100); text-decoration:none; white-space:nowrap; }
.loginLink:hover { text-decoration:underline; }
.tryLink { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:40px; padding:8px 14px; font-size:14px; font-weight:700; color:#fff; background:#006b64; border-radius:8px; text-decoration:none; white-space:nowrap; }
.tryLink:hover { filter:brightness(1.12); }
.menuToggle { display:none; padding:9px; color:var(--color-slate-200); }
.layout { display:flex; flex:1; min-height:0; min-width:0; position:relative; }
/* Hauteur max = hauteur de la page (Nicolas 2026-12-19) : la sidebar
   ne dépasse jamais le viewport, le contenu long défile à l'intérieur. */
.sidebar { width:290px; flex-shrink:0; min-width:0; min-height:0; max-height:100%; overflow:hidden; display:flex; flex-direction:column; border-right:1px solid var(--color-slate-800); background:var(--color-slate-900); }
.sideHeader { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; padding:20px 17px 12px; gap:8px; }
.sideHeading { display:flex; align-items:center; gap:10px; color:var(--color-slate-100); font-weight:700; font-size:13px; }
.sideHeading i { color:var(--color-brand-400); }
.tabs { flex-shrink:0; display:flex; gap:4px; margin:0 14px 12px; padding:3px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:var(--color-slate-950); }
.tabs button { flex:1; padding:8px 6px; border-radius:var(--radius-sm); color:var(--color-slate-400); font-size:12px; font-weight:600; }
.tabs button:hover { color:var(--color-slate-100); }
.tabs button[aria-selected="true"] { background:var(--color-slate-800); color:var(--color-brand-400); }
.tabs button:focus-visible { outline:2px solid var(--color-brand-400); outline-offset:-2px; }
.panel { display:flex; flex:1; flex-direction:column; min-height:0; overflow:hidden; }
.searchField { flex-shrink:0; display:flex; align-items:center; gap:9px; padding:9px 11px; margin:0 14px 12px; border:1px solid var(--color-slate-700); background:var(--color-slate-950); border-radius:var(--radius-md); color:var(--color-slate-400); font-size:12px; }
.searchField:focus-within { border-color:var(--color-brand-500); }
.searchField input { min-width:0; flex:1; outline:none; color:var(--color-slate-100); }
.searchField input::placeholder { color:var(--color-slate-500); }
.searchField button { flex-shrink:0; }
.localAi { margin:0 14px 12px; display:flex; flex-direction:column; gap:10px; flex:0 1 auto; min-height:0; }
.localAiButton { flex-shrink:0; display:flex; align-items:center; justify-content:center; gap:9px; padding:10px 12px; border:1px solid color-mix(in srgb, var(--color-brand-500) 55%, transparent); background:var(--color-slate-950); color:var(--color-brand-400); border-radius:var(--radius-md); font-size:12px; font-weight:700; cursor:pointer; }
.localAiButton:hover:not(:disabled) { color:var(--color-white); border-color:var(--color-brand-500); }
.localAiButton:disabled { opacity:.65; cursor:wait; }
.localAiNote { flex-shrink:0; color:var(--color-slate-400); font-size:12px; line-height:1.55; }
/* Au-delà de la hauteur disponible dans la sidebar, la section
   résultat IA devient scrollable (jamais de dépassement en bas,
   sources atteignables au scroll, section plate sans carte). */
.localAiResult { border-top:1px solid var(--color-slate-700); padding-top:10px; padding-right:4px; display:grid; gap:8px; flex:1 1 auto; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; }
.localAiResult:focus-visible { outline:2px solid var(--color-brand-400); outline-offset:-2px; }
.localAiCaption { color:var(--color-slate-500); font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; }
.localAiAnswer { color:var(--color-slate-200); font-size:13px; line-height:1.65; white-space:pre-wrap; overflow-wrap:anywhere; }
.localAiError { color:#fca5a5; font-size:12px; line-height:1.55; }
.navigation { flex:1; min-height:clamp(48px, 15%, 120px); overflow-y:auto; overflow-x:hidden; padding:6px 10px 30px; }
.resultCaption { padding:7px 10px; font-size:11px; color:var(--color-slate-500); }
.searchResult { display:flex; align-items:flex-start; gap:9px; padding:10px; font-size:12px; color:var(--color-slate-300); text-decoration:none; border-left:2px solid transparent; }
.searchResult i { margin-top:2px; color:var(--color-slate-500); }
.searchResult span { min-width:0; overflow-wrap:anywhere; }
.searchResult small { display:block; color:var(--color-slate-500); font-size:10px; margin-top:3px; }
.searchResult:hover, .resultActive { background:var(--color-slate-800); color:var(--color-brand-400); }
.noResults { color:var(--color-slate-400); font-size:12px; padding:12px; }
.main { display:flex; flex:1; min-height:0; min-width:0; overflow-y:auto; overflow-x:hidden; background:var(--color-slate-950); }
.articleArea { width:100%; min-width:0; padding:32px clamp(20px, 5vw, 74px) 64px; }
.content { max-width:980px; margin:0 auto; }
.breadcrumb { display:flex; flex-wrap:wrap; align-items:center; gap:10px; color:var(--color-slate-500); font-size:11px; line-height:1.5; margin-bottom:33px; }
.breadcrumb a { color:var(--color-slate-400); text-decoration:none; }
.breadcrumb a:hover { color:var(--color-brand-400); }
.breadcrumb > i { font-size:8px; }
.documentMeta { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:9px; border-bottom:1px solid var(--color-slate-800); padding-bottom:13px; margin-bottom:28px; color:var(--color-slate-500); font-size:10px; }
.documentMeta > span:first-child { color:var(--color-brand-400); font-weight:700; letter-spacing:.13em; }
.documentMeta i { margin-right:7px; }
.documentMeta > span:last-child { word-break:break-word; text-align:right; }
.markdown { font-size:14px; line-height:1.8; color:var(--color-slate-300); overflow-wrap:anywhere; }
.markdown :global(h1), .markdown :global(h2), .markdown :global(h3), .markdown :global(h4) { color:var(--color-slate-100); font-weight:700; line-height:1.3; scroll-margin-top:20px; }
.markdown :global(h1) { font-size:clamp(25px, 3vw, 36px); letter-spacing:-.025em; margin:0 0 25px; }
.markdown :global(h2) { font-size:21px; border-bottom:1px solid var(--color-slate-800); padding-bottom:12px; margin:38px 0 17px; }
.markdown :global(h3) { font-size:17px; margin:27px 0 13px; }
.markdown :global(h4) { font-size:15px; margin:22px 0 10px; }
.markdown :global(p), .markdown :global(ul), .markdown :global(ol), .markdown :global(blockquote), .markdown :global(table), .markdown :global(pre) { margin:0 0 19px; }
.markdown :global(ul), .markdown :global(ol) { padding-left:26px; }
.markdown :global(ul) { list-style:disc; }
.markdown :global(ol) { list-style:decimal; }
.markdown :global(li) { padding-left:3px; margin:4px 0; }
.markdown :global(li > ul), .markdown :global(li > ol) { margin:6px 0; }
.markdown :global(a) { color:var(--color-brand-400); text-decoration:underline; text-decoration-color:color-mix(in srgb, var(--color-brand-400) 40%, transparent); text-underline-offset:3px; }
.markdown :global(a:hover) { color:var(--color-white); }
.markdown :global(strong) { color:var(--color-slate-100); }
.markdown :global(code) { font-size:12px; color:#9de1d9; background:var(--color-slate-900); border:1px solid var(--color-slate-800); padding:2px 5px; border-radius:3px; }
.markdown :global(pre) { padding:17px 20px; overflow-x:auto; border:1px solid var(--color-slate-800); border-left:3px solid var(--color-brand-500); background:#101827; border-radius:var(--radius-md); line-height:1.6; }
.markdown :global(pre code) { border:0; padding:0; color:var(--color-slate-200); background:transparent; font-size:12px; white-space:pre; }
.markdown :global(blockquote) { padding:10px 17px; border-left:3px solid var(--color-brand-500); background:var(--color-slate-900); color:var(--color-slate-400); }
.markdown :global(blockquote p:last-child) { margin-bottom:0; }
.markdown :global(table) { display:block; width:100%; overflow-x:auto; border-collapse:collapse; font-size:12px; }
.markdown :global(th), .markdown :global(td) { padding:10px 13px; border:1px solid var(--color-slate-700); text-align:left; }
.markdown :global(th) { background:var(--color-slate-900); color:var(--color-slate-100); font-weight:700; }
.markdown :global(tr:nth-child(even)) { background:rgba(30,41,59,.3); }
.markdown :global(img) { display:block; max-width:100%; height:auto; margin:20px 0; border:1px solid var(--color-slate-800); border-radius:var(--radius-md); }
.markdown :global(hr) { border-top:1px solid var(--color-slate-800); margin:30px 0; }
.markdown :global(input[type="checkbox"]) { margin-right:7px; }
.docFooter { display:flex; align-items:center; justify-content:space-between; column-gap:16px; row-gap:4px; flex-wrap:wrap; height:45px; border-top:1px solid var(--color-slate-800); margin-top:55px; font-size:11px; color:var(--color-slate-500); }
.docFooter a { color:var(--color-slate-400); text-decoration:none; }
.docFooter a:hover { color:var(--color-brand-400); }
.missing { max-width:700px; margin:100px auto; text-align:center; }
.missing > i { font-size:32px; color:var(--color-brand-400); }
.missing h1 { margin:18px 0 9px; font-size:24px; }
.missing p { color:var(--color-slate-400); margin-bottom:22px; }
.missing a { color:var(--color-brand-400); }
.backdrop { display:none; }
@media (max-width:850px) {
  .sidebar { position:absolute; top:0; bottom:0; left:0; z-index:22; width:min(310px,calc(100vw - 45px)); transform:translateX(-103%); visibility:hidden; transition:transform .18s ease; box-shadow:0 10px 30px rgb(0 0 0 / .28); }
  .sidebarOpen { transform:translateX(0); visibility:visible; }
  .backdrop { display:block; position:absolute; inset:0; z-index:21; background:rgba(2,6,23,.65); }
  .menuToggle { display:block; }
  .articleArea { padding:22px 20px 45px; }
  .breadcrumb { margin-bottom:24px; }
}
@media (max-width:480px) {
  .header { padding:0 11px; }
  .tryLink { display:none; }
  .userName { padding-left:12px; }
  .headerRight { gap:5px; }
  .documentMeta > span:last-child { text-align:left; }
  .markdown :global(pre) { padding:12px; }
}
@media (prefers-reduced-motion:reduce) { .sidebar { transition:none; } }

/* Markdown fenced-code highlighting: same palette as the documentation site. */
.markdown :global(.docs-code-panel) { margin:0 0 19px; border:1px solid var(--color-slate-800); border-left:3px solid var(--color-brand-500); background:#101827; border-radius:var(--radius-md); overflow:hidden; }
.markdown :global(.docs-code-language) { display:flex; align-items:center; padding:7px 18px; border-bottom:1px solid var(--color-slate-800); color:var(--color-slate-400); background:var(--color-slate-900); font-size:10px; font-weight:700; letter-spacing:.09em; text-transform:uppercase; }
.markdown :global(.docs-code-panel pre) { margin:0; border:0; border-left:0; border-radius:0; background:transparent; }
.markdown :global(.hljs-keyword), .markdown :global(.hljs-selector-tag), .markdown :global(.hljs-literal) { color:#c792ea; }
.markdown :global(.hljs-string), .markdown :global(.hljs-attr), .markdown :global(.hljs-addition) { color:#a5d6a7; }
.markdown :global(.hljs-title), .markdown :global(.hljs-function .hljs-title) { color:#82aaff; }
.markdown :global(.hljs-number), .markdown :global(.hljs-built_in), .markdown :global(.hljs-type) { color:#f8c57e; }
.markdown :global(.hljs-comment), .markdown :global(.hljs-quote) { color:#7f91a8; font-style:italic; }
.markdown :global(.hljs-variable), .markdown :global(.hljs-params), .markdown :global(.hljs-template-variable) { color:#e0b1ff; }
.markdown :global(.hljs-meta), .markdown :global(.hljs-attribute) { color:#5ed5d0; }
.markdown :global(.hljs-deletion) { color:#f28b82; }
/* Mermaid is a genuine pan/zoom viewport, not a preformatted text screenshot. */
.markdown :global(.docs-diagram) { margin:0 0 22px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:#101827; overflow:hidden; }
.markdown :global(.docs-diagram-toolbar) { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 14px; border-bottom:1px solid var(--color-slate-700); background:var(--color-slate-900); }
.markdown :global(.docs-diagram-title) { color:var(--color-brand-400); font-size:10px; font-weight:700; letter-spacing:.08em; }
.markdown :global(.docs-diagram-actions) { display:flex; align-items:center; gap:6px; flex-shrink:0; }
.markdown :global(.docs-diagram-button) { display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border:1px solid var(--color-slate-700); border-radius:var(--radius-sm); color:var(--color-slate-300); background:var(--color-slate-800); }
.markdown :global(.docs-diagram-button:hover), .markdown :global(.docs-diagram-button:focus-visible) { color:var(--color-brand-400); border-color:var(--color-brand-500); outline-offset:2px; }
.markdown :global(.docs-diagram-zoom) { min-width:42px; text-align:center; color:var(--color-slate-300); font-size:11px; font-variant-numeric:tabular-nums; }
.markdown :global(.docs-diagram-viewport) { position:relative; display:flex; align-items:center; justify-content:center; height:400px; overflow:hidden; touch-action:none; cursor:grab; user-select:none; }
.markdown :global(.docs-diagram-viewport.is-dragging) { cursor:grabbing; }
.markdown :global(.docs-diagram-svg) { width:100%; height:100%; max-width:none; flex-shrink:0; transform-origin:0 0; pointer-events:none; }

/* Apply a readable default to every SVG text element (flowchart, sequence, class, etc.). */
.markdown :global(.docs-diagram-svg text),
.markdown :global(.docs-diagram-svg tspan) { fill:#f8fafc !important; color:#f8fafc !important; }
/* Native SVG labels must remain readable even if SVG embedded <style> was sanitized.
   Mermaid uses inline classes for node, cluster and edge labels across diagram types. */
.markdown :global(.docs-diagram-svg .node text),
.markdown :global(.docs-diagram-svg .node tspan),
.markdown :global(.docs-diagram-svg .nodeLabel),
.markdown :global(.docs-diagram-svg .label text),
.markdown :global(.docs-diagram-svg .label tspan),
.markdown :global(.docs-diagram-svg .edgeLabel text),
.markdown :global(.docs-diagram-svg .edgeLabel tspan),
.markdown :global(.docs-diagram-svg .cluster-label text),
.markdown :global(.docs-diagram-svg .cluster-label tspan),
.markdown :global(.docs-diagram-svg .actor text),
.markdown :global(.docs-diagram-svg .messageText) {
  fill:#f8fafc !important;
  color:#f8fafc !important;
}
.markdown :global(.docs-diagram-svg .node rect),
.markdown :global(.docs-diagram-svg .node polygon),
.markdown :global(.docs-diagram-svg .node circle),
.markdown :global(.docs-diagram-svg .node ellipse) {
  fill:#243449 !important;
  stroke:#2dd4bf !important;
}
.markdown :global(.docs-diagram-svg .edgeLabel rect),
.markdown :global(.docs-diagram-svg .labelBkg) {
  fill:#101827 !important;
}

.markdown :global(.docs-diagram-error) { padding:10px 14px; margin:0 0 10px; border-left:3px solid var(--color-orange-400); background:var(--color-slate-900); color:var(--color-slate-300); }
@media (max-width:600px) {
  .markdown :global(.docs-diagram-viewport) { height:300px; }
  .markdown :global(.docs-diagram-toolbar) { padding:7px 9px; }
  .markdown :global(.docs-diagram-title) { font-size:9px; }
}
</style>
