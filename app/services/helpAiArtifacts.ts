// Rendu sécurisé des artefacts IA de l'Aide / Support (SPEC-87) :
// uniquement dans la recherche d'aide. Le câblage n'est plus un SVG
// libre du modèle : l'IA choisit composant et broches du catalogue,
// l'application rend le SVG avec le visuel exact de l'éditeur
// (shared/data/wiringVisual.ts, demande Nicolas 2026-12-19), puis
// ce SVG est sanitisé strictement avant tout v-html, comme celui de
// Mermaid :
// liste blanche d'éléments/attributs de dessin, aucun script, aucun
// gestionnaire d'événement, aucun lien ni URL externe, aucune image,
// aucun foreignObject. Le Mermaid est rendu par mermaid en mode
// securityLevel strict, htmlLabels désactivés, puis son SVG est
// sanitisé de la même façon. Toute génération invalide lève une
// erreur et l'interface retombe sur le code source en texte échappé.
import DOMPurify from 'dompurify'
import { renderWiringDiagramSvg, type WiringDiagramDevice } from '#shared/data/wiringVisual'

const SVG_TAGS = [
  'svg', 'g', 'defs', 'title', 'desc', 'rect', 'circle', 'ellipse',
  'line', 'polyline', 'polygon', 'path', 'text', 'tspan', 'marker',
  // Grille pointillée de l'éditeur de câblage (wiringVisual.ts).
  'pattern',
]
const SVG_ATTRS = [
  'viewBox', 'xmlns', 'width', 'height', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'transform', 'fill',
  'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap',
  'stroke-linejoin', 'stroke-dasharray', 'opacity', 'font-family',
  'font-size', 'font-weight', 'text-anchor', 'dominant-baseline',
  'id', 'class', 'marker-end', 'marker-start', 'markerWidth',
  'markerHeight', 'refX', 'refY', 'orient', 'role', 'aria-label',
  'patternUnits', 'data-wiring-wire', 'data-wiring-node',
]

/**
 * Sanitisation stricte d'un SVG généré : renvoie le SVG sûr, ou lève
 * si rien de dessinable ne subsiste (repli code côté interface).
 * Les attributs on*, href/xlink:href, style et les URL sont hors
 * liste blanche, donc supprimés ; id/class conservés pour les
 * marqueurs internes de Mermaid (aucun sélecteur externe injecté).
 */
export function sanitizeHelpSvg(svg: string, options: { allowStyleTag?: boolean } = {}): string {
  // Le <style> n'est toléré que pour le SVG produit par Mermaid
  // lui-même (mode strict), jamais pour le SVG du modèle.
  const clean = DOMPurify.sanitize(svg, {
    ALLOWED_TAGS: options.allowStyleTag ? [...SVG_TAGS, 'style'] : SVG_TAGS,
    ALLOWED_ATTR: SVG_ATTRS,
    FORBID_TAGS: ['script', 'foreignObject', 'image', 'a', 'use', 'iframe', 'object', 'embed', 'animate', 'set', ...(options.allowStyleTag ? [] : ['style'])],
    FORBID_ATTR: ['href', 'xlink:href', 'style'],
  })
  if (!/^<svg[\s>]/i.test(clean.trim()) || !/<(rect|circle|path|line|text|polygon|polyline|ellipse)\b/i.test(clean))
    throw new Error('SVG généré invalide après sanitisation.')
  // Défense en profondeur : aucun motif exécutable ou externe ne doit
  // subsister, même encodé dans un attribut autorisé.
  // Le namespace SVG standard ajouté par DOMPurify n'est pas une URL externe.
  const withoutNamespace = clean.replaceAll('http://www.w3.org/2000/svg', '')
  if (/javascript:|data:text|https?:\/\//i.test(withoutNamespace))
    throw new Error('SVG généré refusé : référence externe ou exécutable.')
  return clean
}

let mermaidSequence = 0

/**
 * Rendu Mermaid strict (même configuration que la documentation) :
 * securityLevel strict, labels SVG texte, aucun clic/lien, puis
 * sanitisation du SVG produit. Lève en cas de syntaxe invalide.
 */
export async function renderHelpMermaid(code: string): Promise<string> {
  const { default: mermaid } = await import('mermaid')
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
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
    maxTextSize: 6000,
  })
  const id = 'help-mermaid-' + (++mermaidSequence)
  const { svg } = await mermaid.render(id, code)
  return sanitizeHelpSvg(svg, { allowStyleTag: true })
}

/**
 * Exemple de câblage de l'Aide : rendu trait pour trait comme
 * l'éditeur de câblage (même module visuel), puis sanitisation
 * stricte en défense en profondeur. Lève si le rendu est invalide
 * (repli code côté interface).
 */
export function renderHelpWiringSvg(devices: readonly WiringDiagramDevice[], title: string): string {
  return sanitizeHelpSvg(renderWiringDiagramSvg(devices, {
    gridId: 'help-wiring-grid',
    title,
  }))
}
