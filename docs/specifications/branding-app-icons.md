---
id: "SPEC-BRANDING-01"
titre: "Identité visuelle, favicon et icônes installables"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Identité visuelle, favicon et icônes installables

## Contexte

L'application Vue 3/Vite est diffusée sous le préfixe GitHub Pages `/arduino-block-studio/`. Le logo adopté combine un pictogramme de blocs de programmation et une carte électronique ; son nom s'affiche sur deux lignes (« Arduino Block » puis « Studio »).

## Objectifs

Utiliser une identité cohérente dans l'en-tête, les onglets navigateur et les raccourcis sur les appareils mobiles, sans rompre le rendu responsive ni les chemins GitHub Pages.

## Description

### Ressources

- `public/brand/logo-complet.webp` : composition originale validée, pictogramme et mot-symbole.
- `public/brand/pictogramme.webp` : pictogramme recadré à fond transparent.
- `public/icons/icon-64.png` : pictogramme dans l'en-tête Vue ; les mots sont restitués en HTML accessible.
- `public/favicon.ico`, `public/icons/icon-{16,32,48}.png` : icônes de navigateur.
- `public/apple-touch-icon.png` : raccourci iOS 180 × 180.
- `public/icons/icon-{192,512}.png` et `public/icons/icon-maskable-512.png` : icônes du manifeste web, dont une version avec zone de sécurité pour les masques.

Le composant partagé `app/components/BrandMark.vue` affiche la marque dans l’en-tête de l’éditeur (suffixe « Studio ») et celui de la documentation (suffixe « Doc »), en conservant le même pictogramme, la même typographie et les mêmes règles responsive.

Le manifeste `public/manifest.webmanifest` fournit des chemins relatifs ; `index.html` utilise `%BASE_URL%` pour les assets référencés directement par le navigateur. `app/components/BrandMark.vue` utilise `import.meta.env.BASE_URL` pour l'icône du composant.

### Aperçus de partage

Le PNG officiel `public/icons/icon-512.png` fournit l’image des aperçus Open Graph/X, au format carré `summary`. Les URLs absolues HTTPS, titres et descriptions sont configurés pour l’éditeur et chaque document par `shared/services/socialMetadata.ts` lors du build : voir [la spécification des aperçus sociaux](opengraph-social-sharing.md).

### Rendu adaptatif

Sur grand écran, le pictogramme est suivi de la marque en deux lignes. Dans l’éditeur, le texte est masqué sous 420 px pour préserver les actions ; dans la documentation, où l’en-tête est moins chargé, « Arduino Block / Doc » reste visible sur mobile grâce à la propriété `showMobileText` du composant partagé.

## Contraintes et limites

Le manifeste seul ne garantit ni service worker, ni mode hors ligne, ni toutes les conditions d'installabilité PWA selon le navigateur. Les rasterisations proviennent de la création graphique approuvée ; le format WebP master n'est pas un SVG vectoriel natif.

## Validation

Vérifier le rendu des deux en-têtes en test Vue et la distinction Studio / Doc, les liens du HTML et du manifeste, ainsi que la présence des images `public/` dans `dist/` après build. Vérifier les scénarios Playwright et GitHub Actions.

## Références

`index.html` · `app/components/AppHeader.vue` · `public/manifest.webmanifest` · `tests/components/components.test.ts` · `docs/exigences-tests/test-u039-mounts-the-complete-application-and-loads-blink-.md`
