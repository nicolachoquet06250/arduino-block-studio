import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import LandingPage from '@/components/LandingPage.vue'

const editorHref = (import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/') + 'editor/'

describe('landing page', () => {
  it('COMP-LANDING-01: renders the hero title with the real logo and the real editor screenshot', () => {
    const wrapper = mount(LandingPage)
    try {
      expect(wrapper.get('h1').text()).toContain('sans écrire une ligne de code')
      const logo = wrapper.get('header img[alt="ArduinoBlock Studio"]')
      expect(logo.attributes('src')).toContain('brand/logo-complet.webp')
      const screenshot = wrapper.get('img[alt^="Capture de l\'éditeur ArduinoBlock"]')
      expect(screenshot.attributes('src')).toContain('landing/editor-screenshot.png')
      expect(wrapper.text()).toContain('Capture réelle de l\'application')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-02: every call to action opens the editor on /editor', () => {
    const wrapper = mount(LandingPage)
    try {
      const links = wrapper.findAll('a')
      const ctas = links.filter(link =>
        link.text().includes('Essayer gratuitement') || link.text().includes('Lancer l\'éditeur'))
      expect(ctas.length).toBeGreaterThanOrEqual(3)
      for (const cta of ctas) {
        expect(cta.attributes('href')).toBe(editorHref)
        expect(cta.attributes('href')).not.toBe(import.meta.env.BASE_URL)
      }
      expect(wrapper.get('header a[aria-label="ArduinoBlock Studio — Ouvrir l\'éditeur"]').attributes('href')).toBe(editorHref)
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-03: shows the three pricing tiers and the simulator link also opens the editor', () => {
    const wrapper = mount(LandingPage)
    try {
      const text = wrapper.text()
      for (const tier of ['Découverte', 'Maker', 'Classe & Pro']) expect(text).toContain(tier)
      expect(text).toContain('0 €')
      expect(text).toContain('9 €')
      expect(text).toContain('19 €')
      const simulator = wrapper.findAll('a').find(link => link.text().includes('Voir le simulateur'))
      expect(simulator).toBeDefined()
      expect(simulator!.attributes('href')).toBe(editorHref)
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-04: trust list under the simulator link shows compilation and program installation', () => {
    const wrapper = mount(LandingPage)
    try {
      const text = wrapper.text()
      expect(text).toContain('Compilation')
      expect(text).toContain('Installation du programme')
      expect(text).not.toContain('WebSerial USB')
    } finally { wrapper.unmount() }
  })

  it('COMP-LANDING-05: wiring editor section shows the real screenshot, the Blocs/Câblage toggle and a link to the editor', () => {
    const wrapper = mount(LandingPage)
    try {
      const section = wrapper.get('section[aria-labelledby="landing-wiring-title"]')
      expect(section.get('h2').text()).toContain('Branchez vos composants')
      const text = section.text()
      expect(text).toContain('Blocs / Câblage')
      expect(text).toContain('en haut au centre')
      expect(text).toContain('Récupérer depuis les blocs')
      expect(text).toContain('exporte en SVG')
      const screenshot = section.get('img[alt^="Capture de l\'éditeur de câblage"]')
      expect(screenshot.attributes('src')).toContain('landing/wiring-screenshot.png')
      const cta = section.findAll('a').find(link => link.text().includes('Essayer l\'éditeur de câblage'))
      expect(cta).toBeDefined()
      // Arrivée directe en mode câblage, sans clic sur le commutateur.
      expect(cta!.attributes('href')).toBe(editorHref + '?mode=wiring')
    } finally { wrapper.unmount() }
  })
})
