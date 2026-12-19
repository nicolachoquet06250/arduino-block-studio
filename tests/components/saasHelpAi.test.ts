import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import HelpSupportPanel from '~/components/saas/HelpSupportPanel.vue'
import DashboardSettingsSearch from '~/components/saas/DashboardSettingsSearch.vue'
import { LOCAL_AI_STORAGE_KEY } from '#shared/saas/localAiSearch'

// SPEC-87 : SVG/Mermaid/blocs uniquement dans l'aide. Le rendu
// Mermaid est simulé ici (jsdom), la sanitisation SVG reste réelle ;
// le vrai rendu Mermaid est vérifié en e2e navigateur.
vi.mock('~/services/helpAiArtifacts', async (importOriginal) => {
  const original = await importOriginal<typeof import('~/services/helpAiArtifacts')>()
  return {
    ...original,
    renderHelpMermaid: vi.fn(async (code: string) => {
      if (!code.startsWith('flowchart')) throw new Error('syntaxe Mermaid invalide')
      return '<svg viewBox="0 0 200 80"><rect x="10" y="10" width="80" height="30" fill="#243449"/>'
        + '<text x="50" y="30" text-anchor="middle" fill="#ffffff">Setup</text>'
        + '<line x1="90" y1="25" x2="130" y2="25" stroke="#5eead4"/>'
        + '<text x="160" y="30" text-anchor="middle">Loop</text></svg>'
    }),
  }
})

const LED_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160" onload="alert(1)">'
  + '<script>alert(2)</script>'
  + '<rect x="20" y="40" width="120" height="80" fill="#0f766e"/>'
  + '<text x="80" y="85" text-anchor="middle" fill="#ffffff">Arduino Uno</text>'
  + '<line x1="140" y1="60" x2="240" y2="60" stroke="#dc2626" stroke-width="3"/>'
  + '<text x="190" y="50" text-anchor="middle">D13</text>'
  + '<circle cx="260" cy="60" r="14" fill="#facc15"/>'
  + '<text x="260" y="95" text-anchor="middle">LED + 220 Ω</text>'
  + '<text x="260" y="140" text-anchor="middle">GND</text></svg>'

/** IA locale disponible, réponse selon la question posée. */
function mockLocalAi() {
  window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
  const prompt = vi.fn(async (input: string) => {
    const question = input.match(/Question : (.+)/)?.[1] ?? ''
    if (question.includes('câblage') && question.includes('SVG'))
      return JSON.stringify({
        answer: 'Branchez la LED + résistance 220 Ω : SIG sur D13, autre patte sur GND.',
        sources: [0],
        artifacts: [{ kind: 'wiring', title: 'LED sur D13', devices: [{ type: 'led', label: 'LED + résistance 220 Ω', pins: { SIG: 'D13', GND: 'GND' } }] }],
      })
    if (question.includes('mermaid'))
      return JSON.stringify({
        answer: 'Voici le déroulement du programme.',
        sources: [0],
        artifacts: [{
          kind: 'mermaid', title: 'Déroulement du programme',
          code: 'flowchart TD\n  A["Initialisation (Setup)"] --> B["Boucle Infinie (Loop)"]',
        }],
      })
    if (question.includes('variable'))
      return JSON.stringify({
        answer: 'Utilisez le bloc « Variable », catégorie Variables & mémoire, en mode init : nom, type (dataType) et valeur initiale.',
        sources: [0],
        artifacts: [],
      })
    return JSON.stringify({ answer: 'Réponse aide.', sources: [0], artifacts: [] })
  })
  ;(globalThis as any).LanguageModel = {
    availability: async () => 'available',
    create: async () => ({ prompt, destroy: () => {} }),
  }
  return prompt
}

async function askHelp(wrapper: ReturnType<typeof mount>, question: string) {
  await wrapper.get('[data-help-search-input]').setValue(question)
  await flushPromises(); await nextTick()
  await wrapper.get('[data-help-ai-run]').trigger('click')
  await flushPromises(); await nextTick(); await flushPromises(); await nextTick()
}

afterEach(() => {
  delete (globalThis as any).LanguageModel
  vi.unstubAllGlobals()
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('IA Aide / Support enrichie (SPEC-87, modèle local simulé)', () => {
  it('COMP-SAAS-AIDE-01: demande câblage SVG rendue sanitisée dans l’aide, source catalogue citée', async () => {
    mockLocalAi()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'exemple de câblage en SVG pour brancher une LED')
    const result = wrapper.get('[data-help-ai-result]')
    expect(result.text()).toContain('SIG sur D13')
    const artifact = result.get('[data-help-ai-artifact="wiring"]')
    expect(artifact.text()).toContain('Exemple de câblage SVG généré par l’IA — même rendu que l’éditeur de câblage')
    const svg = artifact.get('[data-help-ai-artifact-svg] svg')
    // Rendu de l'éditeur : carte Uno R3, fond sombre, boîte composant.
    expect(svg.attributes('viewBox')).toBe('0 0 850 480')
    expect(svg.text()).toContain('ARDUINO')
    expect(svg.text()).toContain('UNO R3')
    expect(svg.text()).toContain('ATmega328P')
    expect(svg.text()).toContain('SIG : D13')
    expect(svg.text()).toContain('GND : GND')
    expect(artifact.html()).toContain('#0b1220')
    expect(artifact.html()).toContain('#125569')
    expect(artifact.html()).toContain('#111e32')
    // Sanitisation réelle : ni script ni événement ne subsistent.
    expect(artifact.html()).not.toMatch(/<script|onload|alert\(/i)
    expect(result.text()).toContain('Sources citées')
    expect(result.text()).toContain('LED + résistance 220 Ω')
    wrapper.unmount()
  })

  it('COMP-SAAS-AIDE-02: demande Mermaid rendue en diagramme dans l’aide', async () => {
    mockLocalAi()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'diagramme mermaid du programme')
    const artifact = wrapper.get('[data-help-ai-artifact="mermaid"]')
    expect(artifact.text()).toContain('Diagramme Mermaid généré par l’IA')
    expect(artifact.get('[data-help-ai-artifact-svg] svg').text()).toContain('Setup')
    wrapper.unmount()
  })

  it('COMP-SAAS-AIDE-03: quel bloc pour déclarer une variable, réponse catalogue avec source', async () => {
    const prompt = mockLocalAi()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'quel bloc utiliser pour déclarer une variable ?')
    const result = wrapper.get('[data-help-ai-result]')
    expect(result.text()).toContain('bloc « Variable »')
    expect(result.text()).toContain('mode init')
    expect(result.text()).toContain('Sources citées')
    expect(result.text()).toContain('Bloc « Variable »')
    expect(result.text()).toContain('Variables & mémoire')
    // Le modèle a bien reçu l'extrait réel du catalogue des blocs.
    expect(prompt.mock.calls[0]![0]).toContain('Bloc « Variable »')
    expect(prompt.mock.calls[0]![0]).toContain('dataType')
    wrapper.unmount()
  })

  it('COMP-SAAS-AIDE-04: génération câblage invalide remplacée par l’exemple du catalogue, jamais rendue telle quelle', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    ;(globalThis as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({
          answer: 'Tentative de câblage.',
          sources: [0],
          artifacts: [{
            kind: 'wiring', title: 'Broche inventée',
            devices: [{ type: 'led', pins: { SIG: 'D99', GND: 'GND' } }],
          }],
        }),
        destroy: () => {},
      }),
    }
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'exemple de câblage en SVG pour une LED')
    // Broche inventée D99 : jamais rendue ; l'exemple valide du
    // catalogue (LED sur D13) prend le relais.
    const artifact = wrapper.get('[data-help-ai-artifact="wiring"]')
    expect(artifact.get('[data-help-ai-artifact-svg] svg').text()).toContain('SIG : D13')
    expect(wrapper.get('[data-help-ai-result]').text()).not.toContain('D99')
    expect(wrapper.find('[data-help-ai-artifact="code"]').exists()).toBe(false)
    wrapper.unmount()
  })


  it('COMP-SAAS-AIDE-06: « des exemples de câblage » sans SVG rend les artefacts, même si le modèle ne renvoie que des liens', async () => {
    // Retour Nicolas 2026-12-19 : le modèle simulé ne génère un
    // artefact que si la question contient « SVG » (mockLocalAi),
    // sinon il répond sans artefact — le cas réel constaté.
    mockLocalAi()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'des exemples de câblage')
    const result = wrapper.get('[data-help-ai-result]')
    const artifacts = result.findAll('[data-help-ai-artifact="wiring"]')
    expect(artifacts).toHaveLength(2)
    expect(artifacts[0]!.get('[data-help-ai-artifact-svg] svg').text()).toContain('SIG : D13')
    expect(artifacts[1]!.get('[data-help-ai-artifact-svg] svg').text()).toContain('SIG : D2')
    expect(result.text()).toContain('Sources citées')
    expect(result.text()).toContain('Câblage — LED + résistance 220 Ω')
    // Formulation composant nommé, toujours sans le mot SVG.
    await askHelp(wrapper, 'comment brancher un servomoteur ?')
    const servo = wrapper.get('[data-help-ai-artifact="wiring"]')
    expect(servo.get('[data-help-ai-artifact-svg] svg').text()).toContain('SIG : D9')
    wrapper.unmount()
  })
  it('COMP-SAAS-AIDE-05: paramètres bridés, artefact Gemini ignoré et jamais rendu', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    ;(globalThis as any).LanguageModel = {
      availability: async () => 'unavailable',
      create: async () => { throw new Error('modèle local indisponible') },
    }
    // Même si le serveur renvoyait un artefact pour les paramètres,
    // le client l'ignore : rôle bridé, texte + navigation seulement.
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      engine: 'gemini', model: 'gemini-3.5-flash-lite',
      answer: 'La double authentification se gère dans Sécurité.',
      sources: [{ title: 'Sécurité', sourcePath: 'Mon compte', href: '', excerpt: 'TOTP.', tab: 'security' }],
      artifacts: [{ kind: 'svg', title: 'Interdit ici', svg: LED_SVG }],
    }), { status: 200, headers: { 'content-type': 'application/json' } })))
    const wrapper = mount(DashboardSettingsSearch)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-search-input]').setValue('activer la double authentification')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-settings-ai-result]')
    expect(result.text()).toContain('Sécurité')
    expect(wrapper.find('[data-help-ai-artifacts]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('Interdit ici')
    expect(wrapper.find('svg').exists()).toBe(false)
    wrapper.unmount()
  })

  it('COMP-SAAS-AIDE-07: réponse bloc Variable avec lien direct vers sa page de documentation', async () => {
    // SPEC-90 (Nicolas 2026-12-19) : la partie de réponse qui pointe
    // vers la documentation porte le lien direct, en plus du texte
    // et des sources citées ; lien réel du catalogue uniquement.
    mockLocalAi()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await askHelp(wrapper, 'quel bloc utiliser pour déclarer une variable ?')
    const result = wrapper.get('[data-help-ai-result]')
    const expected = '/docs/blocks/donnees-et-operations/variables-et-memoire/variable/'
    const inline = result.get('[data-help-doc-link]')
    expect(inline.attributes('href')).toBe(expected)
    expect(inline.text()).toContain('Variable')
    // Le reste de l'exploitation est toujours là : texte + sources.
    expect(result.text()).toContain('mode init')
    expect(result.text()).toContain('Sources citées')
    const sourceLink = result.get('[data-help-source-link]')
    expect(sourceLink.attributes('href')).toBe(expected)
    expect(sourceLink.text()).toContain('Ouvrir la documentation')
    // Aucun lien générique /docs/blocks/ ni inventé dans le résultat.
    expect(result.findAll('a').every(a => a.attributes('href') !== '/docs/blocks/')).toBe(true)
    wrapper.unmount()
  })
})
