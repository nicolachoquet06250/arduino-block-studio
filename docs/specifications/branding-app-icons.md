---
id: "SPEC-BRANDING-01"
titre: "Identité visuelle, favicon et icônes installables"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Identité visuelle, favicon et icônes installables

## Contexte

Le logo d’Arduino Block Studio combine un pictogramme de blocs de programmation et une carte électronique. Le nom de la marque accompagne le pictogramme dans les en-têtes.

## Objectifs

Utiliser une identité cohérente dans les en-têtes, les onglets du navigateur et les raccourcis sur les appareils mobiles.

## Description

### Ressources

- `public/brand/logo-complet.webp` : composition originale validée, pictogramme et mot-symbole.
- `public/brand/pictogramme.webp` : pictogramme recadré à fond transparent.
- L’accueil, les abonnements et la documentation utilisent `public/figma-public/pictogramme.png` dans leur en-tête.
- `public/favicon.ico`, `public/icons/icon-{16,32,48}.png` : icônes de navigateur.
- `public/apple-touch-icon.png` : raccourci iOS 180 × 180.
- `public/icons/icon-{192,512}.png` et `public/icons/icon-maskable-512.png` : icônes du manifeste web, dont une version avec zone de sécurité pour les masques.

Le manifeste `public/manifest.webmanifest` fournit des chemins relatifs. `nuxt.config.ts` déclare le manifeste et les icônes du navigateur.

### Aperçus de partage

Le PNG officiel `public/icons/icon-512.png` fournit l’image des aperçus Open Graph/X, au format carré `summary`. Les URLs absolues HTTPS, titres et descriptions sont configurés pour l’éditeur et chaque document par `shared/services/socialMetadata.ts` lors du build : voir [la spécification des aperçus sociaux](opengraph-social-sharing.md).

### Rendu adaptatif

Dans l’éditeur, `app/components/BrandMark.vue` affiche le pictogramme WebP et le nom de la marque sur deux lignes. Dans la documentation, `app/pages/docs/[[...slug]].vue` place le pictogramme de l’accueil à gauche du titre « Arduino Block Studio » et du sous-titre « Documentation et référence des blocs ». Le pictogramme conserve ses dimensions de 44 × 44 px sur mobile. [SPEC-91](91-marque-unique-suffixe-titre-dashboard-ssr.md) détaille les dimensions et le suffixe du compte pour chaque variante.

## Contraintes et limites

Le manifeste seul ne garantit ni service worker, ni mode hors ligne, ni toutes les conditions d'installabilité PWA selon le navigateur. Les rasterisations proviennent de la création graphique approuvée ; le format WebP master n'est pas un SVG vectoriel natif.

## Validation

Vérifier le rendu des en-têtes dans les tests de composants, le lien de retour à l’accueil dans `E2E-DOCS-03` et les dimensions de la marque dans `E2E-SAAS-53`. Contrôler les chemins des icônes dans le HTML et le manifeste ainsi que la présence des images dans `.output/public/` après le build.

## Références

`nuxt.config.ts` · `app/components/AppHeader.vue` · `public/manifest.webmanifest` · `tests/components/brandMark.test.ts` · `tests/components/docsPage.test.ts` · [SPEC-90](90-header-documentation-liens-aide.md)
