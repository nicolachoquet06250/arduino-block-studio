import DOMPurify from 'dompurify'

const ZOOM_MIN = 0.35
const ZOOM_MAX = 4
const ZOOM_STEP = 1.25

/** The fenced-code language is preserved as a CSS class by marked. */
export function fencedLanguage(code: Element): string {
  const className = Array.from(code.classList).find(name => name.startsWith('language-'))
  return className ? className.slice('language-'.length).toLowerCase() : ''
}

/** Map common Markdown/Arduino language aliases to Highlight.js grammars. */
export function syntaxLanguage(language: string): string {
  const aliases: Record<string, string> = {
    arduino: 'cpp', ino: 'cpp', 'c++': 'cpp', cc: 'cpp', cxx: 'cpp',
    js: 'javascript', jsx: 'javascript', mjs: 'javascript',
    ts: 'typescript', tsx: 'typescript',
    py: 'python', rb: 'ruby', rs: 'rust', sh: 'bash', shell: 'bash',
    zsh: 'bash', console: 'bash', terminal: 'bash',
    yml: 'yaml', html: 'xml', svg: 'xml', vue: 'xml',
    md: 'markdown', plaintext: 'plaintext', text: 'plaintext', txt: 'plaintext',
    dockerfile: 'dockerfile', golang: 'go',
  }
  return aliases[language.toLowerCase()] ?? language.toLowerCase()
}

export function clampDiagramZoom(scale: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale))
}

function control(icon: string, label: string): HTMLButtonElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'docs-diagram-button'
  button.title = label
  button.setAttribute('aria-label', label)
  const glyph = document.createElement('i')
  glyph.className = 'fa-solid ' + icon
  glyph.setAttribute('aria-hidden', 'true')
  button.append(glyph)
  return button
}

function diagramViewer(svgText: string, abort: AbortSignal): HTMLElement {
  const wrapper = document.createElement('section')
  wrapper.className = 'docs-diagram'
  wrapper.dataset.docsMermaid = ''
  const toolbar = document.createElement('div')
  toolbar.className = 'docs-diagram-toolbar'
  const title = document.createElement('span')
  title.className = 'docs-diagram-title'
  title.textContent = 'DIAGRAMME MERMAID'
  const actions = document.createElement('div')
  actions.className = 'docs-diagram-actions'
  const smaller = control('fa-magnifying-glass-minus', 'Zoom arrière')
  const larger = control('fa-magnifying-glass-plus', 'Zoom avant')
  const reset = control('fa-arrows-rotate', 'Réinitialiser la vue')
  const zoomIndicator = document.createElement('output')
  zoomIndicator.className = 'docs-diagram-zoom'
  zoomIndicator.setAttribute('aria-live', 'polite')
  actions.append(smaller, zoomIndicator, larger, reset)
  toolbar.append(title, actions)
  const viewport = document.createElement('div')
  viewport.className = 'docs-diagram-viewport'
  viewport.setAttribute('role', 'region')
  viewport.setAttribute('aria-label', 'Diagramme Mermaid, déplaçable par glisser-déposer')
  // Mermaid is initialized in strict security mode. Sanitize its generated SVG too.
  viewport.innerHTML = DOMPurify.sanitize(svgText, {
    USE_PROFILES: { svg: true, svgFilters: true },
  })
  const svg = viewport.querySelector('svg')
  if (!svg) throw new Error('Mermaid did not produce a valid SVG')
  svg.classList.add('docs-diagram-svg')
  svg.removeAttribute('height')
  svg.removeAttribute('width')

  let zoom = 1
  let x = 0
  let y = 0
  const update = () => {
    svg.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
    zoomIndicator.value = Math.round(zoom * 100) + '%'
    zoomIndicator.textContent = zoomIndicator.value
  }
  const zoomTo = (nextZoom: number, originX: number, originY: number) => {
    const scale = clampDiagramZoom(nextZoom)
    x = originX - (originX - x) * (scale / zoom)
    y = originY - (originY - y) * (scale / zoom)
    zoom = scale
    update()
  }
  const centeredZoom = (factor: number) => {
    const rect = viewport.getBoundingClientRect()
    zoomTo(zoom * factor, rect.width / 2, rect.height / 2)
  }
  smaller.addEventListener('click', () => centeredZoom(1 / ZOOM_STEP), { signal: abort })
  larger.addEventListener('click', () => centeredZoom(ZOOM_STEP), { signal: abort })
  reset.addEventListener('click', () => { x = 0; y = 0; zoom = 1; update() }, { signal: abort })

  let drag: { pointerId: number; x: number; y: number } | null = null
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY }
    viewport.setPointerCapture(event.pointerId)
    viewport.classList.add('is-dragging')
  }, { signal: abort })
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.pointerId !== event.pointerId) return
    x += event.clientX - drag.x
    y += event.clientY - drag.y
    drag.x = event.clientX
    drag.y = event.clientY
    update()
  }, { signal: abort })
  const finish = () => { drag = null; viewport.classList.remove('is-dragging') }
  viewport.addEventListener('pointerup', finish, { signal: abort })
  viewport.addEventListener('pointercancel', finish, { signal: abort })
  viewport.addEventListener('lostpointercapture', finish, { signal: abort })
  viewport.addEventListener('wheel', event => {
    event.preventDefault()
    const rect = viewport.getBoundingClientRect()
    zoomTo(zoom * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP),
      event.clientX - rect.left, event.clientY - rect.top)
  }, { signal: abort, passive: false })
  update()
  wrapper.append(toolbar, viewport)
  return wrapper
}

async function colorize(codes: HTMLElement[], abort: AbortSignal): Promise<void> {
  const { default: hljs } = await import('highlight.js/lib/common')
  for (const code of codes) {
    if (abort.aborted) return
    const language = syntaxLanguage(fencedLanguage(code))
    const rawCode = code.textContent ?? ''
    const pre = code.parentElement
    if (!pre || pre.tagName !== 'PRE') continue
    if (language && language !== 'plaintext' && hljs.getLanguage(language)) {
      const highlighted = hljs.highlight(rawCode, { language, ignoreIllegals: true }).value
      code.innerHTML = DOMPurify.sanitize(highlighted, {
        ALLOWED_TAGS: ['span'], ALLOWED_ATTR: ['class'],
      })
    }
    code.classList.add('hljs')
    const panel = document.createElement('div')
    panel.className = 'docs-code-panel'
    const label = document.createElement('div')
    label.className = 'docs-code-language'
    label.textContent = language || 'texte'
    pre.before(panel)
    panel.append(label, pre)
  }
}

async function drawMermaid(codes: HTMLElement[], abort: AbortSignal): Promise<void> {
  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    // Use SVG <text> instead of HTML labels (<foreignObject>).
    // DOMPurify correctly strips foreignObject in its SVG-only profile;
    // without the root-level flag, nodes render as empty dark rectangles.
    htmlLabels: false,
    theme: 'base',
    themeVariables: {
      darkMode: true,
      background: '#101827',
      primaryColor: '#243449',
      primaryTextColor: '#f8fafc',
      primaryBorderColor: '#2dd4bf',
      secondaryColor: '#243449',
      secondaryTextColor: '#f8fafc',
      tertiaryColor: '#243449',
      tertiaryTextColor: '#f8fafc',
      textColor: '#f8fafc',
      nodeTextColor: '#f8fafc',
      mainBkg: '#243449',
      lineColor: '#5eead4',
      edgeLabelBackground: '#101827',
      clusterBkg: '#17243a',
      clusterBorder: '#64748b',
      fontFamily: 'Inter, sans-serif',
    },
    flowchart: { htmlLabels: false },
    suppressErrorRendering: true,
    maxTextSize: 50000,
  })
  for (let index = 0; index < codes.length; index++) {
    if (abort.aborted) return
    const code = codes[index]!
    const pre = code.parentElement
    if (!pre || pre.tagName !== 'PRE') continue
    try {
      // Unique IDs prevent SVG marker collisions between multiple diagrams on a page.
      const id = 'docs-mermaid-' + (++mermaidSequence)
      const { svg } = await mermaid.render(id, code.textContent ?? '')
      if (abort.aborted) return
      pre.replaceWith(diagramViewer(svg, abort))
    } catch {
      if (abort.aborted) return
      const message = document.createElement('p')
      message.className = 'docs-diagram-error'
      message.setAttribute('role', 'alert')
      message.textContent = 'Le diagramme Mermaid ne peut pas être affiché. Son code source est conservé ci-dessous.'
      pre.before(message)
    }
  }
}

let mermaidSequence = 0

/** Enhance only the already-sanitized Markdown of the current documentation page. */
export async function enhanceDocsCode(root: HTMLElement, abort: AbortSignal): Promise<void> {
  const codes = Array.from(root.querySelectorAll<HTMLElement>('pre > code'))
  const diagrams = codes.filter(code => fencedLanguage(code) === 'mermaid')
  const ordinary = codes.filter(code => fencedLanguage(code) !== 'mermaid')
  await Promise.all([
    ordinary.length ? colorize(ordinary, abort) : Promise.resolve(),
    diagrams.length ? drawMermaid(diagrams, abort) : Promise.resolve(),
  ])
}
