import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(process.cwd())
const source = resolve(root, 'app')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

describe('CSS Modules migration', () => {
  it('declares SFC CSS Modules for every Vue component', () => {
    const components = [resolve(source, 'pages/editor.vue'), resolve(source, 'pages/index.vue'), resolve(source, 'pages/docs/[[...slug]].vue'), ...readdirSync(resolve(source, 'components'))
      .filter(filename => filename.endsWith('.vue'))
      .map(filename => resolve(source, 'components', filename))]
    expect(components.length).toBeGreaterThanOrEqual(12)
    expect(components.some(filename => filename.endsWith('ExpressionValue.vue'))).toBe(true)
    for (const filename of components) {
      const source = readFileSync(filename, 'utf8')
      expect(source, filename).toContain('<style module>')
      expect(source, filename).not.toMatch(/@tailwind|@apply|\btailwind\.config\b/)
      expect(source, filename).not.toMatch(/class="(?:bg-|p-|flex|border-|text-)/)
    }
  })

  it('uses a shared semantic CSS Module for every Arduino block family', () => {
    const colors = read('app/assets/css/blockColors.module.css')
    for (const [name, background] of [
      ['setup', '#d97706'], ['loop', '#ea580c'], ['io', '#0d9488'],
      ['delay', '#dc2626'], ['serial', '#334155'],
      ['servo', '#9333ea'], ['matrix', '#db2777'],
    ] as const) {
      expect(colors).toContain(`.${name} { background-color: ${background}`)
    }
    for (const file of ['BlockPalette.vue', 'WorkspaceBlock.vue']) {
      expect(read(`app/components/${file}`)).toContain('blockColors[')
    }
    // Le redesign Studio Pro n'a pas été validé par Nicolas : le rendu des
    // blocs reste celui d'origine tant qu'il n'a pas choisi entre A, B et C.
    const workspaceBlock = read('app/components/WorkspaceBlock.vue')
    for (const redesignMarker of ['Studio Pro', 'iconTile', 'titleWrap', 'typeBadge', '#16203a', 'border-left-width: 6px']) {
      expect(workspaceBlock).not.toContain(redesignMarker)
    }
  })

  it('spaces cards and navigation buttons through local CSS Modules', () => {
    for (const [component, selector, gap] of [
      ['AppHeader.vue', 'headerActions', 12],
      ['BlockPalette.vue', 'paletteContainer', 8],
      ['BlockPalette.vue', 'categoryNavigation', 4],
      ['WorkspaceCanvas.vue', 'blockList', 12],
      ['WorkspaceBlock.vue', 'childrenDropZone', 8],
    ] as const) {
      const source = read(`app/components/${component}`)
      const selectorStart = source.indexOf(`.${selector} {`)
      expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
      const declarations = source.slice(selectorStart, source.indexOf('\n}', selectorStart))
      expect(declarations).toContain(`gap: ${gap}px;`)
    }
  })

  it('adds horizontal spacing between icons and labels in both right sidebar tabs', () => {
    const sidebar = read('app/components/RightSidebar.vue')
    for (const selector of ['simulatorTab', 'codeTab'] as const) {
      const start = sidebar.indexOf(`.${selector} {`)
      expect(start, `.${selector}`).toBeGreaterThan(-1)
      const declarations = sidebar.slice(start, sidebar.indexOf('\n}', start))
      expect(declarations, `.${selector}`).toContain('gap: 8px;')
      expect(declarations, `.${selector}`).not.toContain('margin-inline-end:')
    }
  })

  it('spaces icons and labels within header buttons, and the two brand blocks', () => {
    const header = read('app/components/AppHeader.vue')
    for (const [selector, gap] of [
      ['brandSection', 12],
      ['brandLogo', 8],
      ['navButton', 8],
      ['simulateButton', 8],
      ['clearButton', 6],
    ] as const) {
      const source = selector === 'brandLogo' ? read('app/components/BrandMark.vue') : header
      const start = source.indexOf(`.${selector} {`)
      expect(start, `.${selector}`).toBeGreaterThan(-1)
      const declarations = source.slice(start, source.indexOf('\n}', start))
      expect(declarations, `.${selector}`).toContain(`gap: ${gap}px;`)
      expect(declarations, `.${selector}`).not.toContain('margin-inline-end:')
    }
    expect(header).toContain('<BrandMark suffix="Studio" />')
    expect(read('app/pages/docs/[[...slug]].vue')).toContain('<BrandMark suffix="Doc" show-mobile-text />')
    expect(header).toContain('gap: 12px;') // The navigation buttons keep their existing separation.
  })

  it('spaces elements inside palette cards, workspace blocks and simulator cards', () => {
    for (const [component, selector, gap] of [
      ['BlockPalette.vue', 'paletteBlock', 8],
      ['BlockPalette.vue', 'blockLabel', 8],
      ['WorkspaceBlock.vue', 'blockCard', 10],
      ['WorkspaceBlock.vue', 'blockHeader', 8],
      ['ArduinoSimulator.vue', 'div20', 12],
      ['ArduinoSimulator.vue', 'div19', 10],
      ['ArduinoSimulator.vue', 'div18', 10],
      ['ArduinoSimulator.vue', 'div14', 6],
      ['ArduinoSimulator.vue', 'div12', 10],
      ['ArduinoSimulator.vue', 'div9', 8],
      ['ArduinoSimulator.vue', 'div7', 8],
      ['ArduinoSimulator.vue', 'div6', 8],
      ['ArduinoSimulator.vue', 'peripheralCaption', 3],
      ['MatrixEditor.vue', 'div1', 8],
    ] as const) {
      const source = read(`app/components/${component}`)
      const selectorStart = source.indexOf(`.${selector} {`)
      expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
      const declarations = source.slice(selectorStart, source.indexOf('\n}', selectorStart))
      expect(declarations).toContain(`gap: ${gap}px;`)
    }
    expect(read('app/components/ArduinoSimulator.vue').match(/\$style\.peripheralCaption/g)).toHaveLength(3)
    expect(read('app/components/WorkspaceBlock.vue')).toContain('column-gap: 8px;')
    expect(read('app/components/WorkspaceBlock.vue')).toContain('row-gap: 6px;')
    const simulator = read('app/components/ArduinoSimulator.vue')
    const rootContainer = simulator.slice(simulator.indexOf('.tabSim {'), simulator.indexOf('\n}', simulator.indexOf('.tabSim {')))
    expect(rootContainer).toContain('gap: 12px;')
    expect(rootContainer).not.toContain('margin-block-end:')
    const ioWrapper = simulator.slice(simulator.indexOf('.simInputControls {'), simulator.indexOf('\n}', simulator.indexOf('.simInputControls {')))
    const ioCard = simulator.slice(simulator.indexOf('.controlSection {'), simulator.indexOf('\n}', simulator.indexOf('.controlSection {')))
    expect(ioWrapper).toContain('gap: 12px;')
    expect(ioWrapper).not.toContain('border: 1px')
    expect(ioWrapper).not.toContain('background:')
    expect(ioCard).toContain('border: 1px solid')
    expect(ioCard).toContain('background:')
    expect(ioCard).toContain('border-radius:')
    // Reuse the same unframed inline icon CSS as the peripheral headings below.
    for (const [icon, style] of [
      ['fa-toggle-on', 'i4'], ['fa-terminal', 'i1'], ['fa-volume-high', 'i3'],
    ] as const) {
      expect(simulator).toContain(`class="fa-solid ${icon}" :class="$style.${style}" aria-hidden="true"`)
    }
    expect(simulator).not.toContain('.controlIcon {')
    expect(simulator).not.toContain('.controlIndex {')
  })

  it('does not require Tailwind, PostCSS or Autoprefixer in the app package', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> }
    for (const name of ['tailwindcss', 'postcss', 'autoprefixer']) {
      expect(pkg.dependencies[name]).toBeUndefined()
      expect(pkg.devDependencies[name]).toBeUndefined()
    }
    expect(read('nuxt.config.ts')).toContain('~/assets/css/global.css')
  })
})
