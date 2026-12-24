---
id: "E2E-DOCS-03"
titre: "Exigence de test — readers can search the whole tree and return home via the brand"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — readers can search the whole tree and return home via the brand

## Contexte

La documentation Markdown du projet est exposée publiquement sur les routes du site.

## Objectifs

Valider automatiquement : readers can search the whole tree and return home via the brand.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-03: readers can search the whole tree and return home via the brand`
- L’en-tête affiche le pictogramme de l’accueil à gauche du titre « Arduino Block Studio » et du sous-titre « Documentation et référence des blocs ». Le sommaire de l’accueil est directement accessible sur tous les écrans. La recherche « allumer une LED » renvoie les deux guides de configuration et d’écriture sur une broche. Depuis une fiche, un clic sur le pictogramme ramène à l’accueil du site.

## Contraintes et limites

Le rendu doit rester sûr et respecter l'arborescence réelle des fichiers sous `docs/`, sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Index des exigences](README.md)
