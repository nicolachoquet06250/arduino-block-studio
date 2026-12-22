<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useSeoMeta } from '#imports'
import BrandMark from '~/components/BrandMark.vue'
import { docsEntries, docsHomeHref, findDocsPage, makeDocsTree } from '~/services/docsCatalog'
import { renderDocsMarkdown } from '~/services/docsMarkdown'
import { LOCAL_AI_CHANGE_EVENT, readLocalAiEnabled, resolveAiEngine, type LocalAiState } from '#shared/saas/localAiSearch'
import { checkLocalAiState, searchWithLocalAi, selectLocalAiCandidates, type LocalAiCandidate } from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'
import { clearBrandTitleSuffix, useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
import { usePublicTheme } from '~/composables/usePublicTheme'
import { brandFooterTitle, brandHeaderLine } from '#shared/saas/titleSuffix'

const { theme } = usePublicTheme()
const docsTitleSuffix = useBrandTitleSuffix()
const article = ref<HTMLElement | null>(null)
// L’article peut apparaître sans remontage de la route (ouverture de l’index).
watch(article, (element, _previous, onCleanup) => {
  if (!element) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  void import('~/services/docsCodeEnhancements').then(({ enhanceDocsCode }) => {
    if (!controller.signal.aborted) return enhanceDocsCode(element, controller.signal)
  }).catch(error => {
    // Failed optional rendering never prevents reading the original Markdown code.
    console.error('Documentation code enhancement failed:', error)
  })
})

const route = useRoute()
const slug = Array.isArray(route.params.slug) ? route.params.slug.join('/') : (route.params.slug ?? '')
const page = findDocsPage('/docs/' + (slug ? slug + '/' : ''))
useSeoMeta({ title: page ? page.title + ' — Documentation ArduinoBlock Studio' : 'Documentation — ArduinoBlock Studio', ogTitle: page?.title, ogImage: '/icons/icon-512.png' })
// L’index Markdown complet reste accessible, y compris via les ancres existantes.
const showOverview = computed(() => page?.route === '' && route.query.index !== '1' && !route.hash)
const html = computed(() => page ? renderDocsMarkdown(page) : '')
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
const planName = ref('')
const docsAiVisible = computed(() => connected.value && localAiEnabled.value)
async function refreshLocalAi() {
  localAiEnabled.value = readLocalAiEnabled(window.localStorage)
  localAiState.value = localAiEnabled.value ? await checkLocalAiState() : 'checking'
}
async function refreshConnected() {
  try {
    const response = await fetch('/api/auth/session')
    connected.value = response.ok
    const session = response.ok ? await response.json().catch(() => null) : null
    displayName.value = session?.user?.displayName ?? ''
    planName.value = session?.plan?.name ?? ''
  } catch { connected.value = false; displayName.value = ''; planName.value = '' }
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
  <div :class="['figmaPublic', $style.shell]" :data-theme="theme">
    <div :class="$style.scrollArea">
      <header :class="$style.header">
        <NuxtLink to="/" :class="$style.brand" :aria-label="brandHeaderLine(docsTitleSuffix) + ' Studio — Accueil'" data-docs-brand>
          <BrandMark public-design :title-suffix="docsTitleSuffix">
            <span :class="$style.wordmark">
              <span :class="$style.brandLine">
                <span data-brand-title :title="docsTitleSuffix ? brandHeaderLine(docsTitleSuffix) : undefined">{{ brandHeaderLine(docsTitleSuffix) }}</span>
                <span data-brand-section>Studio</span>
              </span>
              <span :class="$style.subtitle" data-docs-subtitle>Documentation et référence des blocs</span>
            </span>
          </BrandMark>
        </NuxtLink>
        <div :class="$style.headerRight">
          <span v-if="connected" :class="$style.userChip" data-docs-user-chip>
            <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil">{{ displayName.trim() || 'Mon profil' }}<span v-if="planName" :class="$style.planName"> · {{ planName }}</span></NuxtLink>
            <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
            </button>
          </span>
          <template v-else>
            <NuxtLink to="/connexion" :class="$style.loginLink" data-docs-login>Se connecter</NuxtLink>
            <NuxtLink to="/connexion" :class="$style.tryLink" data-docs-try>Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
          </template>
          <button v-if="!showOverview" type="button" :class="$style.menuToggle" aria-controls="docs-navigation"
            :aria-label="sidebarOpen ? 'Fermer le sommaire' : 'Afficher le sommaire'"
            :aria-expanded="sidebarOpen" @click="sidebarOpen = !sidebarOpen">
            <i class="fa-solid fa-bars" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div :class="$style.layout">
        <aside id="docs-navigation" :class="[$style.sidebar, !showOverview && !sidebarOpen && $style.collapsible]"
          aria-label="Navigation de la documentation">
          <h2 :class="$style.sideHeading">Sommaire</h2>
          <div role="tablist" aria-label="Sections du sommaire" :class="$style.tabs" @keydown="switchTab">
            <button v-for="tab in tabs" :id="'docs-tab-' + tab.id" :key="tab.id" type="button" role="tab"
              :aria-selected="activeTab === tab.id" :aria-controls="'docs-panel-' + tab.id"
              :tabindex="activeTab === tab.id ? 0 : -1" @click="activeTab = tab.id">
              {{ tab.label }}
            </button>
          </div>
          <div v-for="section in sections" v-show="activeTab === section.id" :id="'docs-panel-' + section.id"
            :key="section.id" role="tabpanel" :aria-labelledby="'docs-tab-' + section.id" :class="$style.panel">
            <label :for="'docs-search-' + section.id" :class="$style.searchLabel">{{ section.searchLabel }}</label>
            <div :class="$style.searchField">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
              <input :id="'docs-search-' + section.id" v-model="section.query.value" type="search" autocomplete="off"
                :placeholder="section.placeholder" :aria-describedby="'docs-hint-' + section.id" />
              <button v-if="section.query.value" type="button" aria-label="Effacer la recherche" @click="section.query.value = ''">
                <i class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <p :id="'docs-hint-' + section.id" :class="$style.hint">
              {{ section.id === 'blocks' ? 'Recherchez un bloc par nom ou par catégorie. Pour les guides, ouvrez l’onglet Documentation.' : 'Recherchez une page par titre ou par dossier. Pour les fiches des blocs, ouvrez l’onglet Blocs.' }}
            </p>
            <div v-if="docsAiVisible && section.query.value.trim()" :class="$style.localAi" data-local-ai-search>
              <button v-if="aiEngineChoice === 'local'" type="button" :class="$style.localAiButton"
                :disabled="localAiLoading" data-local-ai-run @click="runLocalAiSearch(section)">
                {{ localAiLoading ? 'Recherche par IA locale en cours…' : 'Rechercher avec l’IA locale' }}
              </button>
              <button v-else-if="aiEngineChoice === 'gemini'" type="button" :class="$style.localAiButton"
                :disabled="localAiLoading" data-gemini-run @click="runGeminiSearch(section)">
                {{ localAiLoading ? 'Gemini répond…' : 'Rechercher avec Gemini (repli)' }}
              </button>
              <p :class="$style.localAiNote" data-ai-engine-note>
                <template v-if="aiEngineChoice === 'checking'">Vérification de la disponibilité de l’IA locale…</template>
                <template v-else-if="aiEngineChoice === 'local'">L’IA locale répond en priorité, entièrement dans votre navigateur. Vous pouvez désactiver la recherche par IA dans vos Préférences et continuer à chercher par mots-clés. Gemini prend le relais uniquement si l’IA locale est indisponible.</template>
                <template v-else>IA locale indisponible : Gemini prend le relais. Votre question et les extraits pertinents seront envoyés à notre serveur, puis à Google Gemini.</template>
              </p>
              <div v-if="localAiFor === section.id + ':' + section.query.value.trim() && (localAiAnswer || localAiError)"
                :class="$style.localAiResult" data-local-ai-result tabindex="0" role="region"
                aria-label="Résultat de la recherche IA" aria-live="polite">
                <p :class="$style.localAiCaption">{{ aiEngine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible)' : 'Réponse de l’IA locale (Gemini Nano, dans votre navigateur)' }}</p>
                <p v-if="localAiAnswer" :class="$style.localAiAnswer">{{ localAiAnswer }}</p>
                <p v-if="localAiError" :class="$style.localAiError" role="alert">{{ localAiError }}</p>
                <template v-if="localAiSources.length">
                  <p :class="$style.localAiCaption">Sources du catalogue utilisées</p>
                  <p :class="$style.sources">
                    <template v-for="(source, index) in localAiSources" :key="source.sourcePath">
                      <span v-if="index"> · </span><NuxtLink :to="source.href" :title="source.sourcePath">{{ source.title }}</NuxtLink>
                    </template>
                  </p>
                </template>
              </div>
            </div>
            <nav :aria-label="section.id === 'blocks' ? 'Fiches des blocs' : 'Pages de documentation'" :class="$style.navigation">
              <template v-if="section.query.value.trim()">
                <div :class="$style.resultCaption" aria-live="polite">Résultats de recherche ({{ section.matches.value.length }})</div>
                <NuxtLink v-for="result in section.matches.value" :key="result.sourcePath" :to="result.href"
                  :class="[$style.searchResult, result.route === activeRoute ? $style.resultActive : '']"
                  :aria-current="result.route === activeRoute ? 'page' : undefined"
                  :title="result.sourcePath">
                  {{ result.title }}
                </NuxtLink>
                <p v-if="!section.matches.value.length" role="status" :class="$style.noResults">Aucun document trouvé.</p>
              </template>
              <DocsNavTree v-else :folder="section.tree" :active-route="activeRoute" />
            </nav>
          </div>
        </aside>

        <main :class="$style.main" id="docs-main">
          <DocsOverview v-if="showOverview && page" :title="page.title" :ai-visible="docsAiVisible" />
          <template v-else-if="page">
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
          </template>
          <div v-else :class="$style.missing" role="status">
            <i class="fa-solid fa-file-circle-question" aria-hidden="true" />
            <h1>Document introuvable</h1>
            <p>Cette page n'existe pas dans la documentation du projet.</p>
            <NuxtLink :to="docsHomeHref">Retour au sommaire</NuxtLink>
          </div>
        </main>
      </div>
      <AppFooter documentation public-design />
    </div>
  </div>
</template>

<style module>
body:has(.shell) { min-width:0; }
.shell {
  --docs-border:light-dark(#e2e8f0, #263449);
  --docs-link:light-dark(#0f766e, #5eead4);
  min-height:0;
  height:100dvh;
  max-height:100dvh;
  overflow:hidden;
  color:var(--fg);
  background:var(--bg);
  line-height:1.45;
  user-select:text;
}
.scrollArea { display:flex; flex-direction:column; height:100%; overflow:auto; }
.header {
  flex:none;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding:15px max(40px, (100% - 1360px) / 2);
  background:var(--surface);
  border:1px solid var(--docs-border);
}
.brand { min-width:0; color:inherit; text-decoration:none; }
.wordmark { display:grid; gap:2px; min-width:0; font-size:16px; font-weight:800; line-height:23px; overflow-wrap:anywhere; }
.brandLine { display:flex; flex-wrap:wrap; column-gap:4px; min-width:0; }
.brandLine [data-brand-title] { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.subtitle { font-weight:400; font-size:12px; line-height:17px; color:var(--subtle); }
.headerRight, .userChip { display:flex; align-items:center; gap:12px; }
.headerRight a { text-decoration:none; }
.headerRight a:hover { text-decoration:underline; }
.userChip { gap:6px; color:var(--docs-link); font-size:11px; font-weight:600; line-height:15px; }
.userName { padding:4px 10px; max-width:32vw; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:inherit; background:light-dark(#ccfbf1, var(--mint)); border-radius:999px; }
.logout, .menuToggle { display:grid; place-items:center; min-width:32px; min-height:36px; border-radius:8px; }
.logout:hover, .menuToggle:hover { background:var(--mint); }
.menuToggle { display:none; }
.loginLink, .tryLink { color:inherit; white-space:nowrap; font-size:14px; font-weight:600; }
.tryLink { padding:10px 16px; border-radius:10px; background:var(--accent); color:var(--on-cta); }
.layout {
  flex:1 0 auto;
  display:grid;
  grid-template-columns:clamp(310px, 30vw, 380px) minmax(0, 900px);
  align-items:start;
  width:100%;
  max-width:1440px;
  margin:0 auto;
  gap:24px;
  padding:40px;
}
.sidebar, .main { min-width:0; background:var(--surface); border-radius:16px; border:1px solid var(--docs-border); }
.sidebar {
  position:sticky;
  top:24px;
  display:flex;
  flex-direction:column;
  gap:12px;
  padding:16px;
  min-height:0;
  max-height:calc(100dvh - 132px);
  overflow:hidden;
}
.sidebar p { margin:0; line-height:1.45; }
.sideHeading { font-size:15px; font-weight:700; }
.tabs { display:flex; flex:none; gap:8px; }
.tabs, .localAiButton { width:calc(100% - 6px); }
.tabs button, .localAiButton { font-size:14px; font-weight:600; padding:11px 6px; border-radius:10px; }
.tabs button { flex:1; box-shadow:inset 0 0 0 1px var(--line); }
.tabs button:hover { background:var(--mint); }
.tabs button[aria-selected="true"], .localAiButton { background:var(--accent); color:var(--on-cta); box-shadow:none; }
.panel { display:flex; flex-direction:column; gap:12px; min-height:0; overflow:hidden; }
.searchLabel { font-size:13px; font-weight:700; }
.searchField {
  display:flex;
  align-items:center;
  gap:8px;
  flex:none;
  padding:0 14px;
  min-height:51px;
  border:1px solid var(--line);
  background:light-dark(var(--surface), #0f172a);
  border-radius:10px;
  color:var(--subtle);
  font-size:12px;
}
.searchField:focus-within { outline:2px solid var(--accent); outline-offset:-2px; }
.searchField input { flex:1; min-width:0; font-size:13.5px; }
.searchField input:focus { outline:none; }
.searchField input::placeholder { opacity:1; color:var(--subtle); }
.searchField input::-webkit-search-cancel-button { display:none; }
.searchField button { width:28px; height:34px; }
.hint { color:var(--subtle); font-size:11.5px; }
.localAi { display:flex; flex-direction:column; gap:12px; min-height:0; }
.localAiButton { flex:none; }
.localAiButton:hover:not(:disabled) { background:var(--docs-link); }
.localAiButton:disabled { opacity:.65; cursor:wait; }
.localAiNote { flex:none; color:var(--subtle); font-size:12px; }
.localAiResult {
  display:flex;
  flex-direction:column;
  gap:12px;
  min-height:0;
  overflow-y:auto;
  overscroll-behavior:contain;
  overflow-wrap:anywhere;
}
.localAiResult:focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
.localAiCaption { color:var(--subtle); font-size:11px; font-weight:600; text-transform:uppercase; }
.localAiAnswer { font-size:13px; white-space:pre-wrap; }
.localAiError { color:var(--fg); font-size:12px; border-left:3px solid var(--color-red-500); padding-left:8px; }
.sources { font-size:12.5px; color:var(--docs-link); }
.sources a { color:inherit; text-decoration:none; }
.sources a:hover { text-decoration:underline; }
.navigation { min-height:clamp(48px, 15%, 120px); overflow-y:auto; overflow-x:hidden; }
.resultCaption { font-size:12px; color:var(--subtle); font-weight:600; }
.searchResult { display:block; margin-top:12px; font-weight:600; font-size:13px; color:inherit; text-decoration:none; overflow-wrap:anywhere; }
.searchResult:hover, .resultActive { color:var(--docs-link); text-decoration:underline; }
.noResults { color:var(--subtle); font-size:12px; margin-top:12px; }
.main { padding:28px; overflow-wrap:anywhere; }
.breadcrumb { display:flex; flex-wrap:wrap; align-items:center; gap:10px; color:var(--subtle); font-size:12px; font-weight:600; margin-bottom:20px; }
.breadcrumb a { color:var(--docs-link); text-decoration:none; }
.breadcrumb a:hover { text-decoration:underline; }
.breadcrumb > i { font-size:8px; }
.documentMeta { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:9px; border-bottom:1px solid var(--docs-border); padding-bottom:13px; margin-bottom:20px; color:var(--subtle); font-size:10px; }
.documentMeta > span:first-child { color:var(--docs-link); font-weight:700; letter-spacing:.13em; }
.documentMeta i { margin-right:7px; }
.markdown { font-size:14px; line-height:1.8; color:var(--text); overflow-wrap:anywhere; }
.markdown :global(code), .markdown :global(pre) { font-family:var(--mono); }
.markdown :global(h1), .markdown :global(h2), .markdown :global(h3), .markdown :global(h4) { color:var(--fg); font-weight:700; line-height:1.3; scroll-margin-top:20px; }
.markdown :global(h1) { font-size:clamp(25px, 3vw, 36px); letter-spacing:-.025em; margin:0 0 25px; }
.markdown :global(h2) { font-size:21px; border-bottom:1px solid var(--docs-border); padding-bottom:12px; margin:38px 0 17px; }
.markdown :global(h3) { font-size:17px; margin:27px 0 13px; }
.markdown :global(h4) { font-size:15px; margin:22px 0 10px; }
.markdown :global(p), .markdown :global(ul), .markdown :global(ol), .markdown :global(blockquote), .markdown :global(table), .markdown :global(pre) { margin:0 0 19px; }
.markdown :global(ul), .markdown :global(ol) { padding-left:26px; }
.markdown :global(ul) { list-style:disc; }
.markdown :global(ol) { list-style:decimal; }
.markdown :global(li) { padding-left:3px; margin:4px 0; }
.markdown :global(li > ul), .markdown :global(li > ol) { margin:6px 0; }
.markdown :global(a) { color:var(--docs-link); text-decoration:underline; text-decoration-color:color-mix(in srgb, var(--docs-link) 40%, transparent); text-underline-offset:3px; }
.markdown :global(a:hover) { color:var(--fg); }
.markdown :global(strong) { color:var(--fg); }
.markdown :global(code) { font-size:12px; color:var(--docs-link); background:var(--bg); border:1px solid var(--docs-border); padding:2px 5px; border-radius:3px; }
.markdown :global(pre) { padding:17px 20px; overflow-x:auto; border:1px solid var(--docs-border); border-left:3px solid var(--color-brand-500); background:#101827; border-radius:var(--radius-md); line-height:1.6; }
.markdown :global(pre code) { border:0; padding:0; color:var(--color-slate-200); background:transparent; font-size:12px; white-space:pre; }
.markdown :global(blockquote) { padding:10px 17px; border-left:3px solid var(--color-brand-500); background:var(--bg); color:var(--muted); }
.markdown :global(blockquote p:last-child) { margin-bottom:0; }
.markdown :global(table) { display:block; width:100%; overflow-x:auto; border-collapse:collapse; font-size:12px; }
.markdown :global(th), .markdown :global(td) { padding:10px 13px; border:1px solid var(--line); text-align:left; }
.markdown :global(th) { background:var(--bg); color:var(--fg); font-weight:700; }
.markdown :global(tr:nth-child(even)) { background:var(--bg); }
.markdown :global(img) { display:block; max-width:100%; height:auto; margin:20px 0; border:1px solid var(--docs-border); border-radius:var(--radius-md); }
.markdown :global(hr) { border-top:1px solid var(--docs-border); margin:30px 0; }
.markdown :global(input[type="checkbox"]) { margin-right:7px; }
.docFooter { display:flex; align-items:center; justify-content:space-between; gap:4px 16px; flex-wrap:wrap; min-height:45px; border-top:1px solid var(--docs-border); margin-top:40px; font-size:11px; color:var(--subtle); }
.docFooter a, .missing a { color:var(--docs-link); }
.missing { max-width:700px; margin:40px auto; text-align:center; }
.missing > i { font-size:32px; color:var(--docs-link); }
.missing h1 { margin:18px 0 9px; font-size:24px; }
.missing p { color:var(--subtle); margin-bottom:22px; }
@media (max-width:1050px) {
  .layout { padding:24px; }
  .header { padding-inline:24px; }
}
@media (max-width:850px) {
  .header { padding-inline:16px; }
  .layout { grid-template-columns:minmax(0, 1fr); align-content:start; padding:16px; }
  .main { padding:16px; }
  .sidebar { position:static; }
  .collapsible { display:none; }
  .menuToggle { display:grid; }
  .breadcrumb { margin-bottom:16px; }
  .markdown :global(pre) { padding:12px; }
}
@media (max-width:600px) {
  .header { flex-wrap:wrap; padding-block:16px; }
  .brand { flex:1 0 180px; max-width:256px; }
  .headerRight { gap:6px; margin-left:auto; }
  .planName, .tryLink { display:none; }
  .userChip { gap:4px; }
  .userName { max-width:24vw; padding-inline:6px; }
  .loginLink { font-size:12px; }
}
@media (max-height:680px) {
  .sidebar { overflow-y:auto; }
  .panel { overflow:visible; flex:none; }
  .localAiResult { max-height:40dvh; }
  .navigation { max-height:45dvh; }
}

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
