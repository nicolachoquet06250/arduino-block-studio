---
id: "SPEC-SOCIAL-OPEN-GRAPH-01"
titre: "Métadonnées Open Graph et cartes de partage"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Métadonnées Open Graph et cartes de partage

## Contexte

Les plateformes de partage lisent souvent la réponse HTTP sans exécuter JavaScript. Le mode de rendu de chaque route détermine quelles métadonnées elles peuvent consulter.

## Objectifs

Identifier le titre, la description et le pictogramme fournis par le site et distinguer les métadonnées du serveur des adaptations dans le navigateur.

## Description

- La configuration Nuxt définit les valeurs Open Graph communes, dont le type `website`, la langue `fr_FR` et le pictogramme `/icons/icon-512.png`.
- Sur `/`, la page rendue côté serveur applique le titre et la description de l’accueil avec `useSeoMeta`. Elle demande une carte X `summary_large_image`.
- Sur `/docs/**`, la page Nuxt détermine le titre à partir de la fiche dans le navigateur. L’ancien générateur HTML statique de Vite ne fait plus partie du build Nuxt.

## Contraintes et limites

Un robot sans JavaScript peut recevoir les métadonnées génériques sur une fiche. Le titre individuel et une URL canonique par document ne sont pas garantis dans la réponse HTTP. L’image est déclarée par un chemin relatif à la racine du site.

## Validation

Comparer le HTML reçu pour `/` et une fiche de documentation, puis inspecter le titre et `og:title` après chargement de la fiche. Les tests du module de métadonnées vérifient ses fonctions indépendamment du choix de rendu de Nuxt.

## Références

[Accueil](../../app/pages/index.vue) · [Documentation](../../app/pages/docs/[[...slug]].vue) · [Nuxt](../../nuxt.config.ts) · [`shared/services/socialMetadata.ts`](../../shared/services/socialMetadata.ts) · [`public/icons/icon-512.png`](../../public/icons/icon-512.png) · [`tests/unit/socialMetadata.test.ts`](../../tests/unit/socialMetadata.test.ts) · [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
