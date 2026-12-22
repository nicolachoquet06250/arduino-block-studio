<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useSeoMeta } from '#imports'
import { docsEntries, docsHomeHref, findDocsPage, makeDocsTree } from '~/services/docsCatalog'
import { renderDocsMarkdown } from '~/services/docsMarkdown'
import { LOCAL_AI_CHANGE_EVENT, readLocalAiEnabled, resolveAiEngine, type LocalAiState } from '#shared/saas/localAiSearch'
import { checkLocalAiState, searchWithLocalAi, selectLocalAiCandidates, type LocalAiCandidate } from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'
import { clearBrandTitleSuffix, useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
import { THEME_STORAGE_KEY, type InterfaceTheme } from '#shared/saas/themePreference'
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
const isHome = page?.route === ''
const html = page ? renderDocsMarkdown(page) : ''
const guides = [
  ['Premiers pas', '01-demarrage-application'],
  ['Câblage', '64-editeur-cablage'],
  ['Compiler', '48-compilation-arduino-wasm'],
  ['Téléverser', '49-televersement-usb-arduino-uno'],
  ['Sessions de classe', '81-sessions-classe-plusieurs'],
]
const blockGroups = [
  ['Programmation & logique', 'programmation-et-logique'],
  ['Données & opérations', 'donnees-et-operations'],
  ['Matériel & contrôle', 'materiel-et-controle'],
  ['Affichage & interfaces', 'affichage-et-interfaces'],
  ['Communications', 'communications'],
]
const blockCount = docsEntries.filter(entry => entry.route.startsWith('blocks/') && !entry.sourcePath.endsWith('/README.md')).length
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
    const direct = entries.filter(entry => {
      const text = normalizeSearch(entry.title + ' ' + entry.sourcePath)
      return tokens.every(token => text.includes(token))
    }).slice(0, 100)
    if (direct.length || tokens.length < 2) return direct
    // Recherche locale dans les guides de cet onglet quand le titre seul ne suffit pas.
    const guides = entries.filter(entry => tab.id === 'blocks' || entry.route.startsWith('specifications/'))
    const related = selectLocalAiCandidates(guides, query.value, 3)
    const paths = new Map(guides.map(entry => [entry.href, entry]))
    return related.map(item => paths.get(item.href)!)
  })
  return { ...tab, entries, tree: tab.id === 'blocks' ? tree.folders[0] ?? tree : tree, query, matches }
})
const activeTab = ref<(typeof tabs)[number]['id']>(isBlockRoute(activeRoute) ? 'blocks' : 'documentation')
const sidebarOpen = ref(false)
const docsTheme = ref<InterfaceTheme>('system')
onMounted(() => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') docsTheme.value = stored
  } catch { /* Suivre le système si le stockage du navigateur est désactivé. */ }
})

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
    const session = response.ok ? await response.json() : null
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
  <div :class="[$style.shell, isHome && $style.home]" :data-theme="docsTheme">
    <header :class="$style.header">
      <!-- Header documentation (Nicolas 2026-12-19) : à gauche le
           titre / logo pointe sur la home, plus l'éditeur ; à droite
           les deux boutons Documentation / Éditeur sont abandonnés
           au profit de la vignette profil / déconnexion comme les
           autres pages (connecté), Se connecter / Essayer
           gratuitement (déconnecté, comme la home). -->
      <NuxtLink to="/" :class="$style.brand" aria-label="Arduino Block Doc — Accueil" data-docs-brand>
        <BrandMark section="Doc" context="Documentation et référence des blocs" />
      </NuxtLink>
      <div :class="$style.headerRight">
        <span v-if="connected" :class="$style.userChip" data-docs-user-chip>
          <NuxtLink to="/dashboard/profil" :class="$style.userName" title="Mon profil">{{ displayName.trim() || 'Mon profil' }}<span v-if="planName"> · {{ planName }}</span></NuxtLink>
          <button type="button" :class="$style.logout" aria-label="Se déconnecter" title="Se déconnecter" @click="logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </span>
        <template v-else>
          <NuxtLink to="/connexion" :class="$style.loginLink" data-docs-login>Se connecter</NuxtLink>
          <NuxtLink to="/connexion" :class="$style.tryLink" data-docs-try>Essayer gratuitement <i class="fa-solid fa-arrow-right" aria-hidden="true" /></NuxtLink>
        </template>
        <button type="button" :class="$style.menuToggle" aria-label="Afficher le sommaire"
          aria-controls="docs-navigation" :aria-expanded="sidebarOpen" @click="sidebarOpen = !sidebarOpen">
          <i class="fa-solid fa-bars" aria-hidden="true" />
        </button>
      </div>
    </header>
    <div :class="$style.scrollArea">
    <div :class="$style.layout">
      <button v-if="sidebarOpen" type="button" :class="$style.backdrop"
        aria-label="Fermer le sommaire" @click="sidebarOpen = false" />
      <aside id="docs-navigation" :class="[$style.sidebar, sidebarOpen ? $style.sidebarOpen : '']" aria-label="Navigation de la documentation">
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
              :aria-label="section.searchLabel" :placeholder="section.placeholder" />
            <button v-if="section.query.value" type="button" aria-label="Effacer la recherche" @click="section.query.value = ''">
              <i class="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
          <p v-if="section.query.value.trim()" :class="$style.searchHint">Recherchez une page dans Documentation ou une fiche dans l’onglet Blocs.</p>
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
              <NuxtLink :to="docsHomeHref">Documentation</NuxtLink>
              <template v-for="(crumb, index) in breadcrumbs" :key="index">
                <i class="fa-solid fa-chevron-right" aria-hidden="true" />
                <NuxtLink v-if="crumb.href && index < breadcrumbs.length - 1" :to="crumb.href">{{ crumb.label }}</NuxtLink>
                <span v-else>{{ crumb.label }}</span>
              </template>
            </nav>
            <article v-if="isHome" data-docs-markdown :class="$style.introduction">
              <h1>Documentation ArduinoBlock Studio</h1>
              <p>Guides de démarrage et référence complète des {{ blockCount }} blocs. Recherchez une page ou un bloc dans le sommaire par mots-clés. <template v-if="docsAiVisible">L’IA locale répond en priorité dans votre navigateur. Gemini prend le relais si le modèle local est indisponible.</template><template v-else>Pour retrouver une commande, ouvrez l’onglet Blocs et saisissez son nom. Chaque fiche présente les paramètres du bloc et des exemples d’utilisation dans un programme.</template></p>
              <h2>Guides</h2>
              <p><template v-for="([label, path], index) in guides" :key="path"><span v-if="index">{{ index === 3 ? ' et ' : ' · ' }}</span><NuxtLink :to="'/docs/specifications/' + path + '/'">{{ label }}</NuxtLink></template></p>
              <h2>Référence des blocs</h2>
              <p><template v-for="([label, path], index) in blockGroups" :key="path"><span v-if="index"> · </span><NuxtLink :to="'/docs/blocks/' + path + '/'">{{ label }}</NuxtLink></template></p>
              <p>La recherche s’appuie sur les guides et fiches du catalogue. Pour créer un câblage ou un diagramme, consultez la rubrique Aide et support de votre espace client.</p>
            </article>
            <details v-if="isHome" :class="$style.index">
              <summary>Index complet</summary>
              <div ref="article" :class="$style.markdown" v-html="html"></div>
            </details>
            <template v-else>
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
    <LandingFooter home :title-suffix="docsTitleSuffix" />
    </div>
  </div>
</template>

<style module>
.shell {
  --primary: light-dark(var(--abs-teal-strong), #2dd4bf);
  --on-primary: light-dark(white, var(--abs-slate));
  --control-line: light-dark(#cbd5e1, #334155);
  display:flex;
  flex-direction:column;
  height:100dvh;
  max-height:100dvh;
  overflow:hidden;
  min-width:0;
  background:var(--abs-bg);
  color:var(--abs-text);
  line-height:1.45;
}
.header {
  min-height:76px;
  flex-shrink:0;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding:12px max(40px, (100% - 1360px) / 2);
  border-bottom:1px solid var(--abs-line);
  background:var(--abs-surface);
}
.brand { display:flex; align-items:center; gap:20px; text-decoration:none; min-width:0; color:var(--abs-text); }
.brand:focus-visible { outline:2px solid var(--abs-accent-soft); outline-offset:3px; }
.headerRight { display:flex; gap:9px; align-items:center; }
.userChip { display:inline-flex; align-items:center; border-radius:999px; overflow:hidden; background:light-dark(#ccfbf1,#134e4a); max-width:min(46vw,300px); }
.userName { padding:5px 6px 5px 14px; color:var(--abs-accent-soft); font-weight:600; font-size:12px; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.userName:hover { text-decoration:underline; }
.userName:focus-visible, .logout:focus-visible, .loginLink:focus-visible, .tryLink:focus-visible { outline:2px solid #2dd4bf; outline-offset:-2px; }
.logout { display:inline-flex; align-items:center; justify-content:center; border:none; background:transparent; color:var(--abs-text); padding:6px; min-height:36px; min-width:40px; cursor:pointer; flex:none; }
.logout:hover { background:var(--abs-accent-bg); }
/* Déconnecté : cohérent avec la home (Se connecter + CTA vers la
   connexion, jamais de vignette ni de déconnexion). */
.loginLink { display:inline-flex; align-items:center; min-height:40px; padding:8px 6px; font-size:14px; font-weight:550; color:var(--abs-text); text-decoration:none; white-space:nowrap; }
.loginLink:hover { text-decoration:underline; }
.tryLink { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:40px; padding:8px 14px; font-size:14px; font-weight:700; color:var(--abs-on-accent); background:#006b64; border-radius:8px; text-decoration:none; white-space:nowrap; }
.tryLink:hover { filter:brightness(1.12); }
.menuToggle { display:none; padding:9px; color: var(--abs-muted); }
.scrollArea { flex:1; min-height:0; overflow-y:auto; }
.layout {
  display:grid;
  grid-template-columns: minmax(310px, 380px) minmax(0, 1fr);
  align-items:start;
  width:min(100%, 1440px);
  margin:auto;
  padding:40px;
  gap:24px;
}
.sidebar, .content {
  border:1px solid var(--abs-line);
  border-radius:var(--abs-radius);
  background:var(--abs-surface);
}
.sidebar {
  position:sticky;
  top:16px;
  padding:16px;
  min-width:0;
  min-height:0;
  height:min(665px, calc(100dvh - 132px));
  max-height:100%;
  overflow:hidden;
  display:flex;
  flex-direction:column;
  gap:12px;
}
.sideHeading { font-size:16px; line-height:22px; font-weight:700; letter-spacing:normal; }
.searchHint { font-size:12px; line-height:17px; color:var(--abs-muted); }
.searchField input::-webkit-search-cancel-button { display:none; }
.tabs { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding-right:6px; align-items:start; }
.tabs button[aria-selected="false"] { min-height:44px; }
.tabs button, .localAiButton {
  min-height:42px;
  border:1px solid var(--control-line);
  border-radius:10px;
  font-size:14px;
  font-weight:600;
  cursor:pointer;
}
.tabs button:hover { border-color:var(--primary); }
.tabs button[aria-selected="true"], .localAiButton { background:var(--primary); color:var(--on-primary); border-color:transparent; }
.panel { display:flex; flex:1; flex-direction:column; gap:12px; min-height:0; overflow:hidden; }
.searchLabel { font-size:13px; font-weight:700; }
.searchField {
  display:flex;
  flex:none;
  align-items:center;
  gap:8px;
  padding:0 14px;
  min-height:51px;
  border:1px solid var(--control-line);
  border-radius:10px;
  color:var(--abs-muted);
  background:light-dark(white, var(--abs-slate));
  font-size:13px;
}
.searchField:focus-within { outline:2px solid var(--primary); }
.searchField input { min-width:0; flex:1; background:transparent; outline:none; color:var(--abs-text); }
.searchField button { flex-shrink:0; }
.localAi { display:flex; flex-direction:column; gap:12px; flex:0 1 auto; min-height:0; }
.localAiButton { margin-inline-end:6px; flex-shrink:0; display:flex; align-items:center; justify-content:center; gap:9px; padding:6px; }
.localAiButton:hover:not(:disabled) { filter:brightness(.92); }
.localAiButton:disabled { opacity:.65; cursor:wait; }
.localAiNote { flex-shrink:0; color:var(--abs-muted); font-size:12px; line-height:17px; }
/* Au-delà de la hauteur disponible dans la sidebar, la section
   résultat IA devient scrollable (jamais de dépassement en bas,
   sources atteignables au scroll, section plate sans carte). */
.localAiResult { border-top:1px solid var(--abs-surface-2); padding-top:10px; padding-right:4px; display:grid; gap:8px; flex:1 1 auto; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; }
.localAiResult:focus-visible { outline:2px solid var(--abs-accent-soft); outline-offset:-2px; }
.localAiCaption { color:var(--abs-muted); font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; }
.localAiAnswer { color:var(--abs-text); font-size:13px; line-height:1.45; white-space:pre-wrap; overflow-wrap:anywhere; }
.localAiError { color:var(--abs-danger); font-size:12px; line-height:1.55; }
.navigation { flex:1; min-height:clamp(48px, 15%, 120px); overflow-y:auto; overflow-x:hidden; padding:0 4px 8px 0; }
.resultCaption { padding:0 0 6px; font-size:12px; color:var(--abs-muted); }
.searchResult { display:flex; align-items:flex-start; gap:9px; padding:7px 0; font-size:13px; font-weight:600; color:var(--abs-text); text-decoration:none; border-left:2px solid transparent; }
.localAiResult .searchResult { color:var(--abs-accent-soft); font-weight:400; }
.searchResult i { margin-top:2px; color:var(--abs-muted); }
.searchResult span { min-width:0; overflow-wrap:anywhere; }
.searchResult small { display:block; color:var(--abs-muted); font-size:10px; margin-top:3px; }
.searchResult:hover, .resultActive { background:var(--abs-line); color:var(--abs-accent-soft); }
.noResults { color:var(--abs-muted); font-size:12px; padding:12px; }
.main, .articleArea { min-width:0; }
.home .main { max-width:900px; }
.index { margin-top:14px; font-size:12px; color:var(--abs-accent-soft); }
.index summary { list-style-position: inside; }
.content:has(.index) { position:relative; }
.index:not([open]) { margin-top:0; }
.index:not([open]) summary { position:absolute; top:29px; right:28px; }
.index summary { cursor:pointer; }
.index[open] summary { margin-bottom:16px; }
.content { padding:28px; }
.introduction { display:grid; gap:14px; font-size:14px; line-height:20px; }
.introduction h1 { font-size:32px; font-weight:800; line-height:46px; letter-spacing:normal; }
.introduction h2 { font-size:18px; font-weight:700; line-height:25px; letter-spacing:normal; }
.introduction a { color:inherit; text-decoration:underline; text-decoration-color:var(--abs-accent-soft); text-underline-offset:3px; }
.introduction a:hover, .introduction a:focus-visible { color:var(--abs-accent-soft); }
.introduction p:first-of-type, .introduction p:last-of-type { color:var(--abs-muted); }
.introduction p:last-of-type { font-size:12.5px; line-height:18px; }
.breadcrumb { line-height:17px; display:flex; flex-wrap:wrap; align-items:center; gap:10px; color:var(--abs-muted); font-size:12px; margin-bottom:14px; }
.breadcrumb a { color:var(--abs-accent-soft); font-weight:500; text-decoration:none; }
.breadcrumb a:hover { color:var(--abs-accent-soft); }
.breadcrumb > i { font-size:8px; }
.documentMeta { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:9px; border-bottom:1px solid var(--abs-line); padding-bottom:13px; margin-bottom:28px; color:var(--abs-muted); font-size:10px; }
.documentMeta > span:first-child { color:var(--abs-accent-soft); font-weight:700; letter-spacing:.13em; }
.documentMeta i { margin-right:7px; }
.documentMeta > span:last-child { word-break:break-word; text-align:right; }
.markdown { font-size:14px; line-height:1.8; color:var(--abs-muted); overflow-wrap:anywhere; }
.markdown :global(h1), .markdown :global(h2), .markdown :global(h3), .markdown :global(h4) { color:var(--abs-text); font-weight:700; line-height:1.3; scroll-margin-top:20px; }
.markdown :global(h1) { font-size:clamp(25px, 3vw, 36px); letter-spacing:-.025em; margin:0 0 25px; }
.markdown :global(h2) { font-size:21px; border-bottom:1px solid var(--abs-line); padding-bottom:12px; margin:38px 0 17px; }
.markdown :global(h3) { font-size:17px; margin:27px 0 13px; }
.markdown :global(h4) { font-size:15px; margin:22px 0 10px; }
.markdown :global(p), .markdown :global(ul), .markdown :global(ol), .markdown :global(blockquote), .markdown :global(table), .markdown :global(pre) { margin:0 0 19px; }
.markdown :global(ul), .markdown :global(ol) { padding-left:26px; }
.markdown :global(ul) { list-style:disc; }
.markdown :global(ol) { list-style:decimal; }
.markdown :global(li) { padding-left:3px; margin:4px 0; }
.markdown :global(li > ul), .markdown :global(li > ol) { margin:6px 0; }
.markdown :global(a) { color:var(--abs-accent-soft); text-decoration:underline; text-decoration-color:color-mix(in srgb, var(--abs-accent-soft) 40%, transparent); text-underline-offset:3px; }
.markdown :global(a:hover) { color:var(--abs-text); }
.markdown :global(strong) { color:var(--abs-text); }
.markdown :global(code) { font-size:12px; color:var(--abs-accent-soft); background:var(--abs-surface-2); border:1px solid var(--abs-line); padding:2px 5px; border-radius:3px; }
.markdown :global(pre) { padding:17px 20px; overflow-x:auto; border:1px solid var(--abs-line); border-left:3px solid var(--abs-accent); background:#101827; border-radius:var(--radius-md); line-height:1.6; }
.markdown :global(pre code) { border:0; padding:0; color:#e8eef7; background:transparent; font-size:12px; white-space:pre; }
.markdown :global(blockquote) { padding:10px 17px; border-left:3px solid var(--abs-accent); background:var(--abs-surface); color:var(--abs-muted); }
.markdown :global(blockquote p:last-child) { margin-bottom:0; }
.markdown :global(table) { display:block; width:100%; overflow-x:auto; border-collapse:collapse; font-size:12px; }
.markdown :global(th), .markdown :global(td) { padding:10px 13px; border:1px solid var(--abs-surface-2); text-align:left; }
.markdown :global(th) { background:var(--abs-surface); color:var(--abs-text); font-weight:700; }
.markdown :global(tr:nth-child(even)) { background:var(--abs-surface-2); }
.markdown :global(img) { display:block; max-width:100%; height:auto; margin:20px 0; border:1px solid var(--abs-line); border-radius:var(--radius-md); }
.markdown :global(hr) { border-top:1px solid var(--abs-line); margin:30px 0; }
.markdown :global(input[type="checkbox"]) { margin-right:7px; }
.docFooter { display:flex; align-items:center; justify-content:space-between; column-gap:16px; row-gap:4px; flex-wrap:wrap; height:45px; border-top:1px solid var(--abs-line); margin-top:55px; font-size:11px; color:var(--abs-muted); }
.docFooter a { color:var(--abs-muted); text-decoration:none; }
.docFooter a:hover { color:var(--abs-accent-soft); }
.missing { max-width:700px; margin:100px auto; text-align:center; }
.missing > i { font-size:32px; color:var(--abs-accent-soft); }
.missing h1 { margin:18px 0 9px; font-size:24px; }
.missing p { color:var(--abs-muted); margin-bottom:22px; }
.missing a { color:var(--abs-accent-soft); }
.backdrop { display:none; }
@media (max-width:1100px) {
  .layout { grid-template-columns:320px minmax(0, 1fr); padding:24px; }
  .header { padding-inline:24px; }
}
@media (max-width:850px) {
  .layout { grid-template-columns:minmax(0, 1fr); padding:16px; }
  .header { padding:12px 16px; }
  .home .header { min-height:93px; padding-inline:16px; }
  .sidebar { position:static; height:min(702px, calc(100dvh - 112px)); }
  .shell:not(.home) .sidebar {
    position:fixed;
    z-index:22;
    inset:12px auto auto 12px;
    height:calc(100dvh - 24px);
    width:min(380px, calc(100vw - 56px));
    visibility:hidden;
    transform:translateX(-110%);
    transition:transform .18s ease;
  }
  .shell:not(.home) .sidebarOpen { visibility:visible; transform:none; }
  .backdrop { display:block; position:fixed; inset:0; z-index:21; background:rgba(2,6,23,.65); }
  .shell:not(.home) .menuToggle { display:block; }
  .content { padding:16px; }
  .index:not([open]) summary { top:17px; right:16px; }
  .introduction h1 { font-size:24px; line-height:35px; }
  .tryLink { display:none; }
}
@media (max-width:480px) {
  .header { padding:12px; }
  .brand { max-width: 220px; }
  .userName { padding-left:10px; }
  .userName span { display:none; }
  .userChip { max-width:36vw; }
  .headerRight { gap:3px; }
  .userName { min-width: 0; }
  .documentMeta > span:last-child { text-align:left; }
  .markdown :global(pre) { padding:12px; }
}
@media (max-height:620px) {
  .sidebar { position:static; height:520px; max-height:none; }
  .shell:not(.home) .sidebar { overflow-y:auto; }
  .panel { min-height:365px; }
}
@media (prefers-reduced-motion:reduce) { .sidebar { transition:none; } }

/* Markdown fenced-code highlighting: same palette as the documentation site. */
.markdown :global(.docs-code-panel) { margin:0 0 19px; border:1px solid var(--abs-line); border-left:3px solid var(--abs-accent); background:#101827; border-radius:var(--radius-md); overflow:hidden; }
.markdown :global(.docs-code-language) { display:flex; align-items:center; padding:7px 18px; border-bottom:1px solid var(--abs-line); color:var(--abs-muted); background:var(--abs-surface); font-size:10px; font-weight:700; letter-spacing:.09em; text-transform:uppercase; }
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
.markdown :global(.docs-diagram) { margin:0 0 22px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-md); background:#101827; overflow:hidden; }
.markdown :global(.docs-diagram-toolbar) { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 14px; border-bottom:1px solid var(--abs-surface-2); background:var(--abs-surface); }
.markdown :global(.docs-diagram-title) { color:var(--abs-accent-soft); font-size:10px; font-weight:700; letter-spacing:.08em; }
.markdown :global(.docs-diagram-actions) { display:flex; align-items:center; gap:6px; flex-shrink:0; }
.markdown :global(.docs-diagram-button) { display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-sm); color:var(--abs-muted); background:var(--abs-line); }
.markdown :global(.docs-diagram-button:hover), .markdown :global(.docs-diagram-button:focus-visible) { color:var(--abs-accent-soft); border-color:var(--abs-accent); outline-offset:2px; }
.markdown :global(.docs-diagram-zoom) { min-width:42px; text-align:center; color:var(--abs-muted); font-size:11px; font-variant-numeric:tabular-nums; }
.markdown :global(.docs-diagram-viewport) { position:relative; display:flex; align-items:center; justify-content:center; height:400px; overflow:hidden; touch-action:none; cursor:grab; user-select:none; }
.markdown :global(.docs-diagram-viewport.is-dragging) { cursor:grabbing; }
.markdown :global(.docs-diagram-svg) { width:100%; height:100%; max-width:none; flex-shrink:0; transform-origin:0 0; pointer-events:none; }

/* Apply a readable default to every SVG text element (flowchart, sequence, class, etc.). */
.markdown :global(.docs-diagram-svg text),
.markdown :global(.docs-diagram-svg tspan) { fill:var(--abs-diagram-text) !important; color:var(--abs-diagram-text) !important; }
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
  fill:var(--abs-diagram-text) !important;
  color:var(--abs-diagram-text) !important;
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

.markdown :global(.docs-diagram-error) { padding:10px 14px; margin:0 0 10px; border-left:3px solid var(--abs-amber-soft); background:var(--abs-surface); color:var(--abs-muted); }
@media (max-width:600px) {
  .markdown :global(.docs-diagram-viewport) { height:300px; }
  .markdown :global(.docs-diagram-toolbar) { padding:7px 9px; }
  .markdown :global(.docs-diagram-title) { font-size:9px; }
}
</style>
