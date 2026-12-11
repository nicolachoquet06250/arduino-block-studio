/**
 * URL de l'éditeur 2D depuis le panneau VR.
 *
 * `VITE_EDITOR_URL` prime quand elle est définie. Sinon, l'éditeur est le
 * voisin `/editor/` de la base VR : sur GitHub Pages, la racine
 * `/arduino-block-studio/` sert la landing page depuis SPEC-68, donc
 * résoudre `../` depuis `/arduino-block-studio/vr/` ne mène plus à
 * l'éditeur. Résoudre la base Vite configurée garde les déploiements sur
 * hôte personnalisé fonctionnels.
 */
export function resolveEditorUrl(baseUrl: string, pageUrl: string, configuredUrl?: string): string {
  if (configuredUrl) return configuredUrl
  const vrBase = new URL(baseUrl, pageUrl)
  return new URL('../editor/', vrBase).href
}
