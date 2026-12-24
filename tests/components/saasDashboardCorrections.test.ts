import './nuxtAutoImport'
import { createPinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import DashboardProjectPreview from '~/components/saas/DashboardProjectPreview.vue'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import AppFooter from '~/components/AppFooter.vue'
import SaasShell from '~/components/saas/SaasShell.vue'
import ImportSketchModal from '~/components/saas/ImportSketchModal.vue'
import { encodeIntelHex } from '~/services/hexImport'

afterEach(() => { vi.restoreAllMocks(); delete (globalThis as any).$fetch })

function testFile(name: string, content: string): File {
  const file = new File([content], name, { type: 'text/plain' })
  Object.assign(file, { text: () => Promise.resolve(content) })
  return file
}
async function chooseAndSubmit(wrapper: VueWrapper, file: File) {
  const input = wrapper.get('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  await nextTick()
}

describe('corrections dashboard 2026-12-18', () => {
  it('COMP-SAAS-DASH-01: navigation dashboard sans Documentation ni Éditeur, footer avec Documentation', async () => {
    const wrapper = mount(SaasShell, {
      props: { title: 'Mon espace client', hideEditorLink: true, hideDocumentationLink: true, siteFooter: true, displayName: 'Marie' },
      global: { stubs: { LandingFooter: { template: '<footer><a href="/docs/">Documentation</a></footer>' }, LandingHeader: true } },
    })
    await nextTick()
    const headerLinks = wrapper.get('header').findAll('a').map(a => a.text())
    expect(headerLinks).not.toContain('Documentation')
    expect(headerLinks).not.toContain('Éditeur')
    expect(wrapper.get('footer').text()).toContain('Documentation')
    // L'administration (sans les props dashboard) garde les deux liens.
    const admin = mount(SaasShell, {
      props: { title: 'Administration', admin: true, displayName: 'Nicolas' },
      global: { stubs: { LandingFooter: true, LandingHeader: true } },
    })
    const adminLinks = admin.get('header').findAll('a').map(a => a.text())
    expect(adminLinks).toContain('Documentation')
    expect(adminLinks).toContain('Éditeur')
    expect(admin.find('footer').exists()).toBe(false)
  })

  it('COMP-SAAS-DASH-02: footer, liens légaux du côté de Documentation avec orthographe correcte', async () => {
    const wrapper = mount(AppFooter, { props: { documentation: true } })
    await nextTick()
    const links = wrapper.findAll('nav a')
    const labels = links.map(a => a.text().trim())
    expect(labels).toContain('Mentions légales')
    expect(labels).toContain('CGV / CGU')
    expect(labels).toContain('Confidentialité')
    expect(labels).toContain('Documentation')
    // Groupe légal + Documentation contigu, en fin de ligne, dans un
    // conteneur flex aligné à droite : en mobile, les liens qui
    // retournent à la ligne restent à droite, jamais ramenés à gauche
    // (demande Nicolas 2026-12-19).
    expect(labels.slice(-4)).toEqual(['Mentions légales', 'CGV / CGU', 'Confidentialité', 'Documentation'])
    const group = wrapper.get('nav > span')
    expect(group.classes().join(' ')).toMatch(/footerLegalGroupRight/)
    expect(group.findAll('a').map(a => a.text().trim()))
      .toEqual(['Mentions légales', 'CGV / CGU', 'Confidentialité', 'Documentation'])
    const source = readFileSync('app/components/AppFooter.vue', 'utf8')
    expect(source).toContain('justify-content: flex-end;')
    expect(source).toContain('flex-wrap: wrap;')
    expect(source).not.toContain('footerLegalStart')
    // Sans Documentation (éditeur), pas de groupe poussé à droite :
    // display: contents, ligne inchangée.
    const editor = mount(AppFooter)
    expect(editor.get('nav > span').classes().join(' ')).not.toMatch(/footerLegalGroupRight/)
    expect(source).toContain('.footerLegalGroup { display: contents; }')
    expect(editor.text()).not.toContain('Documentation')
  })

  it('COMP-SAAS-DASH-03: barre de progression uniquement quand le maximum est fini', () => {
    const dashboard = readFileSync('app/pages/dashboard.vue', 'utf8')
    expect(dashboard).toContain('v-if="overview.plan.maxCloudProjects"')
    expect(dashboard).toContain('role="progressbar"')
    expect(dashboard).not.toContain("'8%'")
    // Historique illimité affiché en texte, sans barre dédiée.
    expect(dashboard).toContain("overview.plan.maxHistoryVersions ? overview.plan.maxHistoryVersions + ' versions' : 'illimité'")
  })

  it('COMP-SAAS-DASH-04: modale import, champ fichier unique stylisé et erreur de décompilation sans création', async () => {
    const fetchMock = vi.fn(async () => ({ project: { id: 1 } }))
    ;(globalThis as any).$fetch = fetchMock
    const wrapper = mount(ImportSketchModal, { props: { canImport: true, planName: 'Maker' } })
    await nextTick()
    const fields = wrapper.findAll('input[accept=".ino,.hex"]')
    expect(fields).toHaveLength(1)
    expect(fields[0]!.attributes('multiple')).toBeUndefined()
    expect(fields[0]!.classes().join(' ')).toMatch(/fileInput/)
    expect(wrapper.text()).toContain('Importer .ino / .hex')
    await chooseAndSubmit(wrapper, testFile('firmware.hex', encodeIntelHex(new Uint8Array([0x0C, 0x94, 0x34, 0x00]))))
    expect(wrapper.get('[role="alert"]').text()).toContain('Décompilation impossible')
    expect(wrapper.get('[role="alert"]').text()).toContain('Aucun projet n\'a été créé')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.emitted('imported')).toBeUndefined()
  })

  it('COMP-SAAS-DASH-05: modale import, .ino valide crée le projet cloud et émet imported', async () => {
    const fetchMock = vi.fn(async () => ({ project: { id: 7 }, scope: 'personnel' }))
    ;(globalThis as any).$fetch = fetchMock
    const wrapper = mount(ImportSketchModal, { props: { canImport: true, planName: 'Maker' } })
    await nextTick()
    await chooseAndSubmit(wrapper, testFile('clignotant.ino',
      'void setup() { pinMode(13, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); delay(500); }\n'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0] as any[]
    expect(url).toBe('/api/me/projects')
    expect(options.body.importSketch).toBe(true)
    expect(options.body.name).toBe('clignotant')
    expect(options.body.content.blocks.length).toBeGreaterThan(0)
    expect(wrapper.emitted('imported')).toHaveLength(1)
  })

  it('COMP-SAAS-DASH-06: modale import refusée en Découverte, champ désactivé et message clair', async () => {
    const fetchMock = vi.fn(async () => ({}))
    ;(globalThis as any).$fetch = fetchMock
    const wrapper = mount(ImportSketchModal, { props: { canImport: false, planName: 'Découverte' } })
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toContain('réservé aux plans Maker et Classe & Pro')
    expect((wrapper.get('input[type="file"]').element as HTMLInputElement).disabled).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('COMP-SAAS-NAV-03: onglets dashboard en liens vers leurs pages, URL canonique et suivi avant/arrière', () => {
    const dashboard = readFileSync('app/pages/dashboard.vue', 'utf8')
    const tabPage = readFileSync('app/pages/dashboard/[onglet].vue', 'utf8')
    // Sidebar : de vrais liens vers la page de chaque onglet, onglet
    // courant marqué aria-current, plus de boutons d’onglet.
    expect(dashboard).toContain('<NuxtLink v-for="[key, label] in items"')
    expect(dashboard).toContain(':to="dashboardTabPath(key)"')
    expect(dashboard).toContain(`:aria-current="tab === key ? 'page' : undefined"`)
    expect(dashboard).not.toContain('@click="tab = key"')
    // L’onglet affiché suit l’URL (rafraîchissement, avant/arrière) et
    // les anciennes URL ?onglet= sont canonicalisées en replace.
    expect(dashboard).toContain('dashboardTabKeyFromSlug(route.params.onglet)')
    expect(dashboard).toContain('canonicalizeDashboardUrl')
    expect(dashboard).toContain('<NuxtPage />')
    expect(tabPage).toContain('data-dashboard-tab-page')
    // Aucune carte imbriquée introduite : conteneurs d’onglet plats.
    expect(dashboard).toContain(':class="$style.flatSection"')
  })
})

it('COMP-SAAS-DASH-07: aperçu fidèle et isolé des fonctions du projet', async () => {
  const pinia = createPinia()
  const editor = useWorkspaceStore(pinia)
  editor.loadExample('blink')
  const original = JSON.stringify(editor.blocks)
  const blocks = [
    { id: 'fn', key: 'function_def', parentId: null, fields: { name: 'clignoter' }, children: [] },
    { id: 'main', key: 'loop', parentId: null, fields: {}, children: Array.from({ length: 6 }, (_, index) =>
      ({ id: 'call-' + index, key: 'function_call', parentId: 'main', fields: { functionId: 'fn' }, children: [] })) },
  ]
  const preview = mount(DashboardProjectPreview, { props: { blocks }, global: { plugins: [pinia] } })
  await nextTick()
  expect(preview.findAll('[inert] [data-key="loop"] [data-key="function_call"]')).toHaveLength(6)
  expect(preview.get('select[aria-label="Fonction à appeler"] option').text()).toBe('clignoter')
  const summary = preview.get('ol')
  expect(summary.element.closest('[inert]')).toBeNull()
  expect(summary.findAll('ol ol > li')).toHaveLength(6)
  expect(summary.get('ol ol > li').text()).toContain('clignoter')
  expect(summary.find('input, select, button').exists()).toBe(false)
  expect(preview.find('[draggable="true"]').exists()).toBe(false)
  expect(JSON.stringify(editor.blocks)).toBe(original)
  await preview.setProps({ blocks: [{ id: 'pause', key: 'delay', parentId: null, disabled: true, children: [],
    fields: { ms: { kind: 'operation', operator: '*', left: 250, right: 2 } } }] })
  expect(preview.get('ol').text()).toContain('Attendre (Pause) (désactivé) — Durée (250 fois 2) ms')
  await preview.setProps({ blocks: [{ key: 'inconnu' }] })
  expect(preview.find('[data-block-id]').exists()).toBe(false)
  preview.unmount()
})
