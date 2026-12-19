---
id: "SPEC-SOCIAL-OPEN-GRAPH-01"
titre: "Métadonnées Open Graph et cartes de partage"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# Métadonnées Open Graph et cartes de partage

## Contexte

Le portail Arduino Block Studio est publié sur GitHub Pages. Les aperçus Facebook, LinkedIn, WhatsApp, Discord et X/Twitter inspectent les balises présentes dans le HTML HTTP ; le chargement du composant Vue ne doit pas être nécessaire pour les obtenir. Chaque fichier de documentation dispose de sa propre URL statique.

## Objectifs

Fournir des aperçus cohérents et documentés pour la racine de l’éditeur et chaque page `/docs/*`, avec le logo officiel de l’application, les titres/URL canoniques propres à chaque document et une description pertinente.

## Description

- `index.html` fournit les métadonnées initiales de l’éditeur : description et URL canonique, `og:type`, `og:site_name`, `og:locale`, `og:title`, `og:description`, `og:url`, ainsi que `og:image` et ses extensions `secure_url`, `type`, `width`, `height` et `alt`. Les cartes X incluent `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image` et `twitter:image:alt`.
- L’image est **le PNG officiel du logo de l’application** (`public/icons/icon-512.png`, 512 × 512 pixels), avec des URLs absolues HTTPS afin que les robots sociaux puissent la télécharger. Le type de carte `summary` respecte le format carré de cette ressource.
- `shared/services/socialMetadata.ts` centralise les chemins, la construction des descriptions à partir du Markdown (frontmatter `description`, sinon premier paragraphe de `## Description` ou `## Contexte`), l’échappement HTML, et le rendu des balises.
- `vite.config.ts` génère une version spécifique du HTML pour chaque fichier sous `docs/`. L’URL correspond aux routes existantes, y compris les `README.md`. Les fiches ajoutent `og:type=article`, `article:section` et `article:modified_time` lorsqu’une date `mise_a_jour` valide est disponible.
- Le fichier `dist/404.html` annonce une page introuvable, avec `robots=noindex, follow` et sans URL canonique.
- La mise en place n’ajoute aucun script de suivi, cookie, pixel publicitaire ou identification de réseau social.

## Contraintes et limites

Les propriétés réservées aux médias non présents (vidéo, audio, catalogue produit), aux comptes ou aux applications tiers (identifiant Facebook, compte Twitter) et aux traductions qui n’existent pas ne sont pas inventées. La carte carrée `summary` est adaptée au logo carré existant. Les plateformes sociales peuvent mettre en cache les prévisualisations ; leur actualisation ne dépend pas de Vue.

## Validation

Tester la génération des chemins et descriptions, l’échappement des attributs, les tags OG/Twitter, la différenciation éditeur/documentation et la version `404`. Vérifier via Playwright le HTML reçu sans exécuter JavaScript, puis vérifier le contenu de `dist/` et la CI.

## Références

[`index.html`](../../index.html) · [`vite.config.ts`](../../vite.config.ts) · [`shared/services/socialMetadata.ts`](../../shared/services/socialMetadata.ts) · [`public/icons/icon-512.png`](../../public/icons/icon-512.png) · [`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts) · [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
